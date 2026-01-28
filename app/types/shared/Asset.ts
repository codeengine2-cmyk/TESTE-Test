export interface Asset {
  id: number
  created_at: string
  tipo_id: number
  isin: string
  codigo_negociacao: string
  codigo_cfi: string | null
  valor_nominal: number | null
  valor_emissao: number | null
  data_emissao: string | null
  data_maturidade: string | null
  quantidade: number | null
  taxa_cupao: number | null
  periodicidade_cupao: string | null
  is_ativo: boolean
  sector: string | null
  entidade: string | null
  is_negociavel: boolean
}

export interface AssetSearchResult {
  ativo_id: number
  codigo_negociacao: string
  isin: string
  valor_nominal: number | null
  data_emissao: string | null
  data_maturidade: string | null
  taxa_cupao: number | null
  periodicidade_cupao: string | null
  nome_ativo: string
  maturidade_em_anos: number | null
  tipo_ativo: string
  imagem_ativo: string | null
  // Campos de moeda - usados para evitar chamadas adicionais ao Supabase
  moeda_id: number | null
  moeda_codigo: string | null
  moeda_nome: string | null
}

export interface AssetSelectOption {
  id: number
  label: string
  description?: string
  value: number
  codigo: string
  data_maturidade?: string | null
  periodicidade_cupao?: string | null
  taxa_cupao?: number | null
  valor_nominal?: number | null
  tipo_nome?: string | null
  maturidade_em_anos?: number | null
}
