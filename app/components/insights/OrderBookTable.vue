<script setup lang="ts">
import type { OrderBookDisplay } from '~/types/shared/OrderBook'
import { getPaginationRowModel } from '@tanstack/vue-table'
import { useOrderBookColumns } from '~/composables/insights/useOrderBookColumns'
import { useTablePagination } from '~/composables/useTablePagination'
import { useTableColumnFilters } from '~/composables/useTableColumnFilters'
import { getOrderBookColumnFilterMeta, isOrderBookColumnFilterable } from '~/composables/insights/useOrderBookColumnFilters'
import { useExportToExcel } from '~/composables/useExportToExcel'
import { useCategoryFilters } from '~/composables/insights/useCategoryFilters'
import { useFlashEffects } from '~/composables/common/useFlashEffects'
import { useFormatters } from '~/composables/useFormatters'

import TablePaginationControls from '~/components/common/TablePaginationControls.vue'
import OrderBookHeader from '~/components/insights/OrderBookHeader.vue'
import TableColumnHeader from '~/components/common/TableColumnHeader.vue'
import RealtimeDataSync from '~/components/common/RealtimeDataSync.vue'

const { getOrderBook, loading } = useOrderBook()
const { exportToExcel } = useExportToExcel()
const { filterByCategory, activeCategory } = useCategoryFilters()
const { compareAndFlashCells, getCellFlashClasses } = useFlashEffects()
const { formatCurrency, formatNumber, formatPercent } = useFormatters()
const toast = useToast()

const orderBookData = ref<OrderBookDisplay[]>([])
const previousOrderBookData = ref<OrderBookDisplay[]>([])

// Mapa para rastrear timestamps de mudanças por código de negociação
const changeTimestamps = ref<Map<string, number>>(new Map())

// Colunas padrão por categoria
const getDefaultColumnsForCategory = (category: string): string[] => {
  switch (category) {
    case 'obrigacoes':
      return [
        'Código_de_Negociação', // 1. Ativo
        'VNUA_/_Dividendos', // 2. VNUA
        'Quantidade_Compra', // 3. Qtd Compra
        'Preço_Compra', // 4. Preço Compra
        'Yield_Compra', // 5. Yield Compra
        'Quantidade_Venda', // 6. Qtd Venda
        'Preço_Venda', // 7. Preço Venda
        'Yield_Venda', // 8. Yield Venda
        'spread_percentual', // 9. Spread (%)
        'Data_de_Vencimento' // 10. Vencimento
      ]
    case 'acoes':
    case 'fundos':
    default:
      // Para ações e fundos, configuração específica de 9 colunas
      return [
        'Código_de_Negociação', // 1. Ativo
        'VNUA_/_Dividendos', // 2. Divid.
        'Última_Cotação', // 3. Ult. Cotação
        'Quantidade_Compra', // 4. Qtd Compra
        'Preço_Compra', // 5. Preço Compra
        'Quantidade_Venda', // 6. Qtd Venda
        'Preço_Venda', // 7. Preço Venda
        'spread', // 8. Spread
        'spread_percentual' // 9. Spread (%)
      ]
  }
}

// Colunas visíveis por padrão (serão atualizadas baseado na categoria)
const visibleColumns = ref<string[]>(getDefaultColumnsForCategory(activeCategory.value))

// Estado e funções de filtragem de colunas
const {
  columnFilters,
  setFilter,
  getFilterValue
} = useTableColumnFilters<OrderBookDisplay>()

