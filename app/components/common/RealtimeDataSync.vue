<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import type { RealtimeChannel } from '@supabase/supabase-js'

interface Props {
  // Tabela base para ouvir mudanças (ex: 'ti_livro_ordens', 'ti_dados_mercado')
  tableName: string
  // Função callback para recarregar dados
  onDataChange: () => Promise<void>
  // Delay do debounce em ms (padrão: 500ms)
  debounceDelay?: number
  // Se deve fazer carga inicial
  initialLoad?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  debounceDelay: 500,
  initialLoad: true
})

const supabase = useSupabaseClient()
const isConnected = ref(false)
const lastUpdate = ref<Date | null>(null)
const channel = ref<RealtimeChannel | null>(null)

// Timer para debounce manual
let debounceTimer: ReturnType<typeof setTimeout> | null = null

// Função com debounce para recarregar dados
const debouncedRefresh = async () => {
  // Limpar timer anterior se existir
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }

  // Criar novo timer
  debounceTimer = setTimeout(async () => {
    try {
      await props.onDataChange()
      lastUpdate.value = new Date()
    } catch (error) {
      console.error(`Erro ao recarregar dados da tabela ${props.tableName}:`, error)
    }
  }, props.debounceDelay)
}

// Configurar subscrição Realtime
const setupRealtimeSubscription = () => {
  // Criar canal único baseado no nome da tabela
  const channelName = `realtime-${props.tableName}-${Date.now()}`

  channel.value = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*', // Ouvir INSERT, UPDATE, DELETE
        schema: 'public',
        table: props.tableName
      },
      (payload) => {
        console.log(`🔄 Mudança detectada na tabela ${props.tableName}:`, payload.eventType)

        // Disparar atualização com debounce
        debouncedRefresh()
      }
    )
    .subscribe((status) => {
      console.log(`📡 Status da subscrição ${props.tableName}:`, status)
      isConnected.value = status === 'SUBSCRIBED'
    })
}

// Limpar subscrição
const cleanup = () => {
  // Limpar timer de debounce
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }

  // Limpar canal Realtime
  if (channel.value) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    supabase.removeChannel(channel.value as any)
    channel.value = null
    isConnected.value = false
  }
}

// Lifecycle hooks
onMounted(async () => {
  // Carga inicial se solicitada
  if (props.initialLoad) {
    await debouncedRefresh()
  }

  // Configurar subscrição Realtime
  setupRealtimeSubscription()
})

onUnmounted(() => {
  cleanup()
})

// Expor estado para componente pai
defineExpose({
  isConnected,
  lastUpdate,
  refresh: debouncedRefresh,
  cleanup
})
</script>

<template>
  <!-- Componente invisível - apenas lógica -->
  <div v-if="false">
    <!-- Slot para indicador de debug (opcional) -->
    <slot
      name="indicator"
      :is-connected="isConnected"
      :last-update="lastUpdate"
    />
  </div>
</template>
