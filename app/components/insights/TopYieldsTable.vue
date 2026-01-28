<script setup lang="ts">
import type { TopYieldItem } from '~/composables/insights/useTopYields'
import { getPaginationRowModel } from '@tanstack/vue-table'
import { useTopYieldsColumns } from '~/composables/insights/useTopYieldsColumns'
import { useTablePagination } from '~/composables/useTablePagination'
import { useTableColumnFilters } from '~/composables/useTableColumnFilters'
import { getTopYieldsColumnFilterMeta, isTopYieldsColumnFilterable } from '~/composables/insights/useTopYieldsColumnFilters'
import { useExportToExcel } from '~/composables/useExportToExcel'
import { useFlashEffects } from '~/composables/common/useFlashEffects'
import { useFormatters } from '~/composables/useFormatters'

import TablePaginationControls from '~/components/common/TablePaginationControls.vue'
import TopYieldsHeader from '~/components/insights/TopYieldsHeader.vue'
import TableColumnHeader from '~/components/common/TableColumnHeader.vue'

interface Props {
  data: TopYieldItem[]
  type: 'highest' | 'lowest'
  loading?: boolean
}

const props = defineProps<Props>()

const { exportToExcel } = useExportToExcel()
const { compareAndFlashCells, getCellFlashClasses } = useFlashEffects()
const { formatPercent, formatCurrency, formatNumber } = useFormatters()
const toast = useToast()

// Dados anteriores para comparação de flash effects
const previousData = ref<TopYieldItem[]>([])

// Observar mudanças nos dados para aplicar flash effects
watch(() => props.data, (newData) => {
  // Verificar se temos dados anteriores E se os dados mudaram
  if (previousData.value.length > 0 && newData.length > 0) {
    console.log(`🔄 TopYields ${props.type}: A comparar dados para flash effects...`)
    console.log(`📊 Dados anteriores: ${previousData.value.length}, Novos dados: ${newData.length}`)

    // Criar ID único baseado no campo 'id' da base de dados
    const createUniqueId = (item: TopYieldItem) => String(item.id)

    // Adicionar ID único temporário aos dados
    const oldDataWithId = previousData.value.map(item => ({
      ...item,
      _uniqueId: createUniqueId(item)
    }))

    const newDataWithId = newData.map(item => ({
      ...item,
      _uniqueId: createUniqueId(item)
    }))

    // Log dos primeiros 3 IDs para debug
    console.log('🔑 Exemplos de IDs antigos:', oldDataWithId.slice(0, 3).map(i => i._uniqueId))
    console.log('🔑 Exemplos de IDs novos:', newDataWithId.slice(0, 3).map(i => i._uniqueId))

    compareAndFlashCells(
      oldDataWithId,
      newDataWithId,
      '_uniqueId',
      [
        'cotacao',
        'quantidade',
        'yield',
        'dirty_price',
        'dias_corridos'
      ]
    )
  } else {
    console.log(`⏭️ TopYields ${props.type}: Primeira carga, sem comparação`)
  }

  // Guardar dados atuais para próxima comparação (fazer deep copy)
  previousData.value = JSON.parse(JSON.stringify(newData))
}, { deep: true, immediate: false })

// Colunas visíveis por padrão
const visibleColumns = ref<string[]>([
  'codigo',
  'tipologia',
  'vnua',
  'cotacao',
  'dias_corridos',
  'quantidade',
  'yield',
  'dirty_price',
  'data_emissao',
  'data_vencimento'
])

// Estado para controlar visibilidade dos filtros
const showColumnFilters = ref(false)

// Estado e funções de filtragem de colunas
const {
  columnFilters,
  setFilter,
  getFilterValue
} = useTableColumnFilters<TopYieldItem>()

