<script setup lang="ts">
const props = defineProps<{
  loading: boolean
  viewMode: 'client_account' | 'account' | 'aggregated'
  isGestor: boolean
}>()

defineEmits<{
  'refresh': []
  'settings': []
  'update:viewMode': [value: 'client_account' | 'account' | 'aggregated']
}>()

const allItems = [
  {
    label: 'Por Ativo',
    value: 'aggregated',
    icon: 'i-heroicons-squares-2x2'
  },
  {
    label: 'Por Cliente',
    value: 'client_account',
    icon: 'i-heroicons-user-group',
    visibleOnlyForGestor: true
  },
  {
    label: 'Por Correctora',
    value: 'account',
    icon: 'i-heroicons-building-library'
  }
]

// Filtrar items baseado no papel do usuário
const filteredItems = computed(() => {
  return allItems.filter((item) => {
    // Se o item não é exclusivo para gestor, mostrar para todos
    if (!item.visibleOnlyForGestor) return true
    // Se é exclusivo para gestor, mostrar apenas se for gestor
    return props.isGestor
  })
})
</script>

<template>
  <div class="flex justify-between items-center gap-2">
    <!-- Seletor de Visualização (Moderno) -->
    <div class="flex items-center bg-neutral-100 dark:bg-neutral-800 rounded-lg p-1 gap-1">
      <UTooltip
        v-for="item in filteredItems"
        :key="item.value"
        :text="item.label"
      >
        <UButton
          :icon="item.icon"
          :label="viewMode === item.value ? item.label : undefined"
          :color="'primary'"
          :variant="viewMode === item.value ? 'solid' : 'ghost'"
          size="sm"
          class="transition-all duration-200"
          :class="{ 'shadow-sm': viewMode === item.value }"
          @click="$emit('update:viewMode', item.value as 'client_account' | 'account' | 'aggregated')"
        />
      </UTooltip>
    </div>

    <div class="flex gap-2 items-center">
      <!-- Filtro de Cliente (apenas para gestores) -->

      <UButton
        icon="i-lucide-settings-2"
        color="neutral"
        variant="outline"
        size="md"
        aria-label="Configurações"
        @click="$emit('settings')"
      />

      <UButton
        icon="i-heroicons-arrow-path"
        color="neutral"
        variant="outline"
        size="md"
        :loading="loading"
        aria-label="Atualizar dados"
        @click="$emit('refresh')"
      />
    </div>
  </div>
</template>
