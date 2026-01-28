import { defineEventHandler, getQuery, createError } from 'h3'
import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import type { Database } from '~/types/database.types'

/**
 * API para buscar dados do livro de ordens
 * GET /api/order-book?isin=AOBDVAAAAA05&tipologia=Acção
 *
 * Busca dados da view v_livro_ordens_calculado que já inclui todos os campos calculados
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

  // Obter query parameters opcionais
  const query = getQuery(event)
  const isinFilter = query.isin as string | undefined
  const tipologiaFilter = query.tipologia as string | undefined

  try {
    // Query da view v_livro_ordens_calculado com JOIN para dados do ativo
    let queryBuilder = client
      .from('v_livro_ordens_calculado')
      .select(`
        id,
        isin,
        ranking,
        data_oferta,
        ultima_cotacao,
        vnua_dividendos,
        qtd_compra,
        preco_compra,
        yield_compra,
        qtd_venda,
        preco_venda,
        yield_venda,
        data_atualizacao,
        codigo_negociacao,
        dias_corridos,
        juros_corridos,
        dirty_price_compra,
        dirty_price_venda,
        data_ultimo_cupao,
        data_proximo_cupao,
        ativo_id,
        v_ti_ativos_resumo!inner (
          nome_ativo,
          imagem_ativo,
          taxa_cupao,
          data_emissao,
          data_maturidade,
          tipo_ativo
        )
      `)
      .order('codigo_negociacao', { ascending: true }) // 1º Agrupa por código de negociação (BFA, BAI, etc.)
      .order('ranking', { ascending: true }) // 2º Ordena por ranking (melhor oferta primeiro)

    // Aplicar filtros se fornecidos
    if (isinFilter) {
      queryBuilder = queryBuilder.eq('isin', isinFilter)
    }

    if (tipologiaFilter) {
      queryBuilder = queryBuilder.eq('v_ti_ativos_resumo.tipo_ativo', tipologiaFilter)
    }

    const { data, error } = await queryBuilder

    if (error) {
      console.error('Erro ao buscar livro de ordens:', error)
      throw createError({
        statusCode: 500,
        statusMessage: 'Erro ao buscar dados do livro de ordens'
      })
    }

    // Transformar dados para o formato esperado pelo frontend
    const transformedData = data.map((row) => {
      // Extrair dados do JOIN com v_ti_ativos_resumo
      const ativo = Array.isArray(row.v_ti_ativos_resumo) ? row.v_ti_ativos_resumo[0] : row.v_ti_ativos_resumo
      const tipologiaNome = ativo?.tipo_ativo

      // Calcular total_compra e total_venda (mantém lógica existente para compatibilidade)
      const isOT = tipologiaNome === 'OT-NR' || tipologiaNome === 'OT-ME'
      const vnua = row.vnua_dividendos || 0

      let totalCompra = null
      if (row.preco_compra !== null && row.qtd_compra !== null) {
        if (isOT) {
          totalCompra = (row.preco_compra / 100) * vnua * row.qtd_compra
        } else {
          totalCompra = row.preco_compra * row.qtd_compra
        }
      }

      let totalVenda = null
      if (row.preco_venda !== null && row.qtd_venda !== null) {
        if (isOT) {
          totalVenda = (row.preco_venda / 100) * vnua * row.qtd_venda
        } else {
          totalVenda = row.preco_venda * row.qtd_venda
        }
      }

      // Calcular spread
      const spread = (row.preco_venda !== null && row.preco_compra !== null)
        ? row.preco_venda - row.preco_compra
        : null

      // Calcular spread percentual
      const spreadPercentual = (spread !== null && row.preco_compra !== null && row.preco_compra !== 0)
        ? (spread / row.preco_compra) * 100
        : null

      return {
        'id': row.id, // ID único da linha na tabela ti_livro_ordens
        'ranking': row.ranking, // Ranking da oferta (1 = melhor, 2 = segunda melhor, etc.)
        'Código_de_Negociação': row.codigo_negociacao || null,
        'nome_ativo': ativo?.nome_ativo || null,
        'imagem_ativo': ativo?.imagem_ativo || null,
        'ISIN': row.isin,
        'Tipologia_do_Título': tipologiaNome || null,
        'VNUA_/_Dividendos': row.vnua_dividendos,
        'Taxa_de_Cupão_(%)': ativo?.taxa_cupao,
        'Data_de_Emissão': ativo?.data_emissao,
        'Data_de_Vencimento': ativo?.data_maturidade,
        'Última_Cotação': row.ultima_cotacao,
        'Quantidade_Compra': row.qtd_compra,
        'Preço_Compra': row.preco_compra,
        'Yield_Compra': row.yield_compra,
        'Quantidade_Venda': row.qtd_venda,
        'Preço_Venda': row.preco_venda,
        'Yield_Venda': row.yield_venda,
        'Data_Atualização': row.data_atualizacao,
        // Novos campos calculados da view
        'dias_corridos': row.dias_corridos,
        'juros_corridos': row.juros_corridos,
        'dirty_price_compra': row.dirty_price_compra,
        'dirty_price_venda': row.dirty_price_venda,
        'data_ultimo_cupao': row.data_ultimo_cupao,
        'data_proximo_cupao': row.data_proximo_cupao,
        // Campos calculados para compatibilidade
        'total_compra': totalCompra,
        'total_venda': totalVenda,
        'spread': spread,
        'spread_percentual': spreadPercentual
      }
    })

    return transformedData
  } catch (error) {
    // Erro não esperado
    console.error('Erro inesperado ao buscar livro de ordens:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Erro interno do servidor'
    })
  }
})
