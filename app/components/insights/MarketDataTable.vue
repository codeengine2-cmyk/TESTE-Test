<script setup lang="ts">
import type { MarketDataDisplay } from '~/types/shared/MarketData'
import { getPaginationRowModel } from '@tanstack/vue-table'
import { useMarketData } from '~/composables/insights/useMarketData'
import { useMarketDataColumns } from '~/composables/insights/useMarketDataColumns'
import { isMarketDataColumnFilterable, getMarketDataColumnFilterMeta } from '~/composables/insights/useMarketDataColumnFilters'
import { useTablePagination } from '~/composables/useTablePagination'
import { useTableColumnFilters } from '~/composables/useTableColumnFilters'
import { useExportToExcel } from '~/composables/useExportToExcel'
import { useFlashEffects } from '~/composables/common/useFlashEffects'
import { useFormatters } from '~/composables/useFormatters'

import TablePaginationControls from '~/components/common/TablePaginationControls.vue'
import MarketDataHeader from '~/components/insights/MarketDataHeader.vue'
import TableColumnHeader from '~/components/common/TableColumnHeader.vue'
import RealtimeDataSync from '~/components/common/RealtimeDataSync.vue'

// Props para configurar o comportamento da tabela
const props = defineProps<{
  /** Tipo de dados a carregar: 'gainers', 'losers' ou 'most-traded' */
  dataType: 'gainers' | 'losers' | 'most-traded'
  /** Título para exportação */
  exportTitle: string
  /** Nome da sheet no Excel */
  sheetName: string
  /** Limite de registos a carregar */
  limit?: number
  /** Filtros de tipologia a aplicar */
  tipologias?: readonly string[]
  /** Data de início para dados históricos (apenas para most-traded) */
  startDate?: string
  /** Data de fim para dados históricos (apenas para most-traded) */
  endDate?: string
}>()

const {
  fetchTopGainers,
  fetchTopLosers,
  fetchMostTraded,
  topGainersDisplay,
  topLosersDisplay,
  mostTradedDisplay,
  loadingGainers,
  loadingLosers,
  loadingMostTraded
} = useMarketData()
const { exportToExcel } = useExportToExcel()
const { compareAndFlashCells, getCellFlashClasses } = useFlashEffects()
const { formatCurrency, formatNumber, formatPercent } = useFormatters()
const toast = useToast()

const marketData = ref<MarketDataDisplay[]>([])
const previousMarketData = ref<MarketDataDisplay[]>([])

// Colunas visíveis por padrão
const visibleColumns = ref<string[]>([
  'codigo_negociacao',
  'tipo_tipologia',
  'cotacao',
  'variacao',
  'numero_negocios',
  'quantidade',
  'montante'
])

// Estado e funções de filtragem de colunas
const {
  columnFilters,
  setFilter,
  getFilterValue
} = useTableColumnFilters<MarketDataDisplay>()