// Helper para verificar se uma linha passa num filtro específico
const checkFilterMatch = (row: TopYieldItem, filter: { id: string, value: unknown }): boolean => {
  const columnId = filter.id
  const filterValue = filter.value as Record<string, unknown>
  const cellValue = (row as unknown as Record<string, unknown>)[columnId]

  // Filtro de seleção múltipla
  if (filterValue && 'selected' in filterValue && Array.isArray(filterValue.selected)) {
    if (filterValue.selected.length === 0) return true

    if (cellValue === null || cellValue === undefined) return false

    const cellString = String(cellValue).toLowerCase()
    const matches = filterValue.selected.some(
      (option: string) => option.toLowerCase() === cellString
    )
    if (!matches) return false
  }

  // Filtro de intervalo de datas
  if (filterValue && ('from' in filterValue || 'to' in filterValue)) {
    const dateFilter = filterValue as { from?: string | null, to?: string | null }
    if (!dateFilter.from && !dateFilter.to) return true

    if (cellValue === null || cellValue === undefined) return false

    const cellDate = new Date(cellValue as string)
    if (isNaN(cellDate.getTime())) return false

    if (dateFilter.from) {
      const fromDate = new Date(dateFilter.from)
      if (cellDate < fromDate) return false
    }

    if (dateFilter.to) {
      const toDate = new Date(dateFilter.to)
      toDate.setDate(toDate.getDate() + 1)
      if (cellDate >= toDate) return false
    }
  }

  // Filtro de intervalo numérico
  if (filterValue && ('min' in filterValue || 'max' in filterValue)) {
    const numFilter = filterValue as { min?: number | null, max?: number | null }
    if (numFilter.min === null && numFilter.max === null) return true

    if (cellValue === null || cellValue === undefined) return false

    const numValue = Number(cellValue)
    if (isNaN(numValue)) return false

    if (numFilter.min !== null && numFilter.min !== undefined && numValue < numFilter.min) return false
    if (numFilter.max !== null && numFilter.max !== undefined && numValue > numFilter.max) return false
  }

  return true
}

// Dados com filtros de coluna aplicados
const filteredData = computed(() => {
  if (columnFilters.value.length === 0) {
    return props.data
  }

  return props.data.filter((row) => {
    // Verificar cada filtro ativo
    for (const filter of columnFilters.value) {
      if (!checkFilterMatch(row, filter)) return false
    }
    return true
  })
})

// Colunas da tabela
const { columns, columnPinning } = useTopYieldsColumns(visibleColumns)

// Debug: verificar se as colunas estão a ser carregadas
console.log('TopYields columns:', columns.value)

// Estado de ordenação inicial (ordenar por yield)
const sorting = ref([{
  id: 'yield',
  desc: props.type === 'highest' // Decrescente para highest, crescente para lowest
}])

// Referência para a tabela
const table = useTemplateRef('table')

// Paginação usando composable (Top 10)
const {
  pagination,
  totalItems,
  startItem,
  endItem,
  pageSizeSelectOptions
} = useTablePagination(table, filteredData, undefined, 10, [10, 15, 25])

// Função para exportar dados
const handleExport = async () => {
  console.log('handleExport chamado')
  console.log('filteredData:', filteredData.value)
  console.log('columns:', columns.value)
  console.log('visibleColumns:', visibleColumns.value)

  if (filteredData.value.length === 0) {
    const exportTitle = props.type === 'highest' ? 'Top Yield Venda' : 'Top Yield Compra'
    toast.add({
      title: 'Sem dados para exportar',
      description: `Não há dados de ${exportTitle.toLowerCase()} para exportar`,
      color: 'warning'
    })
    return
  }

  // Verificar se as colunas estão disponíveis
  if (!columns.value || columns.value.length === 0) {
    console.error('Colunas não disponíveis:', columns.value)
    toast.add({
      title: 'Erro na exportação',
      description: 'Colunas não disponíveis para exportação',
      color: 'error'
    })
    return
  }

  const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const exportTitle = props.type === 'highest' ? 'top_yield_venda' : 'top_yield_compra'
  const filename = `${exportTitle}_${timestamp}.xlsx`
  const sheetName = props.type === 'highest' ? 'Top Yield Venda' : 'Top Yield Compra'

  try {
    await exportToExcel(
      filteredData.value,
      columns.value,
      visibleColumns.value,
      { filename, sheetName }
    )

    toast.add({
      title: 'Exportação concluída',
      description: `${filteredData.value.length} registos exportados`,
      color: 'success'
    })
  } catch (error) {
    console.error('Erro na exportação:', error)
    toast.add({
      title: 'Erro na exportação',
      description: 'Ocorreu um erro ao exportar os dados',
      color: 'error'
    })
  }
}

