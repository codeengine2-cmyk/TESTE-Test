export interface CustodyAccount {
  id: number
  created_at: string
  user_id: string | null
  correctora_id: number
  conta: string
  descricao: string | null
  cliente_id: number | null
  // Relacionamentos (quando incluídos no select)
  ti_correctoras?: {
    id: number
    nome: string
  }
  ti_clientes?: {
    id: number
    nome: string
    email: string
  }
}

export interface CreateCustodyAccountDTO {
  correctora_id: number
  conta: string
  descricao?: string | null
  cliente_id?: number | null
}

export interface UpdateCustodyAccountDTO {
  correctora_id?: number
  conta?: string
  descricao?: string | null
  cliente_id?: number | null
}

export interface CreateCustodyAccountResponse {
  success: boolean
  message: string
  conta: CustodyAccount | null
}
