<script setup lang="ts">
import { ref } from 'vue'
import RealtimeDataSync from '~/components/common/RealtimeDataSync.vue'

interface Props {
  // Componente filho a renderizar (BiggestGainsSection, BiggestLossesSection, MostTradedSection)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: any
  // Props para passar ao componente filho
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  componentProps?: Record<string, any>
}

defineProps<Props>()

// Referência para o componente filho
const childComponentRef = ref()

// Função callback para atualizações Realtime
const handleMarketDataUpdate = async () => {
  console.log('📈 Atualização Realtime detectada nos Dados de Mercado')

  // Se o componente filho tem método de refresh, chamá-lo
  if (childComponentRef.value?.refresh) {
    await childComponentRef.value.refresh()
  }

  // Ou se tem método de reload específico
  if (childComponentRef.value?.reloadData) {
    await childComponentRef.value.reloadData(true)
  }
}

// Expor métodos para componente pai
defineExpose({
  refresh: handleMarketDataUpdate,
  childComponent: childComponentRef
})
</script>

<template>
  <div class="w-full">
    <!-- Componente Realtime para ouvir mudanças na tabela ti_dados_mercado -->
    <RealtimeDataSync
      table-name="ti_dados_mercado"
      :on-data-change="handleMarketDataUpdate"
      :initial-load="false"
      :debounce-delay="500"
    >
      <!-- Indicador de conexão para dados de mercado -->
      <template #indicator="{ isConnected, lastUpdate }">
        <div
          class="realtime-status"
          :class="{ connected: isConnected, disconnected: !isConnected }"
        >
          <UIcon
            :name="isConnected ? 'i-lucide-trending-up' : 'i-lucide-trending-down'"
            class="w-3 h-3"
          />
          <span>Mercado {{ isConnected ? 'Live' : 'Offline' }}</span>
          <span
            v-if="lastUpdate"
            class="text-xs opacity-75"
          >
            {{ lastUpdate.toLocaleTimeString() }}
          </span>
        </div>
      </template>
    </RealtimeDataSync>

    <!-- Renderizar componente filho dinamicamente -->
    <component
      :is="component"
      ref="childComponentRef"
      v-bind="componentProps"
    />
  </div>
</template>

<style scoped>
/* Estilos específicos para indicador de mercado */
.realtime-status {
  @apply flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-300;
}

.realtime-status.connected {
  @apply bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200;
  animation: pulse-green 2s infinite;
}

.realtime-status.disconnected {
  @apply bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200;
}

@keyframes pulse-green {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
</style>