// Expor função e estado para componente pai
defineExpose({
  visibleColumns
})

// Helper para nome do slot do header
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getHeaderSlotName = (col: any) => {
  const key = col.accessorKey || col.id
  return `${key}-header`
}

// Helper para obter chave da coluna
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getColumnKey = (col: any): string => {
  return col.accessorKey || col.id || ''
}

// Extrair valores únicos de uma coluna para mostrar no filtro
const getColumnData = (columnId: string): unknown[] => {
  // Se não houver filtros, usa a lista base
  if (columnFilters.value.length === 0) {
    return props.data.map(row => (row as unknown as Record<string, unknown>)[columnId])
  }

  // Se houver filtros, aplica todos EXCETO o da coluna atual
  const relevantRows = props.data.filter((row) => {
    for (const filter of columnFilters.value) {
      // Pula o filtro da própria coluna para permitir ver todas opções disponíveis
      if (filter.id === columnId) continue

      if (!checkFilterMatch(row, filter)) return false
    }
    return true
  })

  return relevantRows.map(row => (row as unknown as Record<string, unknown>)[columnId])
}

// Handler para atualização de filtro
const handleFilterUpdate = (columnId: string, value: unknown) => {
  setFilter(columnId, value as Parameters<typeof setFilter>[1])
}
</script>

