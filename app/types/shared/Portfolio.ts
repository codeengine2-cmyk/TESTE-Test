/**
 * Tipos para a view v_carteira_saldos
 * Representa o saldo consolidado da carteira de investimentos
 */

export interface PortfolioBalance {
  // Identificadores
  conta_custodia: string
  correctora: string

  // Informações do Ativo
  codigo_negociacao: string
  entidade: string
  valor_nominal: number
  nome_ativo: string
  imagem_ativo: string | null
  tipo_ativo: string
  data_emissao: string
  data_maturidade: string
  sector: string | null

  // Quantidade e Preços
  quantidade: number
  preco_medio: number | null

  // Cotações
  ultima_cotacao: number | null
  cotacao_dia_anterior: number | null
  variacao_cotacao: number | null
  variacao_percentual: number | null

  // Valores Financeiros
  valor_investido: number
  valor_mercado_dia_anterior: number | null
  valor_mercado: number | null
  variacao_diaria_vm: number | null
  pl_potencial: number | null

  // Cupões e Juros Corridos
  ultimo_cupao: string | null
  proximo_cupao: string | null
  juros_corridos_brutos: number | null
  juros_corridos_brutos_por_segundo: number | null
  iac: number | null
  iac_por_segundo: number | null
  juros_corridos_liquidos: number | null
  juros_corridos_liquidos_por_segundo: number | null

  // Comissões (venda total no mercado secundário)
  comissao_correctora: number | null
  comissao_correctora_por_segundo: number | null
  comissao_cevama: number | null
  comissao_cevama_por_segundo: number | null
  comissao_bodiva: number | null
  comissao_bodiva_por_segundo: number | null

  // Timestamp do cálculo
  data_hora_calculo: string | null
}

/**
 * Filtros para busca de saldos da carteira
 */
export interface PortfolioBalanceFilters {
  tipo_ativo?: string
  codigo_negociacao?: string
  conta_custodia?: string
  correctora?: string
}

/**
 * Resumo agregado da carteira
 */
export interface PortfolioSummary {
  total_investido: number
  total_valor_mercado: number
  total_pl_potencial: number
  variacao_diaria_total: number
  rentabilidade_percentual: number
  quantidade_ativos: number
}

/**
 * Agrupamento por tipo de ativo
 */
export interface PortfolioByAssetType {
  tipo_ativo: string
  quantidade_ativos: number
  valor_investido: number
  valor_mercado: number
  pl_potencial: number
  percentual_carteira: number
}
