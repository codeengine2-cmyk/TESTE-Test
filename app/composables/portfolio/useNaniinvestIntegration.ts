import { ref, onMounted, onUnmounted } from 'vue'
import { useSupabaseClient } from '#imports'
import type { Database } from '~/types/database.types'

type IntegrationData = Database['public']['Tables']['ti_global_integration_data']['Row']

/**
 * Composable para buscar e calcular em tempo real o saldo da integração Naniinvest.
 * O saldo é atualizado a cada segundo com base no `lucro_por_segundo`.
 */
export function useNaniinvestIntegration() {
  const supabase = useSupabaseClient<Database>()

  // Estado
  const integrationData = ref<IntegrationData | null>(null)
  const saldoAtual = ref<number>(0)
  const loading = ref(false)
  const error = ref<string | null>(null)

  let intervalId: ReturnType<typeof setInterval> | null = null

  /**
     * Busca os dados da integração Naniinvest na tabela ti_global_integration_data
     */
  const fetchIntegrationData = async () => {
    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .from('ti_global_integration_data')
        .select('*')
        .eq('integration_name', 'SIGA')
        .maybeSingle()

      if (fetchError) {
        throw fetchError
      }

      integrationData.value = data

      if (data) {
        // Calcular saldo inicial com segundos decorridos
        calcularSaldoInicial(data)
        // Iniciar atualização em tempo real
        iniciarAtualizacaoTempoReal(data)
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Erro ao buscar dados da integração'
      console.error('Erro ao buscar dados Naniinvest:', err)
    } finally {
      loading.value = false
    }
  }

  /**
     * Calcula o saldo inicial baseado nos segundos decorridos desde last_updated
     */
  const calcularSaldoInicial = (data: IntegrationData) => {
    const saldoBase = data.saldo_atual ?? 0
    const lucroPorSegundo = data.lucro_por_segundo ?? 0
    const lastUpdated = data.last_updated

    if (!lastUpdated || lucroPorSegundo === 0) {
      saldoAtual.value = saldoBase
      return
    }

    // Calcular segundos decorridos
    const lastUpdatedDate = new Date(lastUpdated)
    const agora = new Date()
    const segundosDecorridos = Math.floor((agora.getTime() - lastUpdatedDate.getTime()) / 1000)

    // Saldo atual = saldo base + (lucro por segundo * segundos decorridos)
    saldoAtual.value = saldoBase + (lucroPorSegundo * Math.max(0, segundosDecorridos))
  }

  /**
     * Inicia o intervalo para atualizar o saldo a cada segundo
     */
  const iniciarAtualizacaoTempoReal = (data: IntegrationData) => {
    // Limpar intervalo anterior se existir
    if (intervalId) {
      clearInterval(intervalId)
    }

    const lucroPorSegundo = data.lucro_por_segundo ?? 0

    if (lucroPorSegundo === 0) {
      return
    }

    // Atualizar saldo a cada segundo
    intervalId = setInterval(() => {
      saldoAtual.value += lucroPorSegundo
    }, 1000)
  }

  /**
     * Para a atualização em tempo real
     */
  const pararAtualizacao = () => {
    if (intervalId) {
      clearInterval(intervalId)
      intervalId = null
    }
  }

  // Lifecycle hooks
  onMounted(() => {
    fetchIntegrationData()
  })

  onUnmounted(() => {
    pararAtualizacao()
  })

  return {
    integrationData,
    saldoAtual,
    loading,
    error,
    fetchIntegrationData,
    pararAtualizacao
  }
}
