<script setup lang="ts">
import { usePortfolioColumnFilters } from '~/composables/portfolio/usePortfolioColumnFilters'

const props = defineProps<{
  visibleColumns: string[]
}>()

const emit = defineEmits<{
  'update:visibleColumns': [columns: string[]]
  'close': []
}>()

// Criar uma ref reativa para as colunas visíveis
const visibleColumnsRef = ref<string[]>([...props.visibleColumns])

// Usar o composable para gerenciar a lógica dos filtros
const {
  filteredCategories,
  isColumnVisible,
  toggleColumn,
  selectAll,
  deselectAll,
  resetToDefault,
  visibleCount,
  totalCount,
  getSelectedColumns,
  searchQuery
} = usePortfolioColumnFilters(visibleColumnsRef)

// Aplicar filtros
const applyFilters = () => {
  emit('update:visibleColumns', getSelectedColumns())
}

// Foco programático para resolver problema de aria-hidden
const searchInput = ref()

onMounted(() => {
  // Pequeno delay para garantir que a animação do drawer iniciou/terminou
  setTimeout(() => {
    searchInput.value?.input?.focus()
  }, 100)
})
</script>

<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div class="p-6 border-b border-neutral-200 dark:border-neutral-800">
      <h3 class="text-lg font-semibold text-neutral-900 dark:text-white mb-4">
        Filtros de Colunas
      </h3>

      <!-- Busca -->
      <UInput
        id="column-search"
        ref="searchInput"
        v-model="searchQuery"
        name="column-search"
        icon="i-lucide-search"
        placeholder="Buscar colunas..."
        class="mb-4 w-full"
      />

      <!-- Contador e ações rápidas -->
      <div class="flex flex-col gap-2">
        <span class="text-sm text-neutral-600 dark:text-neutral-400">
          {{ visibleCount }} de {{ totalCount }} colunas selecionadas
        </span>
        <div class="flex gap-2">
          <UButton
            size="xs"
            variant="ghost"
            label="Selecionar Todas"
            aria-label="Selecionar todas as colunas"
            @click="selectAll"
          />
          <UButton
            size="xs"
            variant="ghost"
            label="Limpar"
            aria-label="Limpar seleção de colunas"
            @click="deselectAll"
          />
          <UButton
            size="xs"
            variant="ghost"
            label="Padrão"
            aria-label="Restaurar colunas padrão"
            @click="resetToDefault"
          />
        </div>
      </div>
    </div>

    <!-- Lista de colunas -->
    <div class="flex-1 overflow-y-auto p-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div
          v-for="category in filteredCategories"
          :key="category.name"
          class="space-y-2"
        >
          <h4 class="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            {{ category.name }}
          </h4>

          <div class="space-y-1">
            <label
              v-for="column in category.columns"
              :key="column.id"
              class="flex items-center gap-2 p-2 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              :class="{ 'opacity-50 cursor-not-allowed': column.required }"
            >
              <UCheckbox
                :model-value="isColumnVisible(column.id)"
                :disabled="column.required"
                @update:model-value="() => toggleColumn(column.id, column.required)"
              />
              <span class="text-sm text-neutral-700 dark:text-neutral-300">
                {{ column.label }}
                <span
                  v-if="column.required"
                  class="text-xs text-neutral-500"
                >(obrigatório)</span>
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer com ações -->
    <div class="p-6 border-t border-neutral-200 dark:border-neutral-800 flex justify-end gap-2">
      <UButton
        color="neutral"
        variant="outline"
        label="Cancelar"
        aria-label="Cancelar e fechar filtros"
        @click="emit('close')"
      />
      <UButton
        color="primary"
        label="Aplicar Filtros"
        aria-label="Aplicar filtros de colunas"
        @click="() => { applyFilters(); emit('close') }"
      />
    </div>
  </div>
</template>
