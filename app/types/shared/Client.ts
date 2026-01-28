import type { Database } from '~/types/database.types'

export type Client = Database['public']['Tables']['ti_clientes']['Row']
export type ClientInsert = Database['public']['Tables']['ti_clientes']['Insert']
export type ClientUpdate = Database['public']['Tables']['ti_clientes']['Update']
