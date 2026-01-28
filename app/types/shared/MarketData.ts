/**
 * Dados de mercado dos ativos - baseado na view v_ti_ativos_mercado
 */
export interface MarketData {
  id: number
  imagem_ativo: string | null
  codigo_negociacao: string
  nome_completo: string
  tipo_tipologia: string | null
  cotacao: number | null
  variacao: number | null
  numero_negocios: number | null
  quantidade: number | null
  montante: number | null
}

/**
 * Dados de mercado formatados para exibição na tabela
 */
export interface MarketDataDisplay {
  id: number
  imagem_ativo: string | null
  codigo_negociacao: string
  nome_completo: string
  tipo_tipologia: string
  cotacao: string
  cotacao_num: number
  variacao: string
  variacao_num: number
  numero_negocios: string
  numero_negocios_num: number
  quantidade: string
  quantidade_num: number
  montante: string
  montante_num: number
}