// Helper para verificar se uma linha passa num filtro específico
const checkFilterMatch = (row: OrderBookDisplay, filter: { id: string, value: unknown }): boolean => {
  const columnId = filter.id
  const filterValue = filter.value as Record<string, unknown>
  const cellValue = (row as unknown as Record<string, unknown>)[columnId]

  // Filtro de seleção múltipla
  if (filterValue && 'selected' in filterValue && Array.isArray(filterValue.selected)) {
    if (filterValue.selected.length === 0) return true

    if (cellValue === null || cellValue === undefined) return false

    const cellString = String(cellValue)
    const matches = filterValue.selected.some(
      (option: string) => option === cellString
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

// Dados com filtros de coluna aplicados E ordenação por mudanças
const filteredOrderBook = computed(() => {
  // Primeiro aplicar filtros de coluna
  let filtered = orderBookData.value

  if (columnFilters.value.length > 0) {
    filtered = orderBookData.value.filter((row) => {
      // Verificar cada filtro ativo
      for (const filter of columnFilters.value) {
        if (!checkFilterMatch(row, filter)) return false
      }
      return true
    })
  }

  // Depois aplicar ordenação por mudanças + ranking
  return filtered.sort((a, b) => {
    const codigoA = a['Código_de_Negociação']
    const codigoB = b['Código_de_Negociação']

    const timestampA = changeTimestamps.value.get(codigoA) || 0
    const timestampB = changeTimestamps.value.get(codigoB) || 0

    // Se ambos têm timestamps (ambos mudaram)
    if (timestampA > 0 && timestampB > 0) {
      // Ordenar por timestamp (mais recente primeiro)
      if (timestampA !== timestampB) {
        return timestampB - timestampA // Decrescente (mais recente no topo)
      }
      // Se timestamps iguais, ordenar por código de negociação e depois ranking
      // Isso garante que ordens do mesmo código fiquem juntas
      if (codigoA !== codigoB) {
        return codigoA.localeCompare(codigoB)
      }
      return a.ranking - b.ranking
    }

    // Se apenas A mudou, A vem primeiro
    if (timestampA > 0) return -1

    // Se apenas B mudou, B vem primeiro
    if (timestampB > 0) return 1

    // Se nenhum mudou, ordenar por código de negociação (alfabético) e depois ranking
    if (codigoA !== codigoB) {
      return codigoA.localeCompare(codigoB)
    }
    return a.ranking - b.ranking
  })
})

// Função para carregar/recarregar dados do livro de ordens
const loadOrderBook = async (force = false) => {
  // Guardar dados anteriores para comparação de flash effects
  previousOrderBookData.value = [...orderBookData.value]

  const rawData = await getOrderBook(force)
  // Aplicar filtros de categoria aos dados carregados
  const newData = filterByCategory(rawData)

  // Aplicar flash effects célula-a-célula se houver dados anteriores
  if (previousOrderBookData.value.length > 0 && newData.length > 0) {
    // Usar o campo 'id' da base de dados como chave única
    // Este é o ID único da tabela ti_livro_ordens
    const createUniqueId = (item: OrderBookDisplay) => String(item.id)

    // Adicionar ID único temporário aos dados
    const oldDataWithId = previousOrderBookData.value.map(item => ({
      ...item,
      _uniqueId: createUniqueId(item)
    }))

    const newDataWithId = newData.map(item => ({
      ...item,
      _uniqueId: createUniqueId(item)
    }))

    // Detectar quais códigos de negociação tiveram mudanças
    const changedCodes = new Set<string>()

    // Criar mapa de dados antigos por ID para comparação rápida
    const oldDataMap = new Map(oldDataWithId.map(item => [item._uniqueId, item]))

    // Comparar cada item novo com o antigo
    newDataWithId.forEach((newItem) => {
      const oldItem = oldDataMap.get(newItem._uniqueId)
      if (oldItem) {
        // Verificar se algum campo numérico mudou
        const fieldsToCheck = [
          'Preço_Compra',
          'Preço_Venda',
          'Quantidade_Compra',
          'Quantidade_Venda',
          'Yield_Compra',
          'Yield_Venda',
          'spread',
          'spread_percentual',
          'Última_Cotação'
        ]

        const hasChanged = fieldsToCheck.some((field) => {
          const oldVal = oldItem[field as keyof typeof oldItem]
          const newVal = newItem[field as keyof typeof newItem]
          return oldVal !== newVal
        })

        if (hasChanged) {
          changedCodes.add(newItem['Código_de_Negociação'])
        }
      }
    })

    // Atualizar timestamps para códigos que mudaram
    const now = Date.now()
    changedCodes.forEach((code) => {
      changeTimestamps.value.set(code, now)
      console.log(`🔄 Código ${code} mudou - timestamp: ${now}`)
    })

    compareAndFlashCells(
      oldDataWithId,
      newDataWithId,
      '_uniqueId', // Usar ID da base de dados como chave única
      [
        'Preço_Compra',
        'Preço_Venda',
        'Quantidade_Compra',
        'Quantidade_Venda',
        'Yield_Compra',
        'Yield_Venda',
        'spread',
        'spread_percentual',
        'Última_Cotação'
        // Nota: 'VNUA_/_Dividendos' não incluído devido a limitação de sintaxe Vue com caractere '/'
      ]
    )
  }

  orderBookData.value = newData

  // Emitir evento com os novos dados para o componente pai
  emit('data-updated', newData)
}

// Função callback para o componente Realtime
const handleRealtimeUpdate = async () => {
  await loadOrderBook(true) // Forçar reload da API
}

// Carregar dados ao montar o componente (será feito pelo RealtimeDataSync)
// onMounted foi removido - agora é gerido pelo RealtimeDataSync

// Recarregar dados quando a categoria mudar
watch(activeCategory, async () => {
  await loadOrderBook(true) // Forçar reload quando categoria mudar

  // Atualizar colunas padrão baseado na nova categoria
  visibleColumns.value = getDefaultColumnsForCategory(activeCategory.value)
}, { deep: true })

// Função para exportar dados
const handleExport = async () => {
  if (filteredOrderBook.value.length === 0) {
    toast.add({
      title: 'Sem dados para exportar',
      description: 'Não há dados do livro de ordens para exportar',
      color: 'warning'
    })
    return
  }

  const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const filename = `livro_ordens_${timestamp}.xlsx`

  await exportToExcel(
    filteredOrderBook.value,
    columns.value,
    visibleColumns.value,
    { filename, sheetName: 'Livro de Ordens' }
  )

  toast.add({
    title: 'Exportação concluída',
    description: `${filteredOrderBook.value.length} registos exportados`,
    color: 'success'
  })
}

// Emits
const emit = defineEmits<{
  'open-filters': []
  'data-updated': [data: OrderBookDisplay[]]
}>()

// Estado para controlar visibilidade dos filtros
const showColumnFilters = ref(false)

// Expor função e estado para componente pai
defineExpose({
  refresh: () => loadOrderBook(true),
  visibleColumns
})

// Colunas da tabela
const { columns, columnPinning } = useOrderBookColumns(visibleColumns)

// Estado de ordenação inicial (sem ordenação)
const sorting = ref([])

// Referência para a tabela
const table = useTemplateRef('table')

// Paginação usando composable
const {
  pagination,
  totalItems,
  startItem,
  endItem,
  pageSizeSelectOptions
} = useTablePagination(table, filteredOrderBook, undefined, 25, [10, 15, 25, 50, 100])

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
    return orderBookData.value.map(row => (row as unknown as Record<string, unknown>)[columnId])
  }

  // Se houver filtros, aplica todos EXCETO o da coluna atual
  const relevantRows = orderBookData.value.filter((row) => {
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
    <!-- Componente Realtime para ouvir mudanças na tabela ti_livro_ordens -->
    <RealtimeDataSync
      table-name="ti_livro_ordens"
      :on-data-change="handleRealtimeUpdate"
      :initial-load="true"
    />

    <!-- Container com header, tabela e paginação -->
    <div class="border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden">
      <!-- Header da Tabela -->
      <div class="p-4 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
        <OrderBookHeader
          :filtered-order-book="filteredOrderBook"
          :show-column-filters="showColumnFilters"
          @export="handleExport"
          @open-filters="emit('open-filters')"
          @toggle-filters="showColumnFilters = !showColumnFilters"
        />
      </div>

      <!-- Tabela com scroll -->
      <UTable
        ref="table"
        v-model:sorting="sorting"
        v-model:pagination="pagination"
        :data="filteredOrderBook"
        :columns="columns"
        :column-pinning="columnPinning"
        :loading="loading"
        :pagination-options="{
          getPaginationRowModel: getPaginationRowModel()
        }"
        :ui="{
          root: 'max-h-[calc(100vh-350px)] overflow-y-auto min-w-full text-[10px] sm:text-xs',
          thead: 'sticky top-0 z-10 bg-neutral-100 dark:bg-neutral-800',
          th: 'py-1.5 sm:py-2 px-2 sm:px-3 text-[9px] sm:text-[10px] bg-neutral-100 dark:bg-neutral-800 border-0 [&.sticky]:sticky [&.sticky]:!bg-neutral-100 [&.sticky]:dark:!bg-neutral-800 [&.sticky]:z-1 [&.sticky]:backdrop-blur',
          tbody: '[&>tr]:hover:bg-neutral-100 [&>tr]:dark:hover:bg-neutral-800 [&>tr]:transition-colors [&>tr]:duration-200 [&>tr]:cursor-pointer',
          td: 'empty:p-0 py-1.5 sm:py-2 px-2 sm:px-3 text-[13px] sm:text-md bg-white dark:bg-neutral-900 border-0 [&.sticky]:sticky [&.sticky]:z-1 [&.sticky]:backdrop-blur group-hover:bg-neutral-100 dark:group-hover:bg-neutral-800 [&.sticky]:group-hover:!bg-neutral-100 [&.sticky]:dark:group-hover:!bg-neutral-800',
          tr: 'h-auto border-0 group'
        }"
        :row-attrs="() => ({
          class: ''
        })"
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
            :is-filterable="isOrderBookColumnFilterable(getColumnKey(col))"
            :filter-type="getOrderBookColumnFilterMeta(getColumnKey(col))?.filterType || 'text'"
            :filter-value="getFilterValue(getColumnKey(col))"
            :filter-options="getOrderBookColumnFilterMeta(getColumnKey(col))?.filterOptions"
            :column-data="getColumnData(getColumnKey(col))"
            @update:filter-value="handleFilterUpdate(getColumnKey(col), $event)"
          />
        </template>

        <!-- Slot customizado para a coluna Ativo (igual ao Portfolio) -->
        <template #Código_de_Negociação-cell="{ row }">
          <div class="flex items-center gap-1 sm:gap-3 min-w-[80px] sm:min-w-[200px] max-w-[100px] sm:max-w-none">
            <UAvatar
              :src="row.original.imagem_ativo || undefined"
              :alt="row.original['Código_de_Negociação'] || undefined"
              size="xs"
              class="flex-shrink-0 sm:!w-8 sm:!h-8"
            />
            <div class="flex flex-col min-w-0">
              <span class="font-medium text-[9px] sm:text-xs text-default truncate">{{ row.original['Código_de_Negociação'] }}</span>
              <span class="hidden sm:block text-[9px] sm:text-[10px] text-muted truncate">{{ row.original.nome_ativo }}</span>
            </div>
          </div>
        </template>

        <!-- Slots com flash effects para colunas numéricas -->
        <template #Preço_Compra-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'Preço_Compra')">
            {{ row.original['Preço_Compra'] !== null ? formatCurrency(row.original['Preço_Compra']) : '0' }}
          </div>
        </template>

        <template #Preço_Venda-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'Preço_Venda')">
            {{ row.original['Preço_Venda'] !== null ? formatCurrency(row.original['Preço_Venda']) : '0' }}
          </div>
        </template>

        <template #Quantidade_Compra-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'Quantidade_Compra')">
            {{ row.original['Quantidade_Compra'] !== null ? formatNumber(row.original['Quantidade_Compra']) : '0' }}
          </div>
        </template>

        <template #Quantidade_Venda-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'Quantidade_Venda')">
            {{ row.original['Quantidade_Venda'] !== null ? formatNumber(row.original['Quantidade_Venda']) : '0' }}
          </div>
        </template>

        <template #Yield_Compra-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'Yield_Compra')">
            {{ row.original['Yield_Compra'] !== null ? formatPercent(row.original['Yield_Compra']) : '0%' }}
          </div>
        </template>

        <template #Yield_Venda-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'Yield_Venda')">
            {{ row.original['Yield_Venda'] !== null ? formatPercent(row.original['Yield_Venda']) : '0%' }}
          </div>
        </template>

        <template #spread-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'spread')">
            {{ row.original.spread ? formatCurrency(row.original.spread) : '0' }}
          </div>
        </template>

        <template #spread_percentual-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'spread_percentual')">
            {{ row.original.spread_percentual ? formatPercent(row.original.spread_percentual) : '0%' }}
          </div>
        </template>

        <template #Última_Cotação-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'Última_Cotação')">
            {{ row.original['Última_Cotação'] ? formatCurrency(row.original['Última_Cotação']) : '0' }}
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
              <span class="text-sm text-muted">Nenhum registo encontrado no livro de ordens</span>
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
</template>
