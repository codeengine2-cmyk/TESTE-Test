import type { Database } from '~/types/database.types'
import { useSupabaseClient, useSupabaseUser } from '#imports'
import { useDataCache } from '~/composables/common/useDataCache'
import { ref } from 'vue'

// Tipo de retorno da função fn_atualizar_historico_cupoes
interface AtualizarCupoesResult {
  contas_processadas: number
  cupoes_snapshots_criados: number
  data_inicio_usada: string
  transacoes_cupoes_inseridas: number
}

export function useCoupons() {
  const supabase = useSupabaseClient<Database>()
  const user = useSupabaseUser()
  const { invalidateTransactionsCache } = useDataCache()

  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
     * Atualiza o histórico de cupões chamando a função RPC do Supabase
     * @param contaCustodiaId - ID da conta de custódia (opcional, processa todas se não especificado)
     * @param dataFim - Data limite para processamento (opcional)
     */
  async function atualizarHistoricoCupoes(
    contaCustodiaId?: number,
    dataFim?: string
  ): Promise<AtualizarCupoesResult | null> {
    if (!user.value) {
      error.value = 'Utilizador não autenticado'
      return null
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: rpcError } = await supabase.rpc('fn_atualizar_historico_cupoes', {
        p_conta_custodia_id: contaCustodiaId,
        p_data_fim: dataFim
      })

      if (rpcError) throw rpcError

      // Invalidar cache de transações após atualizar cupões
      invalidateTransactionsCache()

      // A função retorna um array, pegamos o primeiro elemento
      const result = Array.isArray(data) ? data[0] : data
      return result as AtualizarCupoesResult
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao atualizar histórico de cupões:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    atualizarHistoricoCupoes
  }
}
