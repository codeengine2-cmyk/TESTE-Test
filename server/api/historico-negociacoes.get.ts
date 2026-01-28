import { defineEventHandler, getQuery, createError } from 'h3'
import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import type { Database } from '~/types/database.types'

/**
 * API para buscar dados históricos de negociações
 * GET /api/historico-negociacoes?start_date=2024-01-01&end_date=2024-12-31&tipologias=OT-NR,Acção
 *
 * Chama a função fn_get_historico_negociacoes que calcula dados agregados por período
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

  // Obter query parameters
  const query = getQuery(event)
  const startDate = query.start_date as string
  const endDate = query.end_date as string
  const tipologias = query.tipologias as string | undefined

  // Validar parâmetros obrigatórios
  if (!startDate || !endDate) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Parâmetros start_date e end_date são obrigatórios'
    })
  }

  try {
    // Chamar função do Supabase para obter dados históricos
    const { data, error } = await client.rpc('fn_get_historico_negociacoes', {
      p_start_date: startDate,
      p_end_date: endDate
    })

    if (error) {
      console.error('Erro ao buscar dados históricos:', error)
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro ao buscar dados históricos de negociações'
      })
    }

    // Filtrar por tipologias se fornecido
    let filteredData = data || []
    if (tipologias) {
      const tipologiasList = tipologias.split(',').map(t => t.trim())
      filteredData = filteredData.filter(item =>
        item.tipo_tipologia && tipologiasList.includes(item.tipo_tipologia)
      )
    }

    // Transformar dados para o formato esperado pelo frontend (compatível com MarketData)
    // A função retorna: cotacao_final, variacao_periodo, total_negocios, total_quantidade, total_montante
    // Precisamos mapear para: cotacao, variacao, numero_negocios, quantidade, montante
    const transformedData = filteredData.map((row) => {
      return {
        id: row.id,
        imagem_ativo: row.imagem_ativo,
        codigo_negociacao: row.codigo_negociacao,
        nome_completo: row.nome_completo,
        tipo_tipologia: row.tipo_tipologia,
        // Mapear cotacao_final -> cotacao (garantir que é número)
        cotacao: Number(row.cotacao_final) || 0,
        // Mapear variacao_periodo -> variacao (garantir que é número)
        variacao: Number(row.variacao_periodo) || 0,
        // Mapear total_negocios -> numero_negocios (garantir que é número)
        numero_negocios: Number(row.total_negocios) || 0,
        // Mapear total_quantidade -> quantidade (garantir que é número)
        quantidade: Number(row.total_quantidade) || 0,
        // Mapear total_montante -> montante (garantir que é número)
        montante: Number(row.total_montante) || 0
      }
    })

    // Ordenar por montante (descendente)
    transformedData.sort((a, b) => b.montante - a.montante)

    return transformedData
  } catch (error) {
    // Erro não esperado
    console.error('Erro inesperado ao buscar dados históricos:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Erro interno do servidor'
    })
  }
})
