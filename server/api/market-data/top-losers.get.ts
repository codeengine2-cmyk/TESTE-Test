import { serverSupabaseClient } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const limit = parseInt(query.limit as string) || 10
  const tipologias = query.tipologias as string | undefined

  const supabase = await serverSupabaseClient(event)

  try {
    // Construir query base
    let queryBuilder = supabase
      .from('v_ti_ativos_mercado')
      .select('*')
      .lt('variacao', 0) // Apenas variações negativas

    // Aplicar filtro de tipologias se fornecido
    if (tipologias) {
      const tipologiasList = tipologias.split(',').map(t => t.trim())
      queryBuilder = queryBuilder.in('tipo_tipologia', tipologiasList)
    }

    // Executar query
    const { data, error } = await queryBuilder
      .order('variacao', { ascending: true }) // Ordenar do mais negativo para o menos negativo
      .limit(limit)

    if (error) {
      console.error('Erro na query top-losers:', error)
      return []
    }

    // Se não há dados reais, retornar array vazio
    if (!data || data.length === 0) {
      return []
    }

    // Mapear dados reais para o formato esperado
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = data.map((item: any) => ({
      id: item.id,
      imagem_ativo: item.imagem_ativo || null,
      codigo_negociacao: item.codigo_negociacao || '',
      nome_completo: item.nome_completo || '',
      tipo_tipologia: item.tipo_tipologia || '',
      cotacao: item.cotacao,
      variacao: item.variacao,
      numero_negocios: item.numero_negocios,
      quantidade: item.quantidade,
      montante: item.montante
    }))

    return result
  } catch (error) {
    console.error('Erro no endpoint top-losers:', error)
    return []
  }
})