// Helper para verificar se uma linha passa num filtro específico
const checkFilterMatch = (row: MarketDataDisplay, filter: { id: string, value: unknown }): boolean => {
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
const filteredMarketData = computed(() => {
  if (columnFilters.value.length === 0) {
    return marketData.value
  }

  return marketData.value.filter((row) => {
    // Verificar cada filtro ativo
    for (const filter of columnFilters.value) {
      if (!checkFilterMatch(row, filter)) return false
    }
    return true
  })
})

// Carregar dados baseado no tipo
const loadMarketData = async (force = false) => {
  console.log(`📥 MarketDataTable (${props.dataType}): Carregando dados, force:`, force)

  // Guardar dados anteriores para comparação de flash effects
  previousMarketData.value = [...marketData.value]

  const limit = props.limit || 50

  if (props.dataType === 'gainers') {
    // Se há datas, usar dados históricos
    if (props.startDate && props.endDate) {
      loadingGainers.value = true
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const queryParams: any = {
          start_date: props.startDate,
          end_date: props.endDate
        }

        // Adicionar filtro de tipologias se fornecido
        if (props.tipologias && props.tipologias.length > 0) {
          queryParams.tipologias = props.tipologias.join(',')
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const data = await $fetch<any[]>('/api/historico-negociacoes', {
          query: queryParams
        })

        // Filtrar apenas ganhos (variação > 0) e ordenar por variação descendente
        const gainersData = (data || [])
          .filter(item => (item.variacao || 0) > 0)
          .sort((a, b) => (b.variacao || 0) - (a.variacao || 0))
          .slice(0, limit)
          .map(item => ({
            ...item,
            tipo_tipologia: item.tipo_tipologia || '',
            cotacao: formatCurrency(item.cotacao),
            cotacao_num: item.cotacao || 0,
            variacao: formatPercent(item.variacao),
            variacao_num: item.variacao || 0,
            montante: formatCurrency(item.montante),
            montante_num: item.montante || 0,
            quantidade: formatNumber(item.quantidade),
            quantidade_num: item.quantidade || 0,
            numero_negocios: formatNumber(item.numero_negocios),
            numero_negocios_num: item.numero_negocios || 0
          }))

        marketData.value = gainersData
      } catch (error) {
        console.error('Erro ao buscar dados históricos de gainers:', error)
        marketData.value = []
      } finally {
        loadingGainers.value = false
      }
    } else {
      // Usar dados atuais
      await fetchTopGainers(limit, force, props.tipologias)
      marketData.value = topGainersDisplay.value
    }
  } else if (props.dataType === 'losers') {
    // Se há datas, usar dados históricos
    if (props.startDate && props.endDate) {
      loadingLosers.value = true
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const queryParams: any = {
          start_date: props.startDate,
          end_date: props.endDate
        }

        // Adicionar filtro de tipologias se fornecido
        if (props.tipologias && props.tipologias.length > 0) {
          queryParams.tipologias = props.tipologias.join(',')
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const data = await $fetch<any[]>('/api/historico-negociacoes', {
          query: queryParams
        })

        // Filtrar apenas perdas (variação < 0) e ordenar por variação ascendente
        const losersData = (data || [])
          .filter(item => (item.variacao || 0) < 0)
          .sort((a, b) => (a.variacao || 0) - (b.variacao || 0))
          .slice(0, limit)
          .map(item => ({
            ...item,
            tipo_tipologia: item.tipo_tipologia || '',
            cotacao: formatCurrency(item.cotacao),
            cotacao_num: item.cotacao || 0,
            variacao: formatPercent(item.variacao),
            variacao_num: item.variacao || 0,
            montante: formatCurrency(item.montante),
            montante_num: item.montante || 0,
            quantidade: formatNumber(item.quantidade),
            quantidade_num: item.quantidade || 0,
            numero_negocios: formatNumber(item.numero_negocios),
            numero_negocios_num: item.numero_negocios || 0
          }))

        marketData.value = losersData
      } catch (error) {
        console.error('Erro ao buscar dados históricos de losers:', error)
        marketData.value = []
      } finally {
        loadingLosers.value = false
      }
    } else {
      // Usar dados atuais
      await fetchTopLosers(limit, force, props.tipologias)
      marketData.value = topLosersDisplay.value
    }
  } else if (props.dataType === 'most-traded') {
    // Para most-traded, usar datas se fornecidas
    await fetchMostTraded(limit, force, props.tipologias, props.startDate, props.endDate)
    marketData.value = mostTradedDisplay.value
  }

  // Aplicar flash effects se houver dados anteriores
  if (previousMarketData.value.length > 0 && marketData.value.length > 0) {
    console.log(`🔄 MarketDataTable (${props.dataType}): A comparar dados para flash effects...`)

    // Usar o campo 'id' da base de dados como chave única
    const createUniqueId = (item: MarketDataDisplay) => String(item.id)

    // Adicionar ID único temporário aos dados
    const oldDataWithId = previousMarketData.value.map(item => ({
      ...item,
      _uniqueId: createUniqueId(item)
    }))

    const newDataWithId = marketData.value.map(item => ({
      ...item,
      _uniqueId: createUniqueId(item)
    }))

    compareAndFlashCells(
      oldDataWithId,
      newDataWithId,
      '_uniqueId',
      [
        'cotacao_num',
        'variacao_num',
        'numero_negocios_num',
        'quantidade_num',
        'montante_num'
      ]
    )
  }
}

// Callback para atualizações realtime
const handleRealtimeUpdate = async () => {
  console.log(`📊 MarketDataTable (${props.dataType}): Atualização realtime detectada`)
  await loadMarketData(true)
}

// Carregar dados ao montar o componente
onMounted(async () => {
  await loadMarketData()
})

// Recarregar dados quando as tipologias mudarem
watch(() => props.tipologias, async () => {
  await loadMarketData(true)
}, { deep: true })

// Recarregar dados quando as datas mudarem
watch(() => [props.startDate, props.endDate], async () => {
  await loadMarketData(true)
}, { deep: true })

// Observar mudanças nos dados do composable e atualizar marketData
watch(() => mostTradedDisplay.value, (newData) => {
  if (props.dataType === 'most-traded') {
    marketData.value = newData
  }
}, { deep: true, immediate: true })

watch(() => topGainersDisplay.value, (newData) => {
  if (props.dataType === 'gainers') {
    marketData.value = newData
  }
}, { deep: true, immediate: true })

watch(() => topLosersDisplay.value, (newData) => {
  if (props.dataType === 'losers') {
    marketData.value = newData
  }
}, { deep: true, immediate: true })

// Função para exportar dados
const handleExport = async () => {
  if (filteredMarketData.value.length === 0) {
    toast.add({
      title: 'Sem dados para exportar',
      description: `Não há dados de ${props.exportTitle.toLowerCase()} para exportar`,
      color: 'warning'
    })
    return
  }

  const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const filename = `${props.exportTitle.toLowerCase().replace(/\s+/g, '_')}_${timestamp}.xlsx`

  await exportToExcel(
    filteredMarketData.value,
    columns.value,
    visibleColumns.value,
    { filename, sheetName: props.sheetName }
  )

  toast.add({
    title: 'Exportação concluída',
    description: `${filteredMarketData.value.length} registos exportados`,
    color: 'success'
  })
}

// Estado para controlar visibilidade dos filtros
const showColumnFilters = ref(false)

// Expor função e estado para componente pai
defineExpose({
  refresh: () => loadMarketData(true),
  visibleColumns
})

// Colunas da tabela
const { columns, columnPinning } = useMarketDataColumns(visibleColumns)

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
} = useTablePagination(table, filteredMarketData, undefined, 25, [10, 15, 25, 50, 100])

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
    return marketData.value.map(row => (row as unknown as Record<string, unknown>)[columnId])
  }

  // Se houver filtros, aplica todos EXCETO o da coluna atual
  const relevantRows = marketData.value.filter((row) => {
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

// Cor da variação baseada no tipo e valor
const getVariationColor = (dataType: 'gainers' | 'losers' | 'most-traded', variationValue: number) => {
  // Para most-traded, usar cores baseadas no valor da variação
  if (dataType === 'most-traded') {
    if (variationValue > 0) return 'text-green-600 dark:text-green-400'
    if (variationValue < 0) return 'text-red-600 dark:text-red-400'
    return 'text-yellow-600 dark:text-yellow-400' // 0%
  }

  // Para gainers e losers, usar cores fixas
  return dataType === 'gainers'
    ? 'text-green-600 dark:text-green-400'
    : 'text-red-600 dark:text-red-400'
}
</script>

<template>
  <div class="w-full">
    <!-- RealtimeDataSync apenas para dados atuais (sem datas customizadas) -->
    <RealtimeDataSync
      v-if="!props.startDate && !props.endDate"
      table-name="ti_dados_mercado"
      :on-data-change="handleRealtimeUpdate"
      :initial-load="false"
    />

    <!-- Container com header, tabela e paginação -->
    <div class="border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden">
      <!-- Header da Tabela -->
      <div class="p-4 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
        <MarketDataHeader
          :filtered-market-data="filteredMarketData"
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
        :data="filteredMarketData"
        :columns="columns as any"
        :column-pinning="columnPinning"
        :loading="props.dataType === 'gainers' ? loadingGainers : props.dataType === 'losers' ? loadingLosers : loadingMostTraded"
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
            :is-filterable="isMarketDataColumnFilterable(getColumnKey(col))"
            :filter-type="getMarketDataColumnFilterMeta(getColumnKey(col))?.filterType || 'text'"
            :filter-value="getFilterValue(getColumnKey(col))"
            :filter-options="getMarketDataColumnFilterMeta(getColumnKey(col))?.filterOptions || []"
            :column-data="getColumnData(getColumnKey(col))"
            @update:filter-value="handleFilterUpdate(getColumnKey(col), $event)"
          />
        </template>

        <!-- Slot customizado para a coluna Ativo (igual ao OrderBook) -->
        <template #codigo_negociacao-cell="{ row }">
          <div class="flex items-center gap-1 sm:gap-3 min-w-[80px] sm:min-w-[200px] max-w-[100px] sm:max-w-none">
            <UAvatar
              :src="row.original.imagem_ativo || undefined"
              :alt="row.original.codigo_negociacao || undefined"
              size="xs"
              class="flex-shrink-0 sm:!w-8 sm:!h-8"
            />
            <div class="flex flex-col min-w-0">
              <span class="font-medium text-[9px] sm:text-xs text-default truncate">{{ row.original.codigo_negociacao }}</span>
              <span class="hidden sm:block text-[9px] sm:text-[10px] text-muted truncate">{{ row.original.nome_completo }}</span>
            </div>
          </div>
        </template>

        <!-- Slot customizado para Variação (cor baseada no tipo e valor + flash effect) -->
        <template #variacao-cell="{ row }">
          <div
            :class="[
              'font-medium text-[9px] sm:text-xs',
              getVariationColor(dataType, row.original.variacao_num || 0),
              getCellFlashClasses(String(row.original.id), 'variacao_num')
            ]"
          >
            {{ row.original.variacao }}
          </div>
        </template>

        <!-- Slots com flash effects para colunas numéricas -->
        <template #cotacao-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'cotacao_num')">
            {{ row.original.cotacao }}
          </div>
        </template>

        <template #numero_negocios-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'numero_negocios_num')">
            {{ row.original.numero_negocios }}
          </div>
        </template>

        <template #quantidade-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'quantidade_num')">
            {{ row.original.quantidade }}
          </div>
        </template>

        <template #montante-cell="{ row }">
          <div :class="getCellFlashClasses(String(row.original.id), 'montante_num')">
            {{ row.original.montante }}
          </div>
        </template>

        <template #empty>
          <div class="flex flex-col items-center justify-center py-12">
            <div
              v-if="props.dataType === 'gainers' ? loadingGainers : props.dataType === 'losers' ? loadingLosers : loadingMostTraded"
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
              <span class="text-sm text-muted">Nenhum registo encontrado</span>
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
