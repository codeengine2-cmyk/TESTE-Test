import { defineStore } from 'pinia'
import type { Broker } from '~/types/shared/Broker'

export const useBrokersStore = defineStore('brokers', () => {
  const supabase = useSupabaseClient()

  const brokers = ref<Broker[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchBrokers() {
    if (brokers.value.length > 0) return // Cache: não busca se já tem dados

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .from('ti_correctoras')
        .select('*')
        .order('nome', { ascending: true })

      if (fetchError) throw fetchError

      brokers.value = data || []
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar corretoras:', e)
    } finally {
      loading.value = false
    }
  }

  // Computed para formato do USelect
  const brokersForSelect = computed(() =>
    brokers.value.map((broker: Broker) => ({
      label: broker.nome,
      value: broker.id
    }))
  )

  return {
    brokers,
    loading,
    error,
    fetchBrokers,
    brokersForSelect
  }
})
