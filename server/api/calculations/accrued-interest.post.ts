import { defineEventHandler, readBody, createError } from 'h3'
import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import type { Database } from '~/types/database.types'
import type {
  AccruedInterestRequest,
  AccruedInterestResponse,
  AssetAccruedInterestData
} from '~/types/api/CalculationsApi'
import {
  calculateCouponDates,
  shouldCalculateAccruedInterest,
  calculateAccruedInterest,
  calculateNetAccruedInterest,
  getDaysDifference
} from '../../utils/couponCalculations'

/**
 * API para cálculo de juros corridos
 * POST /api/calculations/accrued-interest
 *
 * Calcula juros corridos brutos, IAC e líquidos baseado na fórmula:
 * ((taxa_cupao * valor_nominal / frequencia) / dias_entre_cupoes) * dias_desde_ultimo_cupao * quantidade
 *
 * Requer autenticação via Supabase
 */
export default defineEventHandler(async (event) => {
  // Verificar autenticação
  const client = await serverSupabaseClient<Database>(event)
  const user = await serverSupabaseUser(event)

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Não autorizado'
    })
  }

  // Validar body do request
  let body: AccruedInterestRequest
  try {
    body = await readBody<AccruedInterestRequest>(event)
  } catch {
    throw createError({
      statusCode: 400,
      statusMessage: 'Body do request inválido'
    })
  }

  // Validar campos obrigatórios
  if (!body.assetId || !body.settlementDate || !body.quantity) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Campos obrigatórios: assetId, settlementDate, quantity'
    })
  }

  // Validar tipos
  if (typeof body.assetId !== 'number' || body.assetId <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'assetId deve ser um número positivo'
    })
  }

  if (typeof body.quantity !== 'number' || body.quantity <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'quantity deve ser um número positivo'
    })
  }

  // Validar formato da data
  // Usar formato YYYY-MM-DD e criar data no fuso horário local para evitar problemas de UTC
  const dateParts = body.settlementDate.split('-')
  if (dateParts.length !== 3) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Formato de data inválido para settlementDate. Use YYYY-MM-DD'
    })
  }

  const year = parseInt(dateParts[0]!, 10)
  const month = parseInt(dateParts[1]!, 10) - 1 // Mês é 0-indexed em JavaScript
  const day = parseInt(dateParts[2]!, 10)

  const settlementDate = new Date(year, month, day)
  if (isNaN(settlementDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Formato de data inválido para settlementDate. Use YYYY-MM-DD'
    })
  }

  try {
    // Buscar dados do ativo necessários para o cálculo
    const { data: assetData, error: assetError } = await client
      .from('v_ti_ativos_resumo')
      .select(`
        taxa_cupao,
        valor_nominal,
        periodicidade_cupao,
        data_maturidade,
        maturidade_em_anos,
        tipo_ativo
      `)
      .eq('ativo_id', body.assetId)
      .single()

    if (assetError) {
      if (assetError.code === 'PGRST116') {
        throw createError({
          statusCode: 404,
          statusMessage: `Ativo com ID ${body.assetId} não encontrado`
        })
      }

      console.error('Erro ao buscar dados do ativo:', assetError)
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro interno do servidor ao buscar dados do ativo'
      })
    }

    // Extrair dados do ativo com tipagem correta
    const asset: AssetAccruedInterestData = {
      taxa_cupao: assetData.taxa_cupao,
      valor_nominal: assetData.valor_nominal,
      periodicidade: assetData.periodicidade_cupao,
      data_maturidade: assetData.data_maturidade,
      maturidade_em_anos: assetData.maturidade_em_anos,
      tipo_nome: assetData.tipo_ativo
    }

    // Verificar se o tipo de ativo requer cálculo de juros corridos
    const requiresAccruedInterest = shouldCalculateAccruedInterest(asset.tipo_nome)

    if (!requiresAccruedInterest) {
      // Retornar resposta indicando que não requer cálculo
      return {
        accruedInterest: null,
        iac: null,
        netAccruedInterest: null,
        couponDates: {
          previousCoupon: null,
          nextCoupon: null
        },
        requiresAccruedInterest: false
      } as AccruedInterestResponse
    }

    // Calcular datas de cupão
    const couponDates = calculateCouponDates(
      settlementDate,
      asset.data_maturidade,
      asset.periodicidade
    )

    // Se não conseguir calcular as datas de cupão, retornar valores nulos
    if (!couponDates.previousCoupon || !couponDates.nextCoupon) {
      return {
        accruedInterest: null,
        iac: null,
        netAccruedInterest: null,
        couponDates: {
          previousCoupon: couponDates.previousCoupon?.toISOString() || null,
          nextCoupon: couponDates.nextCoupon?.toISOString() || null
        },
        requiresAccruedInterest: true
      } as AccruedInterestResponse
    }

    // Calcular juros corridos brutos
    const accruedInterestGross = calculateAccruedInterest(
      asset.taxa_cupao,
      asset.valor_nominal,
      asset.periodicidade,
      couponDates.previousCoupon,
      couponDates.nextCoupon,
      settlementDate,
      body.quantity
    )

    // Calcular IAC usando a função PostgreSQL fn_get_taxa_iac
    // que implementa a lógica temporal correta
    const dataEmissao = asset.data_maturidade
      ? new Date(asset.data_maturidade).toISOString().split('T')[0]!
      : null

    const { data: taxaIAC, error: iacError } = await client.rpc('fn_get_taxa_iac', {
      p_data_evento: body.settlementDate,
      p_data_emissao: dataEmissao,
      p_data_maturidade: asset.data_maturidade
    })

    if (iacError) {
      console.error('Erro ao calcular taxa IAC:', iacError)
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro ao calcular taxa IAC'
      })
    }

    // Calcular o valor do IAC aplicando a taxa aos juros brutos
    const iac = accruedInterestGross && taxaIAC !== null
      ? accruedInterestGross * taxaIAC
      : null

    // Calcular juros corridos líquidos
    const netAccruedInterest = calculateNetAccruedInterest(accruedInterestGross, iac)

    // Calcular informações adicionais para debug/transparência
    const daysSinceLastCoupon = getDaysDifference(settlementDate, couponDates.previousCoupon)
    const daysBetweenCoupons = getDaysDifference(couponDates.nextCoupon, couponDates.previousCoupon)

    // Retornar resultado completo
    return {
      accruedInterest: accruedInterestGross,
      iac,
      netAccruedInterest,
      couponDates: {
        previousCoupon: couponDates.previousCoupon.toISOString(),
        nextCoupon: couponDates.nextCoupon.toISOString()
      },
      requiresAccruedInterest: true,
      daysSinceLastCoupon,
      daysBetweenCoupons
    } as AccruedInterestResponse
  } catch (error) {
    // Se o erro já foi tratado acima, re-throw
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error
    }

    // Erro não esperado
    console.error('Erro inesperado ao calcular juros corridos:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Erro interno do servidor'
    })
  }
})
