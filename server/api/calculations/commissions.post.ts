import { defineEventHandler, readBody, createError } from 'h3'
import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import type { Database } from '~/types/database.types'
import type {
  CommissionsRequest,
  CommissionsResponse,
  AssetCommissionData,
  CustodyAccountData
} from '~/types/api/CalculationsApi'

import {
  calculateCommissions,
  calculateIVA,
  calculateOperationTotal
} from '../../utils/commissionCalculations'

/**
 * API para cálculo de comissões
 * POST /api/calculations/commissions
 *
 * Calcula comissões da corretora, CEVAMA e BODIVA com limites min/max
 * Aplica IVA (14%) sobre o total de comissões
 * Retorna total da operação (compra: valor + comissões, venda: valor - comissões)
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
  let body: CommissionsRequest
  try {
    body = await readBody<CommissionsRequest>(event)
  } catch {
    throw createError({
      statusCode: 400,
      statusMessage: 'Body do request inválido'
    })
  }

  // Validar campos obrigatórios
  const requiredFields = [
    'custodyAccountId', 'transactionType', 'assetId', 'assetTypeNome',
    'market', 'quantity', 'price', 'settlementDate'
  ]

  for (const field of requiredFields) {
    if (!(field in body) || body[field as keyof CommissionsRequest] === undefined) {
      throw createError({
        statusCode: 400,
        statusMessage: `Campo obrigatório: ${field}`
      })
    }
  }

  // Validar tipos numéricos
  if (typeof body.custodyAccountId !== 'number' || body.custodyAccountId <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'custodyAccountId deve ser um número positivo'
    })
  }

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

  if (typeof body.price !== 'number' || body.price <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'price deve ser um número positivo'
    })
  }

  // Validar valores de enum
  if (!['compra', 'venda'].includes(body.transactionType)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'transactionType deve ser "compra" ou "venda"'
    })
  }

  if (!['primário', 'secundário'].includes(body.market)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'market deve ser "primário" ou "secundário"'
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

  // Validar netAccruedInterest se fornecido
  if (body.netAccruedInterest !== undefined) {
    if (typeof body.netAccruedInterest !== 'number') {
      throw createError({
        statusCode: 400,
        statusMessage: 'netAccruedInterest deve ser um número'
      })
    }
  }

  try {
    // 1. Buscar conta de custódia para obter correctora_id
    const { data: custodyAccount, error: custodyError } = await client
      .from('ti_conta_custodia')
      .select('correctora_id')
      .eq('id', body.custodyAccountId)
      .single()

    if (custodyError) {
      if (custodyError.code === 'PGRST116') {
        throw createError({
          statusCode: 404,
          statusMessage: `Conta de custódia com ID ${body.custodyAccountId} não encontrada`
        })
      }

      console.error('Erro ao buscar conta de custódia:', custodyError)
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro interno do servidor ao buscar conta de custódia'
      })
    }

    const custodyData: CustodyAccountData = {
      correctora_id: custodyAccount.correctora_id
    }

    // 2. Buscar dados do ativo (moeda, valor nominal, tipo)
    const { data: assetData, error: assetError } = await client
      .from('v_ti_ativos_resumo')
      .select(`
        moeda_id,
        valor_nominal,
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

    const asset: AssetCommissionData = {
      moeda_id: assetData.moeda_id,
      valor_nominal: assetData.valor_nominal,
      tipo_nome: assetData.tipo_ativo
    }

    // 3. Buscar preçário da corretora
    // Primeiro buscar IDs de tipo_transacao e tipo_ativo pelo nome
    const { data: transactionType, error: transactionTypeError } = await client
      .from('ti_tipo_transacoes')
      .select('id')
      .ilike('nome', body.transactionType)
      .single()

    if (transactionTypeError) {
      console.error('Erro ao buscar tipo de transação:', transactionTypeError)
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro interno do servidor ao buscar tipo de transação'
      })
    }

    const { data: assetType, error: assetTypeError } = await client
      .from('ti_tipologia_ativos')
      .select('id')
      .eq('nome', body.assetTypeNome)
      .single()

    if (assetTypeError) {
      console.error('Erro ao buscar tipo de ativo:', assetTypeError)
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro interno do servidor ao buscar tipo de ativo'
      })
    }

    // Buscar preçário completo com relações
    const { data: pricing, error: pricingError } = await client
      .from('ti_precario_correctora')
      .select(`
        correctora_base,
        correctora_min,
        correctora_max,
        cevama_base,
        cevama_min,
        cevama_max,
        bodiva_base,
        bodiva_min,
        bodiva_max
      `)
      .eq('correctora_id', custodyData.correctora_id)
      .eq('tipo_transacao_id', transactionType.id)
      .eq('tipo_ativo_id', assetType.id)
      .eq('mercado', body.market)
      .single()

    if (pricingError) {
      if (pricingError.code === 'PGRST116') {
        throw createError({
          statusCode: 404,
          statusMessage: `Preçário não encontrado para a combinação: corretora ${custodyData.correctora_id}, transação ${body.transactionType}, ativo ${body.assetTypeNome}, mercado ${body.market}`
        })
      }

      console.error('Erro ao buscar preçário:', pricingError)
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro interno do servidor ao buscar preçário'
      })
    }

    // 4. Buscar taxa de câmbio se necessário (moeda diferente de AOA)
    let exchangeRate = 1 // Default para AOA

    if (asset.moeda_id && asset.moeda_id !== 1) { // Assumindo que AOA tem ID 1
      const { data: exchangeRateData, error: exchangeRateError } = await client
        .from('ti_historico_cambio')
        .select('taxa_conversao')
        .eq('moeda_id', asset.moeda_id)
        .lte('data_registo', body.settlementDate)
        .order('data_registo', { ascending: false })
        .limit(1)
        .single()

      if (exchangeRateError) {
        console.error('Erro ao buscar taxa de câmbio:', exchangeRateError)
        // Não falhar por falta de taxa de câmbio, usar 1 como fallback
        console.warn(`Taxa de câmbio não encontrada para moeda ${asset.moeda_id}, usando taxa 1`)
      } else {
        exchangeRate = exchangeRateData.taxa_conversao
      }
    }

    // 5. Ajustar limites min/max do preçário pela taxa de câmbio
    // Os limites estão em AOA no banco, precisamos convertê-los para a moeda do ativo
    // Se exchangeRate > 1, dividimos os limites pela taxa (ex: 2000 AOA / 825 = 2,42 USD)
    const adjustedPricing = {
      ...pricing,
      correctora_min: pricing.correctora_min ? pricing.correctora_min / exchangeRate : null,
      correctora_max: pricing.correctora_max ? pricing.correctora_max / exchangeRate : null,
      cevama_min: pricing.cevama_min ? pricing.cevama_min / exchangeRate : null,
      cevama_max: pricing.cevama_max ? pricing.cevama_max / exchangeRate : null,
      bodiva_min: pricing.bodiva_min ? pricing.bodiva_min / exchangeRate : null,
      bodiva_max: pricing.bodiva_max ? pricing.bodiva_max / exchangeRate : null
    }

    // 6. Calcular valor da transação
    let transactionValue: number

    // Tipos de ativos que usam preço percentual (preço/100 × valor_nominal)
    // Apenas obrigações do tesouro e corporativas
    const tiposPrecoPercentual = ['OT-ME', 'OT-TX', 'OT-TV', 'OT-NR', 'Obrigações Corporativas']
    const usaPrecoPercentual = tiposPrecoPercentual.includes(asset.tipo_nome || '')

    if (usaPrecoPercentual && asset.valor_nominal && asset.valor_nominal > 0) {
      // Obrigações: quantidade × (preço/100) × valor_nominal + juros_corridos_liquidos
      const baseValue = body.quantity * (body.price / 100) * asset.valor_nominal
      const accruedInterest = body.netAccruedInterest || 0
      transactionValue = baseValue + accruedInterest
    } else {
      // Ações, BT, DP, Fraccionado, Fundos: quantidade × preço
      transactionValue = body.quantity * body.price
    }

    // 7. Calcular comissões usando utilitários
    const commissions = calculateCommissions(adjustedPricing, transactionValue)

    if (!commissions) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro ao calcular comissões'
      })
    }

    // 8. Calcular IVA e total com IVA
    const iva = calculateIVA(commissions.total)
    const totalWithIva = commissions.total + iva

    // 9. Calcular total da operação
    const operationTotal = calculateOperationTotal(transactionValue, totalWithIva, body.transactionType)

    // 10. Preparar taxas de comissão para resposta
    const commissionRates = {
      correctora: adjustedPricing.correctora_base || 0,
      cevama: adjustedPricing.cevama_base || 0,
      bodiva: adjustedPricing.bodiva_base || 0
    }

    // 11. Retornar resultado completo
    return {
      commissions: {
        correctora: commissions.correctora,
        cevama: commissions.cevama,
        bodiva: commissions.bodiva,
        total: commissions.total
      },
      commissionRates,
      iva,
      totalWithIva,
      operationTotal,
      transactionValue,
      exchangeRate,
      valorNominal: asset.valor_nominal || undefined
    } as CommissionsResponse
  } catch (error) {
    // Se o erro já foi tratado acima, re-throw
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error
    }

    // Erro não esperado
    console.error('Erro inesperado ao calcular comissões:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Erro interno do servidor'
    })
  }
})
