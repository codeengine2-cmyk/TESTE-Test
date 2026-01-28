import { defineEventHandler, getQuery, createError } from 'h3'
import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import type { Database } from '~/types/database.types'
import type { BrokerPricingQuery, BrokerPricingResponse } from '~/types/api/CalculationsApi'
import type { BrokerPricingWithRelations } from '~/types/shared/BrokerPricing'

/**
 * API para buscar preçário da corretora
 * GET /api/broker-pricing?correctoraId=1&tipoTransacao=compra&tipoAtivoNome=OT-NR&mercado=secundário
 *
 * Busca taxas e limites de comissão para a combinação especificada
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

  // Obter e validar query parameters
  const query = getQuery(event) as Partial<BrokerPricingQuery>

  if (!query.correctoraId || !query.tipoTransacao || !query.tipoAtivoNome || !query.mercado) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Parâmetros obrigatórios: correctoraId, tipoTransacao, tipoAtivoNome, mercado'
    })
  }

  const correctoraId = Number(query.correctoraId)
  const tipoTransacao = query.tipoTransacao as string
  const tipoAtivoNome = query.tipoAtivoNome as string
  const mercado = query.mercado as 'primário' | 'secundário'

  // Validar se correctoraId é um número válido
  if (isNaN(correctoraId) || correctoraId <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'correctoraId deve ser um número positivo'
    })
  }

  // Validar tipo de transação
  if (!['compra', 'venda'].includes(tipoTransacao)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'tipoTransacao deve ser "compra" ou "venda"'
    })
  }

  // Validar mercado
  if (!['primário', 'secundário'].includes(mercado)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'mercado deve ser "primário" ou "secundário"'
    })
  }

  try {
    // Primeiro buscar o ID do tipo de transação
    const { data: tipoTransacaoData, error: tipoTransacaoError } = await client
      .from('ti_tipo_transacoes')
      .select('id')
      .ilike('nome', tipoTransacao)
      .single()

    if (tipoTransacaoError) {
      if (tipoTransacaoError.code === 'PGRST116') {
        throw createError({
          statusCode: 404,
          statusMessage: `Tipo de transação "${tipoTransacao}" não encontrado`
        })
      }
      throw tipoTransacaoError
    }

    // Buscar o ID do tipo de ativo
    const { data: tipoAtivoData, error: tipoAtivoError } = await client
      .from('ti_tipologia_ativos')
      .select('id')
      .eq('nome', tipoAtivoNome)
      .single()

    if (tipoAtivoError) {
      if (tipoAtivoError.code === 'PGRST116') {
        throw createError({
          statusCode: 404,
          statusMessage: `Tipo de ativo "${tipoAtivoNome}" não encontrado`
        })
      }
      throw tipoAtivoError
    }

    // Buscar o preçário completo com relações
    const { data: pricingData, error: pricingError } = await client
      .from('ti_precario_correctora')
      .select(`
        *,
        ti_correctoras (nome),
        ti_tipologia_ativos (nome),
        ti_tipo_transacoes (nome)
      `)
      .eq('correctora_id', correctoraId)
      .eq('tipo_transacao_id', tipoTransacaoData.id)
      .eq('tipo_ativo_id', tipoAtivoData.id)
      .eq('mercado', mercado)
      .single()

    if (pricingError) {
      // Se não encontrar preçário, retornar pricing null
      if (pricingError.code === 'PGRST116') {
        return { pricing: null } as BrokerPricingResponse
      }

      // Outros erros são problemas do servidor
      console.error('Erro ao buscar preçário:', pricingError)
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro interno do servidor ao buscar preçário'
      })
    }

    // Retornar preçário encontrado
    return {
      pricing: pricingData as BrokerPricingWithRelations
    } as BrokerPricingResponse
  } catch (error) {
    // Se o erro já foi tratado acima, re-throw
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error
    }

    // Erro não esperado
    console.error('Erro inesperado ao buscar preçário:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Erro interno do servidor'
    })
  }
})
