import { defineEventHandler, getQuery, createError } from 'h3'
import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import type { Database } from '~/types/database.types'
import type { ExchangeRateQuery } from '~/types/api/CalculationsApi'

/**
 * API para buscar taxa de câmbio
 * GET /api/exchange-rate?moedaId=2&date=2024-01-15
 *
 * Busca a taxa de conversão mais recente até a data especificada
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
  const query = getQuery(event) as Partial<ExchangeRateQuery>

  if (!query.moedaId || !query.date) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Parâmetros obrigatórios: moedaId e date'
    })
  }

  const moedaId = Number(query.moedaId)
  const dateStr = query.date as string

  // Validar se moedaId é um número válido
  if (isNaN(moedaId) || moedaId <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'moedaId deve ser um número positivo'
    })
  }

  // Validar formato da data
  const targetDate = new Date(dateStr)
  if (isNaN(targetDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Formato de data inválido. Use YYYY-MM-DD'
    })
  }

  // Ajustar para fim do dia para garantir que pegamos taxa do dia
  targetDate.setHours(23, 59, 59, 999)

  try {
    // Buscar taxa de câmbio mais recente até a data especificada
    const { data, error } = await client
      .from('ti_historico_cambio')
      .select('taxa_conversao, data_registo')
      .eq('moeda_id', moedaId)
      .lte('data_registo', targetDate.toISOString())
      .order('data_registo', { ascending: false })
      .limit(1)
      .single()

    if (error) {
      // Se não encontrar dados (PGRST116), retornar rate null
      if (error.code === 'PGRST116') {
        return { rate: null }
      }

      // Outros erros são problemas do servidor
      console.error('Erro ao buscar taxa de câmbio:', error)
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro interno do servidor ao buscar taxa de câmbio'
      })
    }

    // Retornar apenas a taxa encontrada
    return { rate: data?.taxa_conversao || null }
  } catch (error) {
    // Se o erro já foi tratado acima, re-throw
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error
    }

    // Erro não esperado
    console.error('Erro inesperado ao buscar taxa de câmbio:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Erro interno do servidor'
    })
  }
})
