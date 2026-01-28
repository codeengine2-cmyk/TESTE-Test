<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  /** Página atual (1-indexed) */
  currentPage: number
  /** Total de itens */
  totalItems: number
  /** Itens por página */
  itemsPerPage: number
  /** Opções de itens por página */
  pageSizeOptions?: number[]
}

const props = withDefaults(defineProps<Props>(), {
  pageSizeOptions: () => [5, 10, 20, 50]
})

const emit = defineEmits<{
  'update:currentPage': [page: number]
  'update:itemsPerPage': [size: number]
}>()

// Total de páginas
const totalPages = computed(() => Math.ceil(props.totalItems / props.itemsPerPage))

// Índices de início e fim para exibição
const startItem = computed(() => {
  if (props.totalItems === 0) return 0
  return (props.currentPage - 1) * props.itemsPerPage + 1
})

const endItem = computed(() => {
  return Math.min(props.currentPage * props.itemsPerPage, props.totalItems)
})

// Opções formatadas para o select
const selectOptions = computed(() =>
  props.pageSizeOptions.map(size => ({ label: String(size), value: size }))
)

// Handlers
const handlePageChange = (page: number) => {
  emit('update:currentPage', page)
}

const handlePageSizeChange = (size: number) => {
  emit('update:itemsPerPage', size)
  // Voltar para a primeira página ao mudar o tamanho
  emit('update:currentPage', 1)
}
</script>

<template>
  <div
    v-if="totalItems > 0"
    class="flex items-center justify-between gap-2 px-2 sm:px-4 py-3 border-t border-b border-neutral-200 dark:border-neutral-800"
  >
    <!-- Seletor de linhas por página -->
    <div class="flex items-center gap-1 sm:gap-2 shrink-0">
      <span class="hidden sm:inline text-xs text-muted">
        Linhas:
      </span>
      <USelect
        :model-value="itemsPerPage"
        :items="selectOptions"
        value-key="value"
        label-key="label"
        size="xs"
        class="w-14 sm:w-16"
        @update:model-value="handlePageSizeChange"
      />
    </div>

    <!-- Paginação - Mobile (menos botões) -->
    <UPagination
      v-if="totalPages > 1"
      :page="currentPage"
      :total="totalItems"
      :items-per-page="itemsPerPage"
      :max="1"
      :show-edges="false"
      size="xs"
      class="sm:hidden shrink-0"
      @update:page="handlePageChange"
    />

    <!-- Paginação - Desktop (mais botões) -->
    <UPagination
      v-if="totalPages > 1"
      :page="currentPage"
      :total="totalItems"
      :items-per-page="itemsPerPage"
      :max="5"
      :show-edges="false"
      size="xs"
      class="hidden sm:flex shrink-0"
      @update:page="handlePageChange"
    />

    <!-- Info de registos -->
    <div class="text-xs text-muted whitespace-nowrap shrink-0">
      {{ startItem }}-{{ endItem }} de {{ totalItems }}
    </div>
  </div>
</template>
