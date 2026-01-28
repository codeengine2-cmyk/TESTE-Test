/**
 * Interface para item do portfólio
 * Representa uma posição em carteira com todos os dados necessários para cálculos
 */
export interface PortfolioItem {
  conta_custodia_id: number
  conta_custodia: string | null
  cliente_id: number | null
  cliente_nome: string | null
  correctora: string | null
  ativo_id: number
  isin: string | null
  codigo_negociacao: string | null
  nome_ativo: string | null
  tipo_ativo: string | null
  descricao_tipologia_ativo: string | null
  sector: string | null
  imagem_ativo: string | null
  moeda_codigo: string | null
  data_emissao: string | null
  data_maturidade: string | null
  taxa_cupao: number | null
  valor_nominal: number | null
  quantidade: number
  preco_medio: number
  valor_investido: number
  data_ultimo_cupao: string
  data_proximo_cupao: string
  dias_corridos: number
  juros_corridos_brutos: number
  juros_corridos_liquidos: number
  cotacao_dia_anterior: number
  ultima_cotacao: number
  variacao_cotacao: number
  variacao_cotacao_pct: number
  vm_dia_anterior: number
  vm_atual: number
  variacao_vm: number
  mais_menos_valias: number

  // Rendimentos realizados (juros e dividendos já recebidos)
  juros_recebidos: number
  dividendos_recebidos: number

  // Campos para cálculo em tempo real
  juros_corridos_brutos_seg?: number
  juros_corridos_liquidos_seg?: number
  bodiva_base?: number
  bodiva_min?: number
  bodiva_max?: number
  correctora_base?: number
  correctora_min?: number
  correctora_max?: number
  cevama_base?: number
  cevama_min?: number
  cevama_max?: number
  data_calculo?: string

  // Valores iniciais (snapshot do banco) para base de cálculo
  initial_juros_corridos_brutos?: number
  initial_juros_corridos_liquidos?: number
  initial_vm_atual?: number

  // Campos calculados
  comissao_bodiva?: number
  comissao_correctora?: number
  comissao_cevama?: number
  total_comissoes?: number
  vm_liquido?: number
  valias_liquidas?: number
  alocacao_pct?: number
}
