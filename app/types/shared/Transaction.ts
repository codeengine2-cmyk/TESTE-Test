export interface Transaction {
  id: number
  created_at: string
  conta_custodia_id: number
  ativo_id: number
  tipo_transacao_id: number
  mercado: 'primário' | 'secundário'
  data_liquidacao: string | null
  quantidade: number | null
  preco: number | null
  juros_corridos_brutos: number | null
  iac: number | null
  juros_corridos_liquidos: number | null
  comissao_correctora: number | null
  comissao_cevama: number | null
  comissao_bodiva: number | null
  iva: number | null
  total_movimentar: number | null
}

export interface TransactionInsert {
  conta_custodia_id: number
  ativo_id: number
  tipo_transacao_id: number
  mercado?: 'primário' | 'secundário'
  data_liquidacao?: string | null
  quantidade?: number | null
  preco?: number | null
  juros_corridos_brutos?: number | null
  iac?: number | null
  juros_corridos_liquidos?: number | null
  comissao_correctora?: number | null
  comissao_cevama?: number | null
  comissao_bodiva?: number | null
  iva?: number | null
  total_movimentar?: number | null
}

export interface TransactionUpdate {
  conta_custodia_id?: number
  ativo_id?: number
  tipo_transacao_id?: number
  mercado?: 'primário' | 'secundário'
  data_liquidacao?: string | null
  quantidade?: number | null
  preco?: number | null
  juros_corridos_brutos?: number | null
  iac?: number | null
  juros_corridos_liquidos?: number | null
  comissao_correctora?: number | null
  comissao_cevama?: number | null
  comissao_bodiva?: number | null
  iva?: number | null
  total_movimentar?: number | null
}

export interface TransactionWithRelations {
  // Campos base da Transaction
  id: number
  created_at: string
  conta_custodia_id: number
  ativo_id: number
  tipo_transacao_id: number
  mercado: 'primário' | 'secundário'
  data_liquidacao: string | null
  quantidade: number | null
  preco: number | null
  juros_corridos_brutos: number | null
  iac: number | null
  juros_corridos_liquidos: number | null
  comissao_correctora: number | null
  comissao_cevama: number | null
  comissao_bodiva: number | null
  iva: number | null
  total_movimentar: number | null

  // Relacionamentos da tabela
  ti_conta_custodia?: {
    conta: string
    ti_correctoras?: {
      nome: string
    }
  }
  ti_ativos?: {
    codigo_negociacao: string
  }
  ti_tipo_transacoes?: {
    nome: string
  }

  // Campos adicionais da view v_ti_transacoes_detalhe
  tipo_transacao?: string
  conta_custodia?: string
  transacao_id?: number

  // Campos de conta de custódia (Fase 3 - eliminação de chamadas ao Supabase)
  // Permite carregamento instantâneo sem buscar conta de custódia separadamente
  cliente_id?: number | null // ID do cliente associado à conta de custódia

  // Campos completos do ativo (Fase 3 - eliminação de chamadas ao Supabase)
  // Permite construir AssetSelectOption diretamente sem buscar v_ti_ativos_resumo
  ativo_codigo?: string | null // codigo_negociacao do ativo
  ativo_nome?: string | null // nome do ativo
  ativo_tipo?: string | null // tipo do ativo (OT, BT, etc.)
  ativo_valor_nominal?: number | null // valor nominal do ativo
  ativo_taxa_cupao?: number | null // taxa de cupão do ativo
  ativo_periodicidade_cupao?: string | null // periodicidade do cupão (semestral, anual, etc.)
  ativo_data_maturidade?: string | null // data de maturidade do ativo
  ativo_maturidade_em_anos?: number | null // maturidade em anos

  // Campos de moeda (Fase 3 - eliminação de chamadas ao Supabase)
  // Permite preencher código de moeda diretamente sem chamar getAssetCurrency()
  moeda_codigo?: string | null // código da moeda (ex: AOA, USD)
  moeda_id?: number | null // ID da moeda na tabela ti_moedas
}

export interface TransactionDetail {
  transacao_id: number
  conta_custodia_id: number | null
  conta_custodia: string
  correctora: string
  cliente_id: number | null
  cliente_nome: string | null
  isin: string | null
  codigo_negociacao: string
  nome_ativo: string
  tipo_ativo: string
  descricao_tipologia_ativo: string | null
  sector: string | null
  mercado: 'primário' | 'secundário'
  data_emissao: string | null
  data_maturidade: string | null
  taxa_cupao: number | null
  valor_nominal: number | null
  periodicidade_cupao: string | null // Periodicidade do cupão (semestral, anual, etc.)
  maturidade_anos: number | null // Maturidade em anos
  tipo_transacao: string
  tipo_transacao_id: number | null // ID do tipo de transação
  data_liquidacao: string | null
  quantidade: number | null
  preco: number | null
  preco_medio: number | null // Preço médio da posição
  custo_compra: number | null // Custo total de compra
  preco_medio_dirty: number | null // Preço médio dirty (com juros acumulados)
  custo_compra_dirty: number | null // Custo total de compra dirty (com juros acumulados)
  margem_venda: number | null // Margem de venda (lucros líquidos)
  lucros_realizados: number | null // Lucros realizados na venda
  juros_corridos_brutos: number | null
  iac: number | null
  juros_corridos_liquidos: number | null
  comissao_correctora: number | null
  comissao_cevama: number | null
  comissao_bodiva: number | null
  iva: number | null
  total_movimentar: number | null
  ativo_id: number
  // Campos de moeda (Fase 3 - eliminação de chamadas ao Supabase)
  moeda_codigo: string | null // código da moeda (ex: AOA, USD)
  moeda_id: number | null // ID da moeda na tabela ti_moedas
}
