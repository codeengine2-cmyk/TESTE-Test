// Tipo deve corresponder exatamente ao enum do Supabase
export type Mercado = 'primário' | 'secundário'

export interface BrokerPricing {
  id: number
  correctora_id: number
  tipo_transacao_id: number
  tipo_ativo_id: number
  mercado: Mercado
  correctora_base: number | null
  correctora_min: number | null
  correctora_max: number | null
  cevama_base: number | null
  cevama_min: number | null
  cevama_max: number | null
  bodiva_base: number | null
  bodiva_min: number | null
  bodiva_max: number | null
  ultima_atualizacao: string | null
  atualizado_por: string | null
  link_precario: string | null
}

export interface BrokerPricingWithRelations extends BrokerPricing {
  ti_correctoras?: {
    nome: string
  }
  ti_tipologia_ativos?: {
    nome: string
  }
  ti_tipo_transacoes?: {
    nome: string
  }
}

export interface BrokerPricingQuery {
  correctora_id?: number
  tipo_transacao_id?: number
  tipo_ativo_id?: number
  mercado?: Mercado
}
