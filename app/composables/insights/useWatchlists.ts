import type { Database } from '~/types/database.types'
import type { Watchlist, WatchlistWithItems, WatchlistAsset } from '~/types/shared/Watchlist'
import type { WatchlistData } from '~/types/shared/WatchlistData'
import type { AssetSelectOption } from '~/types/shared/Asset'

export const useWatchlists = () => {
  const supabase = useSupabaseClient<Database>()
  const user = useSupabaseUser()

  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * Obter todas as watchlists do utilizador
   */
  async function getUserWatchlists(): Promise<WatchlistWithItems[]> {
    if (!user.value?.sub) return []

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .from('ti_watchlists')
        .select(`
          *,
          ti_watchlist_items (
            id,
            ativo_id,
            created_at
          )
        `)
        .eq('user_id', user.value.sub)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      return (data || []).map(watchlist => ({
        id: watchlist.id,
        created_at: watchlist.created_at,
        user_id: watchlist.user_id,
        nome: watchlist.nome,
        items: (watchlist.ti_watchlist_items || []).map(item => ({
          id: item.id,
          created_at: item.created_at,
          watchlist_id: watchlist.id,
          ativo_id: item.ativo_id
        })),
        itemCount: watchlist.ti_watchlist_items?.length || 0
      }))
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar watchlists:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * Criar nova watchlist
   */
  async function createWatchlist(nome: string): Promise<Watchlist | null> {
    if (!user.value?.sub) {
      error.value = 'Utilizador não autenticado'
      return null
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: createError } = await supabase
        .from('ti_watchlists')
        .insert({
          user_id: user.value.sub,
          nome
        })
        .select()
        .single()

      if (createError) throw createError

      return data
    } catch (e: unknown) {
      const errorMessage = (e as Error).message
      error.value = errorMessage
      console.error('Erro ao criar watchlist:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * Atualizar nome da watchlist
   */
  async function updateWatchlistName(id: number, nome: string): Promise<boolean> {
    if (!user.value?.sub) return false

    loading.value = true
    error.value = null

    try {
      const { error: updateError } = await supabase
        .from('ti_watchlists')
        .update({ nome })
        .eq('id', id)
        .eq('user_id', user.value.sub)

      if (updateError) throw updateError

      return true
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao atualizar watchlist:', e)
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Eliminar watchlist
   */
  async function deleteWatchlist(id: number): Promise<boolean> {
    if (!user.value?.sub) return false

    loading.value = true
    error.value = null

    try {
      const { error: deleteError } = await supabase
        .from('ti_watchlists')
        .delete()
        .eq('id', id)
        .eq('user_id', user.value.sub)

      if (deleteError) throw deleteError

      return true
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao eliminar watchlist:', e)
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Adicionar ativo à watchlist
   */
  async function addAssetToWatchlist(watchlistId: number, ativoId: number): Promise<boolean> {
    loading.value = true
    error.value = null

    try {
      const { error: insertError } = await supabase
        .from('ti_watchlist_items')
        .insert({
          watchlist_id: watchlistId,
          ativo_id: ativoId
        })

      if (insertError) throw insertError

      return true
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao adicionar ativo à watchlist:', e)
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Remover ativo da watchlist
   */
  async function removeAssetFromWatchlist(watchlistId: number, ativoId: number): Promise<boolean> {
    loading.value = true
    error.value = null

    try {
      const { error: deleteError } = await supabase
        .from('ti_watchlist_items')
        .delete()
        .eq('watchlist_id', watchlistId)
        .eq('ativo_id', ativoId)

      if (deleteError) throw deleteError

      return true
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao remover ativo da watchlist:', e)
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Obter ativos de uma watchlist com dados completos
   */
  async function getWatchlistAssets(watchlistId: number): Promise<WatchlistAsset[]> {
    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .from('ti_watchlist_items')
        .select(`
          ativo_id,
          ti_ativos (
            id,
            codigo_negociacao,
            nome_ativo_calc,
            imagem_ativo
          )
        `)
        .eq('watchlist_id', watchlistId)

      if (fetchError) throw fetchError

      return (data || []).map(item => ({
        id: item.ti_ativos!.id,
        codigo_negociacao: item.ti_ativos!.codigo_negociacao,
        nome_ativo: item.ti_ativos!.nome_ativo_calc || undefined,
        imagem_ativo: item.ti_ativos!.imagem_ativo || undefined
      }))
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar ativos da watchlist:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * Buscar ativos para adicionar à watchlist (reutiliza a função das transações)
   */
  async function searchAssetsForWatchlist(query: string): Promise<AssetSelectOption[]> {
    if (!query || query.length < 2) {
      return []
    }

    loading.value = true
    error.value = null

    try {
      // Usar a mesma função RPC das transações
      const { data, error: searchError } = await supabase
        .rpc('f_buscar_ativos', { p_query: query })

      if (searchError) throw searchError

      if (!data) return []

      return data.map((ativo): AssetSelectOption => ({
        id: ativo.ativo_id!,
        label: ativo.codigo_negociacao!,
        description: ativo.nome_ativo || undefined,
        value: ativo.ativo_id!,
        codigo: ativo.codigo_negociacao!,
        data_maturidade: ativo.data_maturidade,
        periodicidade_cupao: ativo.periodicidade_cupao,
        taxa_cupao: ativo.taxa_cupao,
        valor_nominal: ativo.valor_nominal,
        tipo_nome: ativo.tipo_ativo,
        maturidade_em_anos: ativo.maturidade_em_anos
      }))
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar ativos:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * Obter dados completos da watchlist para exibição na tabela
   */
  async function getWatchlistData(watchlistId: number): Promise<WatchlistData[]> {
    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .rpc('fn_get_watchlist_completa', {
          p_watchlist_id: watchlistId
        })

      if (fetchError) throw fetchError

      return (data || []) as WatchlistData[]
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar dados da watchlist:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    getUserWatchlists,
    createWatchlist,
    updateWatchlistName,
    deleteWatchlist,
    addAssetToWatchlist,
    removeAssetFromWatchlist,
    getWatchlistAssets,
    searchAssetsForWatchlist,
    getWatchlistData
  }
}
