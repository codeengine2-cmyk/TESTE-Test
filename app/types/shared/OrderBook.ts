// Tipos para o livro de ordens baseado na view v_livro_ordens_calculado
export interface OrderBookEntry {
  'id': number // ID único da linha na tabela ti_livro_ordens
  'ranking': number // Ranking da oferta (1 = melhor oferta, 2 = segunda melhor, etc.)
  'Código_de_Negociação': string
  'nome_ativo': string | null
  'imagem_ativo': string | null
  'ISIN': string
  'Tipologia_do_Título': string
  'VNUA_/_Dividendos': number
  'Taxa_de_Cupão_(%)': number | null
  'Data_de_Emissão': string | null
  'Data_de_Vencimento': string | null
  'Última_Cotação': number
  'Data': string | null
  'Quantidade_Compra': number | null
  'Preço_Compra': number | null
  'Yield_Compra': number | null
  'Quantidade_Venda': number | null
  'Preço_Venda': number | null
  'Yield_Venda': number | null
  'Data_Atualização': string | null
  // Novos campos calculados da view
  'dias_corridos': number | null
  'juros_corridos': number | null
  'dirty_price_compra': number | null
  'dirty_price_venda': number | null
  'data_ultimo_cupao': string | null
  'data_proximo_cupao': string | null
}

// Interface para exibição processada (com campos calculados)
export interface OrderBookDisplay extends OrderBookEntry {
  // Campos calculados para exibição
  total_compra?: number // Quantidade_Compra * Preço_Compra
  total_venda?: number // Quantidade_Venda * Preço_Venda
  spread?: number // diferença entre Preço_Venda e Preço_Compra
  spread_percentual?: number // spread em percentual
}

// Filtros para o livro de ordens
export interface OrderBookFilters {
  isin?: string // Filtro por ISIN específico
  tipologia?: string // Filtro por tipologia do título
  side?: 'buy' | 'sell' | 'all' // Filtro por lado (compra/venda/ambos)
  min_price?: number
  max_price?: number
  min_quantity?: number
  max_quantity?: number
}

// Resumo/totais do livro de ordens
export interface OrderBookSummary {
  total_buy_orders: number // Total de ordens de compra
  total_sell_orders: number // Total de ordens de venda
  total_buy_value: number // Valor total das ordens de compra
  total_sell_value: number // Valor total das ordens de venda
  total_buy_quantity: number // Quantidade total de compra
  total_sell_quantity: number // Quantidade total de venda
  unique_assets: number // Número de ativos únicos
  avg_buy_price: number // Preço médio de compra
  avg_sell_price: number // Preço médio de venda
}