<template>
  <div class="w-full">
    <!-- Container com borda e título simulando fieldset/legend -->
    <div class="relative border border-neutral-200 dark:border-neutral-800 rounded-md">
      <!-- Título simulando legend -->
      <div class="absolute -top-[1rem] left-4 bg-white dark:bg-neutral-900">
        <span class="text-[10px] sm:text-xs font-semibold text-default">
          Top 10 - {{ type === 'highest' ? 'Boas oportunidades de compra' : 'Boas oportunidades de venda' }} - {{ type === 'highest' ? 'Livro de ordens de venda' : 'Livro de ordens de compra' }}
        </span>
      </div>

      <!-- Container interno com overflow controlado -->
      <div class="overflow-hidden">
        <!-- Header da Tabela -->
        <div class="p-4 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
          <TopYieldsHeader
            :data="filteredData"
            :type="type"
            :show-column-filters="showColumnFilters"
            @export="handleExport"
            @toggle-filters="showColumnFilters = !showColumnFilters"
          />
        </div>

        <!-- Tabela com scroll -->
        <UTable
          ref="table"
          v-model:sorting="sorting"
          v-model:pagination="pagination"
          :data="filteredData"
          :columns="columns as any"
          :column-pinning="columnPinning"
          :loading="loading"
          :pagination-options="{
            getPaginationRowModel: getPaginationRowModel()
          }"
          :ui="{
            root: 'overflow-x-auto',
            base: 'min-w-full',
            thead: 'sticky top-0 z-10 bg-neutral-100 dark:bg-neutral-800',
            th: 'py-1.5 sm:py-2 px-2 sm:px-3 text-[9px] sm:text-[10px] bg-neutral-100 dark:bg-neutral-800 border-0 [&.sticky]:sticky [&.sticky]:!bg-neutral-100 [&.sticky]:dark:!bg-neutral-800 [&.sticky]:z-1 [&.sticky]:backdrop-blur',
            tbody: '[&>tr]:hover:bg-neutral-100 [&>tr]:dark:hover:bg-neutral-800 [&>tr]:transition-colors [&>tr]:duration-200 [&>tr]:cursor-pointer',
            td: 'empty:p-0 py-1.5 sm:py-2 px-2 sm:px-3 text-[13px] sm:text-md bg-white dark:bg-neutral-900 border-0 [&.sticky]:sticky [&.sticky]:z-1 [&.sticky]:backdrop-blur group-hover:bg-neutral-100 dark:group-hover:bg-neutral-800 [&.sticky]:group-hover:!bg-neutral-100 [&.sticky]:dark:group-hover:!bg-neutral-800',
            tr: 'h-auto border-0 group'
          }"
          sticky
          class="flex-1"
        >
          <!-- Headers Customizados para Ordenação e Filtragem -->
          <template
            v-for="(col, index) in columns"
            :key="index"
            #[getHeaderSlotName(col)]="{ column }"
          >
            <TableColumnHeader
              :column="column"
              :column-config="col"
              :show-filters="showColumnFilters"
              :is-filterable="isTopYieldsColumnFilterable(getColumnKey(col))"
              :filter-type="getTopYieldsColumnFilterMeta(getColumnKey(col))?.filterType || 'text'"
              :filter-value="getFilterValue(getColumnKey(col))"
              :filter-options="getTopYieldsColumnFilterMeta(getColumnKey(col))?.filterOptions"
              :column-data="getColumnData(getColumnKey(col))"
              @update:filter-value="handleFilterUpdate(getColumnKey(col), $event)"
            />
          </template>

          <!-- Slot customizado para a coluna Ativo -->
          <template #codigo-cell="{ row }">
            <div class="flex items-center gap-1 sm:gap-3 min-w-[80px] sm:min-w-[200px] max-w-[100px] sm:max-w-none">
              <UAvatar
                :src="row.original.imagem_ativo || undefined"
                :alt="row.original.codigo || undefined"
                size="xs"
                class="flex-shrink-0 sm:!w-8 sm:!h-8"
              />
              <div class="flex flex-col min-w-0">
                <span class="font-medium text-[9px] sm:text-xs text-default truncate">{{ row.original.codigo }}</span>
                <span class="hidden sm:block text-[9px] sm:text-[10px] text-muted truncate">{{ row.original.nome }}</span>
              </div>
            </div>
          </template>

          <!-- Slots com flash effects para colunas numéricas -->
          <template #cotacao-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.id), 'cotacao')">
              {{ row.original.cotacao !== null ? formatCurrency(row.original.cotacao) : '0' }}
            </div>
          </template>

          <template #quantidade-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.id), 'quantidade')">
              {{ row.original.quantidade !== null ? formatNumber(row.original.quantidade) : '0' }}
            </div>
          </template>

          <template #dirty_price-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.id), 'dirty_price')">
              {{ row.original.dirty_price !== null ? formatCurrency(row.original.dirty_price) : '0' }}
            </div>
          </template>

          <template #dias_corridos-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.id), 'dias_corridos')">
              {{ row.original.dias_corridos !== null ? formatNumber(row.original.dias_corridos) : '0' }}
            </div>
          </template>

          <!-- Slot customizado para Yield (cor baseada no tipo + flash effect) -->
          <template #yield-cell="{ row }">
            <div
              :class="[
                'font-medium text-[9px] sm:text-xs',
                type === 'highest' ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400',
                getCellFlashClasses(String(row.original.id), 'yield')
              ]"
            >
              {{ row.original.yield !== null ? formatPercent(row.original.yield) : '0%' }}
            </div>
          </template>

          <template #empty>
            <div class="flex flex-col items-center justify-center py-12">
              <div
                v-if="loading"
                class="flex flex-col items-center"
              >
                <UIcon
                  name="i-lucide-loader-circle"
                  class="w-8 h-8 text-neutral-400 mb-3 animate-spin"
                />
                <span
                  class="text-sm text-muted"
                >
                  A carregar dados...
                </span>
              </div>
              <div
                v-else
                class="flex flex-col items-center"
              >
                <UIcon
                  name="i-lucide-inbox"
                  class="w-8 h-8 text-neutral-400 mb-3"
                />
                <span class="text-sm text-muted">Nenhum título encontrado</span>
              </div>
            </div>
          </template>
        </UTable>

        <!-- Controles de Paginação -->
        <TablePaginationControls
          :table="table"
          :total-items="totalItems"
          :select-options="pageSizeSelectOptions"
          :start-item="startItem"
          :end-item="endItem"
        />
      </div>
    </div>
  </div>
</template>
