/**
 * Dados completos de um ativo na watchlist
 */
export interface WatchlistData {
  // Identificação
  ativo_id: number
  codigo_negociacao: string
  imagem_ativo: string | null
  nome_completo: string | null
  tipo_tipologia: string | null

  // Mercado Hoje
  cotacao: number
  variacao: number
  numero_negocios_dia: number
  montante_dia: number

  // Livro de Ordens - Quantidades
  qtd_melhor_compra: number
  qtd_melhor_venda: number

  // Livro de Ordens - Preços e Yields
  preco_compra: number | null
  preco_venda: number | null
  yield_compra: number | null
  yield_venda: number | null
  dirty_price_compra: number | null
  dirty_price_venda: number | null
  juros_corridos: number | null
  dias_corridos: number | null
  data_proximo_cupao: string | null

  // Dados Fixos
  data_maturidade: string | null

  // Volumes Históricos (Financeiro)
  volume_3m: number
  volume_6m: number
  volume_1y: number

  // Volumes Históricos (Nº Negócios)
  negocios_3m: number
  negocios_6m: number
  negocios_1y: number
}
