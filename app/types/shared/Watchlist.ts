export interface Watchlist {
  id: number
  created_at: string | null
  user_id: string
  nome: string
}

export interface WatchlistItem {
  id: number
  created_at: string | null
  watchlist_id: number
  ativo_id: number
}

export interface WatchlistWithItems extends Watchlist {
  items: WatchlistItem[]
  itemCount: number
}

export interface WatchlistAsset {
  id: number
  codigo_negociacao: string
  nome_ativo?: string
  imagem_ativo?: string
}
