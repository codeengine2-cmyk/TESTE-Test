import type { Database } from '~/types/database.types'

export type CustodyAccountAccess = Database['public']['Tables']['ti_conta_custodia_acessos']['Row']
export type CustodyAccountAccessInsert = Database['public']['Tables']['ti_conta_custodia_acessos']['Insert']
export type TipoAcessoConta = Database['public']['Enums']['ti_tipo_acesso_conta']
