import type { Database } from '~/types/database.types'

export type TiPapelEnum = Database['public']['Enums']['ti_papel_enum']

export interface UserProfile {
  id: string
  criado_em: string
  nome: string
  foto: string | null
  email: string
  telefone: string | null
  papel: TiPapelEnum
}

export type UserProfileInsert = Database['public']['Tables']['ti_perfis']['Insert']
export type UserProfileUpdate = Database['public']['Tables']['ti_perfis']['Update']
export type UserProfileRow = Database['public']['Tables']['ti_perfis']['Row']
