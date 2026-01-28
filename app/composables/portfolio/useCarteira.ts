import type { Database } from '~/types/database.types'

export const useCarteira = () => {
  const supabase = useSupabaseClient<Database>()
  const user = useSupabaseUser()

  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
     * Buscar saldos da carteira a mercado
     * Chama a função RPC f_carteira_saldos_mercado
     */
  async function getCarteiraSaldosMercado() {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return []
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .rpc('f_carteira_saldos_mercado')

      if (fetchError) throw fetchError

      return data || []
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar saldos da carteira:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * Buscar saldos da carteira a mercado (versão 2)
   * Chama a função RPC f_carteira_saldos_mercado_v2
   * Inclui campos adicionais: juros_recebidos e dividendos_recebidos
   */
  async function getCarteiraSaldosMercadoV2() {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return []
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .rpc('f_carteira_saldos_mercado_v2')

      if (fetchError) throw fetchError

      return data || []
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar saldos da carteira (v2):', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * Buscar saldos da carteira (visão detalhada)
   * Chama a função RPC f_carteira_saldos
   */
  async function getCarteiraSaldos() {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return []
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .rpc('f_carteira_saldos')

      if (fetchError) throw fetchError

      return data || []
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar saldos detalhados:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * Buscar posição histórica da carteira (versão 2)
   * Chama a função RPC f_carteira_posicao_historica_v2
   * Inclui campos adicionais: juros_recebidos e dividendos_recebidos
   */
  async function getCarteiraPosicaoHistoricaV2(data: string) {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return []
    }

    loading.value = true
    error.value = null

    try {
      const { data: historicalData, error: fetchError } = await supabase
        .rpc('f_carteira_posicao_historica_v2', { p_data: data })

      if (fetchError) throw fetchError

      return historicalData || []
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar posição histórica (v2):', e)
      return []
    } finally {
      loading.value = false
    }
  }

  async function getContasInfo() {
    if (!user.value) return []

    try {
      const { data, error: fetchError } = await supabase
        .from('ti_conta_custodia')
        .select(`
                    id,
                    conta,
                    correctora_id,
                    cliente_id,
                    ti_clientes (nome),
                    ti_correctoras (nome)
                `)

      if (fetchError) throw fetchError
      return data
    } catch (e) {
      console.error('Erro ao buscar info das contas:', e)
      return []
    }
  }

  return {
    loading,
    error,
    getCarteiraSaldosMercado,
    getCarteiraSaldosMercadoV2,
    getCarteiraSaldos,
    getCarteiraPosicaoHistoricaV2,
    getContasInfo
  }
}
