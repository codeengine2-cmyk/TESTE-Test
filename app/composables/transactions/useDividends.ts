import type { Database } from '~/types/database.types'

// Tipo de retorno da função fn_processar_dividendos
interface ProcessarDividendosResult {
  contas_processadas: number
  dividendos_processados: number
  transacoes_criadas: number
}

export function useDividends() {
  const supabase = useSupabaseClient<Database>()
  const user = useSupabaseUser()
  const { invalidateTransactionsCache } = useDataCache()

  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * Processa dividendos chamando a função RPC do Supabase
   * @param contaCustodiaId - ID da conta de custódia (opcional, processa todas se não especificado)
   * @param dataFim - Data limite para processamento (opcional)
   */
  async function processarDividendos(
    contaCustodiaId?: number,
    dataFim?: string
  ): Promise<ProcessarDividendosResult | null> {
    if (!user.value) {
      error.value = 'Utilizador não autenticado'
      return null
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: rpcError } = await supabase.rpc('fn_processar_dividendos', {
        p_conta_custodia_id: contaCustodiaId,
        p_data_fim: dataFim
      })

      if (rpcError) throw rpcError

      // Invalidar cache de transações após processar dividendos
      invalidateTransactionsCache()

      // A função retorna um array, pegamos o primeiro elemento
      const result = Array.isArray(data) ? data[0] : data
      return result as ProcessarDividendosResult
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao processar dividendos:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    processarDividendos
  }
}
