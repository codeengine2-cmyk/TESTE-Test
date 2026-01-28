<script setup lang="ts">
import ColumnFilterPopover from '~/components/common/ColumnFilterPopover.vue'
import type { FilterType, ColumnFilterValue } from '~/composables/useTableColumnFilters'

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  column: any // TanStack Table column
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columnConfig: any // Configuração da coluna (header, enableSorting, etc.)
  showFilters?: boolean
  isFilterable?: boolean
  filterType?: FilterType
  filterValue?: ColumnFilterValue
  filterOptions?: string[]
  columnData?: unknown[]
  preserveOrder?: boolean // Preservar ordem original dos dados no filtro
}

const props = withDefaults(defineProps<Props>(), {
  showFilters: false,
  isFilterable: false,
  filterType: 'text' as FilterType,
  filterValue: undefined,
  filterOptions: undefined,
  columnData: undefined,
  preserveOrder: false
})

const emit = defineEmits<{
  'update:filter-value': [value: ColumnFilterValue | undefined]
}>()

// Função para lidar com ordenação
const handleSort = () => {
  if (!props.columnConfig.enableSorting) return

  const currentSort = props.column.getIsSorted()
  if (!currentSort) {
    props.column.toggleSorting(false) // Ascendente
  } else if (currentSort === 'asc') {
    props.column.toggleSorting(true) // Descendente
  } else {
    props.column.clearSorting() // Limpar ordenação
  }
}

// Handler para atualização de filtro
const handleFilterUpdate = (value: ColumnFilterValue | undefined) => {
  emit('update:filter-value', value)
}
</script>

<template>
  <div class="flex items-center gap-1">
    <!-- Botão de Ordenação ou Texto Simples -->
    <UButton
      v-if="columnConfig.enableSorting"
      color="neutral"
      variant="ghost"
      :label="columnConfig.header"
      :icon="column.getIsSorted()
        ? column.getIsSorted() === 'asc'
          ? 'i-lucide-chevron-up'
          : 'i-lucide-chevron-down'
        : 'i-lucide-chevrons-up-down'"
      :ui="{
        leadingIcon: 'size-3.5',
        trailingIcon: 'size-3.5'
      }"
      :class="[
        '-mx-2.5',
        'hover:text-blue-600 dark:hover:text-blue-400',
        'text-xs',
        column.getIsSorted() ? 'text-blue-600 dark:text-blue-400' : '',
        columnConfig.meta?.class?.th?.includes('text-right')
          ? 'justify-end'
          : columnConfig.meta?.class?.th?.includes('text-center')
            ? 'justify-center'
            : 'justify-start'
      ]"
      @click="handleSort"
    />
    <span
      v-else
      :class="[
        'text-xs font-semibold',
        columnConfig.meta?.class?.th?.includes('text-right')
          ? 'text-right'
          : columnConfig.meta?.class?.th?.includes('text-center')
            ? 'text-center'
            : 'text-left'
      ]"
    >{{ columnConfig.header }}</span>

    <!-- Popover de Filtro -->
    <ColumnFilterPopover
      v-if="showFilters && isFilterable"
      :column-id="column.id"
      :filter-type="filterType"
      :filter-value="filterValue"
      :filter-options="filterOptions"
      :column-data="columnData"
      :preserve-order="preserveOrder"
      @update:filter-value="handleFilterUpdate"
    />
  </div>
</template>
