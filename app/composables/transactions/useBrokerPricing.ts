import type { BrokerPricingWithRelations } from '~/types/shared/BrokerPricing'
import type { BrokerPricingResponse } from '~/types/api/CalculationsApi'

export const useBrokerPricing = () => {
  const user = useSupabaseUser()

  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * Buscar preçário para uma transação específica
   * Útil para calcular comissões no formulário de transações
   * Agora usa a API do servidor em vez de chamadas diretas ao Supabase
   */
  async function getPricingForTransaction(
    correctora_id: number,
    tipo_transacao: 'compra' | 'venda',
    tipo_ativo_nome: string,
    mercado: 'primário' | 'secundário'
  ): Promise<BrokerPricingWithRelations | null> {
    // Verifica se o usuário está autenticado
    if (!user.value) {
      console.warn('Usuário não autenticado. Não é possível buscar preçário.')
      return null
    }

    loading.value = true
    error.value = null

    try {
      // Chama a API do servidor para buscar o preçário
      const response = await $fetch<BrokerPricingResponse>('/api/broker-pricing', {
        query: {
          correctoraId: correctora_id,
          tipoTransacao: tipo_transacao,
          tipoAtivoNome: tipo_ativo_nome,
          mercado
        }
      })

      return response.pricing
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar preçário para transação:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    getPricingForTransaction
  }
}
