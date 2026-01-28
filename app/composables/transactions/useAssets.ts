import type { AssetSelectOption } from '~/types/shared/Asset'
import type { Database } from '~/types/database.types'

export const useAssets = () => {
  const supabase = useSupabaseClient<Database>()

  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * Buscar ativos por código de negociação ou nome
   * Usa a função RPC f_buscar_ativos com pg_trgm para busca por similaridade
   * Suporta:
   * - Busca flexível (ex: "otme" encontra "OT-ME")
   * - Busca por código e nome simultaneamente
   */
  async function searchAssets(query: string): Promise<AssetSelectOption[]> {
    if (!query || query.length < 2) {
      return []
    }

    loading.value = true
    error.value = null

    try {
      // Usar a função RPC com pg_trgm para busca por similaridade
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
   * Buscar ativos iniciais (primeiros 15)
   */
  async function getInitialAssets(): Promise<AssetSelectOption[]> {
    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .from('v_ti_ativos_resumo')
        .select('ativo_id, codigo_negociacao, nome_ativo, isin, data_maturidade, periodicidade_cupao, taxa_cupao, valor_nominal, tipo_ativo, maturidade_em_anos')
        .order('codigo_negociacao')
        .limit(15)

      if (fetchError) throw fetchError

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
      console.error('Erro ao buscar ativos iniciais:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * Buscar ativo por ID
   */
  async function getAssetById(id: number) {
    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .from('ti_ativos')
        .select('*')
        .eq('id', id)
        .single()

      if (fetchError) throw fetchError

      return data
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar ativo:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    searchAssets,
    getInitialAssets,
    getAssetById
  }
}
