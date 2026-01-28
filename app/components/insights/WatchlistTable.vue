<script setup lang="ts">
import type { WatchlistData } from '~/types/shared/WatchlistData'
import { getPaginationRowModel } from '@tanstack/vue-table'
import { useWatchlistColumns } from '~/composables/insights/useWatchlistColumns'
import { useTablePagination } from '~/composables/useTablePagination'
import { useTableColumnFilters } from '~/composables/useTableColumnFilters'
import { getWatchlistColumnFilterMeta, isWatchlistColumnFilterable } from '~/composables/insights/useWatchlistColumnFilters'
import { useExportToExcel } from '~/composables/useExportToExcel'
import { useFlashEffects } from '~/composables/common/useFlashEffects'
import { useFormatters } from '~/composables/useFormatters'
import type { WatchlistWithItems } from '~/types/shared/Watchlist'
import type { AssetSelectOption } from '~/types/shared/Asset'

import TablePaginationControls from '~/components/common/TablePaginationControls.vue'
import WatchlistHeader from '~/components/insights/WatchlistHeader.vue'
import TableColumnHeader from '~/components/common/TableColumnHeader.vue'
import RealtimeDataSync from '~/components/common/RealtimeDataSync.vue'

// Composables
const {
  getUserWatchlists,
  createWatchlist,
  updateWatchlistName,
  deleteWatchlist,
  addAssetToWatchlist,
  removeAssetFromWatchlist,
  getWatchlistData,
  loading: watchlistsLoading
} = useWatchlists()

const { exportToExcel } = useExportToExcel()
const { compareAndFlashCells, getCellFlashClasses } = useFlashEffects()
const { formatCurrency, formatNumber, formatPercent } = useFormatters()
const user = useSupabaseUser()
const toast = useToast()

// Estado das watchlists
const watchlists = ref<WatchlistWithItems[]>([])
const selectedWatchlistId = ref<number | null>(null)

// Dados da watchlist atual
const watchlistData = ref<WatchlistData[]>([])
const previousWatchlistData = ref<WatchlistData[]>([])
const loadingData = ref(false)

// Estado do modal de confirmação de remoção
const deleteAssetConfirmOpen = ref(false)
const assetToDelete = ref<{ id: number, codigo: string } | null>(null)

// Estado dos filtros
const showColumnFilters = ref(false)
const isFiltersOpen = ref(false)

// Colunas visíveis por padrão
const visibleColumns = ref([
  'codigo_negociacao', // Ativo
  'variacao', // Variação (Dia)
  'dias_corridos', // Dias Corridos
  'preco_compra', // Preço Compra
  'preco_venda', // Preço Venda
  'yield_compra', // Yield C
  'yield_venda', // Yield V
  'volume_3m', // Volume 3M
  'actions' // Ações (remover)
])

// Estado e funções de filtragem de colunas
const {
  columnFilters,
  setFilter,
  getFilterValue
} = useTableColumnFilters<WatchlistData>()

// Helper para verificar se uma linha passa num filtro específico
const checkFilterMatch = (row: WatchlistData, filter: { id: string, value: unknown }): boolean => {
  const columnId = filter.id
  const filterValue = filter.value as Record<string, unknown>

  // Para campos calculados, precisamos calcular o valor
  let cellValue: unknown

  if (columnId === 'maturidade_residual') {
    // Calcular maturidade residual em dias para comparação numérica
    if (!row.data_maturidade) {
      cellValue = null
    } else {
      const hoje = new Date()
      const vencimento = new Date(row.data_maturidade)
      const diffTime = vencimento.getTime() - hoje.getTime()
      cellValue = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    }
  } else if (columnId === 'vol_neg') {
    const volume = row.montante_dia || 0
    const negocios = row.numero_negocios_dia || 0
    cellValue = negocios === 0 ? 0 : volume / negocios
  } else if (columnId === 'vol_neg_3m') {
    const volume = row.volume_3m || 0
    const negocios = row.negocios_3m || 0
    cellValue = negocios === 0 ? 0 : volume / negocios
  } else if (columnId === 'vol_neg_6m') {
    const volume = row.volume_6m || 0
    const negocios = row.negocios_6m || 0
    cellValue = negocios === 0 ? 0 : volume / negocios
  } else if (columnId === 'vol_neg_1y') {
    const volume = row.volume_1y || 0
    const negocios = row.negocios_1y || 0
    cellValue = negocios === 0 ? 0 : volume / negocios
  } else {
    // Para campos normais, obter valor diretamente
    cellValue = (row as unknown as Record<string, unknown>)[columnId]
  }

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

// Dados filtrados (aplicar filtros de coluna)
const filteredWatchlist = computed(() => {
  if (columnFilters.value.length === 0) {
    return watchlistData.value
  }

  return watchlistData.value.filter((row) => {
    // Verificar cada filtro ativo
    for (const filter of columnFilters.value) {
      if (!checkFilterMatch(row, filter)) return false
    }
    return true
  })
})

// Estado de ordenação inicial (sem ordenação)
const sorting = ref([])

// Colunas da tabela usando composable
const { columns, columnPinning } = useWatchlistColumns(visibleColumns)

// Referência para a tabela
const table = useTemplateRef('table')

// Paginação usando composable
const {
  pagination,
  totalItems,
  startItem,
  endItem,
  pageSizeSelectOptions
} = useTablePagination(table, filteredWatchlist, undefined, 25, [10, 15, 25, 50, 100])

// Carregar watchlists ao montar
onMounted(async () => {
  console.log('WatchlistTable montado, utilizador:', user.value)
  await loadWatchlists()

  // Carregar dados da primeira watchlist se existir
  if (selectedWatchlistId.value) {
    await loadWatchlistData()
  }
})

// Carregar watchlists do utilizador
const loadWatchlists = async () => {
  watchlists.value = await getUserWatchlists()

  // Se não houver watchlist selecionada e existir pelo menos uma, selecionar a primeira
  if (!selectedWatchlistId.value && watchlists.value.length > 0) {
    selectedWatchlistId.value = watchlists.value[0]!.id
  }
}

// Carregar dados da watchlist selecionada
const loadWatchlistData = async (force = false) => {
  if (!selectedWatchlistId.value) {
    watchlistData.value = []
    return
  }

  console.log(`📥 WatchlistTable: Carregando dados da watchlist ${selectedWatchlistId.value}, force:`, force)

  // Guardar dados anteriores para comparação de flash effects
  if (watchlistData.value.length > 0) {
    console.log('💾 Dados anteriores guardados:', watchlistData.value.length, 'registos')
    previousWatchlistData.value = JSON.parse(JSON.stringify(watchlistData.value))
  }

  loadingData.value = true

  try {
    const newData = await getWatchlistData(selectedWatchlistId.value)
    console.log('📊 Novos dados carregados:', newData.length, 'registos')
    watchlistData.value = newData

    // Aplicar flash effects se houver dados anteriores
    if (previousWatchlistData.value.length > 0 && watchlistData.value.length > 0) {
      console.log('🔄 WatchlistTable: A comparar dados para flash effects...')
      console.log('📊 Dados anteriores:', previousWatchlistData.value.length, ', Novos dados:', watchlistData.value.length)

      // Usar o campo 'ativo_id' como chave única
      const createUniqueId = (item: WatchlistData) => String(item.ativo_id)

      // Adicionar ID único temporário aos dados
      const oldDataWithId = previousWatchlistData.value.map(item => ({
        ...item,
        _uniqueId: createUniqueId(item)
      }))

      const newDataWithId = watchlistData.value.map(item => ({
        ...item,
        _uniqueId: createUniqueId(item)
      }))

      // Log de exemplos de IDs para debug
      console.log('🔑 Exemplos de IDs antigos:', oldDataWithId.slice(0, 3).map(d => d._uniqueId))
      console.log('🔑 Exemplos de IDs novos:', newDataWithId.slice(0, 3).map(d => d._uniqueId))

      compareAndFlashCells(
        oldDataWithId,
        newDataWithId,
        '_uniqueId',
        [
          'cotacao',
          'variacao',
          'numero_negocios_dia',
          'montante_dia',
          'qtd_melhor_compra',
          'qtd_melhor_venda',
          'preco_compra',
          'preco_venda',
          'yield_compra',
          'yield_venda',
          'dirty_price_compra',
          'dirty_price_venda'
        ]
      )
    } else {
      console.log('⏭️ WatchlistTable: Primeira carga, sem comparação')
    }
  } catch (error) {
    console.error('Erro ao carregar dados da watchlist:', error)
    watchlistData.value = []
  } finally {
    loadingData.value = false
  }
}

// Callback para atualizações realtime
const handleRealtimeUpdate = async () => {
  console.log('📊 WatchlistTable: Atualização realtime detectada')
  await loadWatchlistData(true)
}

// Observar mudanças na watchlist selecionada
watch(selectedWatchlistId, async (newId) => {
  if (newId) {
    await loadWatchlistData()
  } else {
    watchlistData.value = []
  }
})

// Criar nova watchlist
const handleCreateWatchlist = async (name: string) => {
  const newWatchlist = await createWatchlist(name)

  if (newWatchlist) {
    await loadWatchlists()
    selectedWatchlistId.value = newWatchlist.id

    toast.add({
      title: 'Watchlist criada',
      description: `"${name}" foi criada com sucesso`,
      color: 'success'
    })
  } else {
    // Usar a mensagem de erro específica do composable
    const { error: watchlistError } = useWatchlists()

    toast.add({
      title: 'Erro ao criar watchlist',
      description: watchlistError.value || 'Não foi possível criar a watchlist',
      color: 'error'
    })
  }
}

// Editar nome da watchlist
const handleEditWatchlist = async (id: number, name: string) => {
  const success = await updateWatchlistName(id, name)

  if (success) {
    await loadWatchlists()

    toast.add({
      title: 'Watchlist atualizada',
      description: `Nome alterado para "${name}"`,
      color: 'success'
    })
  } else {
    toast.add({
      title: 'Erro ao atualizar watchlist',
      description: 'Não foi possível atualizar o nome',
      color: 'error'
    })
  }
}

// Eliminar watchlist
const handleDeleteWatchlist = async (id: number) => {
  const success = await deleteWatchlist(id)

  if (success) {
    // Se a watchlist eliminada era a selecionada, limpar seleção
    if (selectedWatchlistId.value === id) {
      selectedWatchlistId.value = null
    }

    await loadWatchlists()

    toast.add({
      title: 'Watchlist eliminada',
      description: 'A watchlist foi eliminada com sucesso',
      color: 'success'
    })
  } else {
    toast.add({
      title: 'Erro ao eliminar watchlist',
      description: 'Não foi possível eliminar a watchlist',
      color: 'error'
    })
  }
}

// Selecionar watchlist
const handleSelectWatchlist = async (id: number) => {
  selectedWatchlistId.value = id
}

// Adicionar ativo à watchlist
const handleAddAsset = async (asset: AssetSelectOption) => {
  if (!selectedWatchlistId.value) {
    toast.add({
      title: 'Nenhuma watchlist selecionada',
      description: 'Selecione ou crie uma watchlist primeiro',
      color: 'warning'
    })
    return
  }

  const success = await addAssetToWatchlist(selectedWatchlistId.value, asset.id)

  if (success) {
    await loadWatchlists()
    await loadWatchlistData()

    toast.add({
      title: 'Ativo adicionado',
      description: `${asset.codigo} foi adicionado à watchlist`,
      color: 'success'
    })
  } else {
    toast.add({
      title: 'Erro ao adicionar ativo',
      description: 'O ativo pode já estar na watchlist',
      color: 'error'
    })
  }
}

// Mostrar confirmação de remoção de ativo
const showDeleteAssetConfirm = (ativoId: number, codigoNegociacao: string) => {
  assetToDelete.value = { id: ativoId, codigo: codigoNegociacao }
  deleteAssetConfirmOpen.value = true
}

// Confirmar remoção de ativo
const confirmDeleteAsset = async () => {
  if (!assetToDelete.value || !selectedWatchlistId.value) return

  const success = await removeAssetFromWatchlist(selectedWatchlistId.value, assetToDelete.value.id)

  if (success) {
    await loadWatchlists()
    await loadWatchlistData()

    toast.add({
      title: 'Ativo removido',
      description: `${assetToDelete.value.codigo} foi removido da watchlist`,
      color: 'success'
    })
  } else {
    toast.add({
      title: 'Erro ao remover ativo',
      description: 'Não foi possível remover o ativo',
      color: 'error'
    })
  }

  assetToDelete.value = null
  deleteAssetConfirmOpen.value = false
}

// Cancelar remoção de ativo
const cancelDeleteAsset = () => {
  assetToDelete.value = null
  deleteAssetConfirmOpen.value = false
}

// Função para exportar dados
const handleExport = async () => {
  if (filteredWatchlist.value.length === 0) {
    toast.add({
      title: 'Sem dados para exportar',
      description: 'Não há dados na watchlist para exportar',
      color: 'warning'
    })
    return
  }

  const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const filename = `watchlist_${timestamp}.xlsx`

  await exportToExcel(
    filteredWatchlist.value,
    columns.value,
    visibleColumns.value,
    { filename, sheetName: 'Watchlist' }
  )

  toast.add({
    title: 'Exportação concluída',
    description: `${filteredWatchlist.value.length} registos exportados`,
    color: 'success'
  })
}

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
  // Função helper para obter valor de uma linha (incluindo campos calculados)
  const getRowValue = (row: WatchlistData): unknown => {
    if (columnId === 'maturidade_residual') {
      if (!row.data_maturidade) return null
      const hoje = new Date()
      const vencimento = new Date(row.data_maturidade)
      const diffTime = vencimento.getTime() - hoje.getTime()
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    } else if (columnId === 'vol_neg') {
      const volume = row.montante_dia || 0
      const negocios = row.numero_negocios_dia || 0
      return negocios === 0 ? 0 : volume / negocios
    } else if (columnId === 'vol_neg_3m') {
      const volume = row.volume_3m || 0
      const negocios = row.negocios_3m || 0
      return negocios === 0 ? 0 : volume / negocios
    } else if (columnId === 'vol_neg_6m') {
      const volume = row.volume_6m || 0
      const negocios = row.negocios_6m || 0
      return negocios === 0 ? 0 : volume / negocios
    } else if (columnId === 'vol_neg_1y') {
      const volume = row.volume_1y || 0
      const negocios = row.negocios_1y || 0
      return negocios === 0 ? 0 : volume / negocios
    } else {
      return (row as unknown as Record<string, unknown>)[columnId]
    }
  }

  // Se não houver filtros, usa a lista base
  if (columnFilters.value.length === 0) {
    return watchlistData.value.map(row => getRowValue(row))
  }

  // Se houver filtros, aplica todos EXCETO o da coluna atual
  const relevantRows = watchlistData.value.filter((row) => {
    for (const filter of columnFilters.value) {
      // Pula o filtro da própria coluna para permitir ver todas opções disponíveis
      if (filter.id === columnId) continue

      if (!checkFilterMatch(row, filter)) return false
    }
    return true
  })

  return relevantRows.map(row => getRowValue(row))
}

// Handler para atualização de filtro
const handleFilterUpdate = (columnId: string, value: unknown) => {
  setFilter(columnId, value as Parameters<typeof setFilter>[1])
}

// Função para toggle dos filtros
const toggleFilters = () => {
  showColumnFilters.value = !showColumnFilters.value
}

// Função para abrir drawer de filtros de colunas
const openColumnFilters = () => {
  isFiltersOpen.value = true
}

// Atualizar colunas visíveis
const updateVisibleColumns = (columns: string[]) => {
  visibleColumns.value = columns
}
</script>

<template>
  <div class="w-full">
    <!-- RealtimeDataSync para ouvir mudanças nos dados de mercado -->
    <RealtimeDataSync
      table-name="ti_dados_mercado"
      :on-data-change="handleRealtimeUpdate"
      :initial-load="false"
    />

    <!-- RealtimeDataSync para ouvir mudanças no livro de ordens -->
    <RealtimeDataSync
      table-name="ti_livro_ordens"
      :on-data-change="handleRealtimeUpdate"
      :initial-load="false"
    />

    <!-- Container com header, tabela e paginação -->
    <div class="border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden">
      <!-- Header da Tabela -->
      <div class="p-4 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
        <WatchlistHeader
          :filtered-watchlist="filteredWatchlist"
          :show-column-filters="showColumnFilters"
          :watchlists="watchlists"
          :selected-watchlist-id="selectedWatchlistId"
          :watchlists-loading="watchlistsLoading"
          @export="handleExport"
          @toggle-filters="toggleFilters"
          @open-filters="openColumnFilters"
          @select-watchlist="handleSelectWatchlist"
          @create-watchlist="handleCreateWatchlist"
          @edit-watchlist="handleEditWatchlist"
          @delete-watchlist="handleDeleteWatchlist"
          @add-asset="handleAddAsset"
        />
      </div>

      <!-- Tabela -->
      <div class="overflow-x-auto min-h-[300px]">
        <UTable
          ref="table"
          v-model:sorting="sorting"
          v-model:pagination="pagination"
          :data="filteredWatchlist"
          :columns="columns"
          :column-pinning="columnPinning"
          :loading="loadingData"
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
              :is-filterable="isWatchlistColumnFilterable(getColumnKey(col))"
              :filter-type="getWatchlistColumnFilterMeta(getColumnKey(col))?.filterType || 'text'"
              :filter-value="getFilterValue(getColumnKey(col))"
              :filter-options="getWatchlistColumnFilterMeta(getColumnKey(col))?.filterOptions"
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

          <!-- Slot customizado para a coluna Variação com cores e flash effect -->
          <template #variacao-cell="{ row }">
            <span
              :class="[
                {
                  'text-green-600 dark:text-green-400': row.original.variacao > 0,
                  'text-red-600 dark:text-red-400': row.original.variacao < 0,
                  'text-neutral-600 dark:text-neutral-400': row.original.variacao === 0
                },
                getCellFlashClasses(String(row.original.ativo_id), 'variacao')
              ]"
            >
              {{ row.original.variacao > 0 ? '+' : '' }}{{ row.original.variacao !== null ? formatPercent(row.original.variacao) : '0%' }}
            </span>
          </template>

          <!-- Slots com flash effects para colunas numéricas -->
          <template #cotacao-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'cotacao')">
              {{ row.original.cotacao !== null ? formatCurrency(row.original.cotacao) : '0' }}
            </div>
          </template>

          <template #numero_negocios_dia-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'numero_negocios_dia')">
              {{ row.original.numero_negocios_dia !== null ? formatNumber(row.original.numero_negocios_dia, 0, 0) : '0' }}
            </div>
          </template>

          <template #montante_dia-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'montante_dia')">
              {{ row.original.montante_dia !== null ? formatCurrency(row.original.montante_dia) : '0' }}
            </div>
          </template>

          <template #qtd_melhor_compra-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'qtd_melhor_compra')">
              {{ row.original.qtd_melhor_compra !== null ? formatNumber(row.original.qtd_melhor_compra, 0, 0) : '0' }}
            </div>
          </template>

          <template #qtd_melhor_venda-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'qtd_melhor_venda')">
              {{ row.original.qtd_melhor_venda !== null ? formatNumber(row.original.qtd_melhor_venda, 0, 0) : '0' }}
            </div>
          </template>

          <template #preco_compra-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'preco_compra')">
              {{ row.original.preco_compra !== null ? formatCurrency(row.original.preco_compra) : '-' }}
            </div>
          </template>

          <template #preco_venda-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'preco_venda')">
              {{ row.original.preco_venda !== null ? formatCurrency(row.original.preco_venda) : '-' }}
            </div>
          </template>

          <template #yield_compra-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'yield_compra')">
              {{ row.original.yield_compra !== null ? formatPercent(row.original.yield_compra) : '-' }}
            </div>
          </template>

          <template #yield_venda-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'yield_venda')">
              {{ row.original.yield_venda !== null ? formatPercent(row.original.yield_venda) : '-' }}
            </div>
          </template>

          <template #dirty_price_compra-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'dirty_price_compra')">
              {{ row.original.dirty_price_compra !== null ? formatCurrency(row.original.dirty_price_compra) : '-' }}
            </div>
          </template>

          <template #dirty_price_venda-cell="{ row }">
            <div :class="getCellFlashClasses(String(row.original.ativo_id), 'dirty_price_venda')">
              {{ row.original.dirty_price_venda !== null ? formatCurrency(row.original.dirty_price_venda) : '-' }}
            </div>
          </template>

          <template #actions-cell="{ row }">
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              size="xs"
              aria-label="Remover ativo da watchlist"
              @click.stop="showDeleteAssetConfirm(row.original.ativo_id, row.original.codigo_negociacao)"
            />
          </template>

          <!-- Estado vazio -->
          <template #empty>
            <div class="flex flex-col items-center justify-center py-12">
              <div
                v-if="loadingData"
                class="flex flex-col items-center"
              >
                <UIcon
                  name="i-lucide-loader-circle"
                  class="w-8 h-8 text-neutral-400 mb-3 animate-spin"
                />
                <span class="text-sm text-muted">
                  A carregar dados...
                </span>
              </div>
              <div
                v-else
                class="flex flex-col items-center"
              >
                <UIcon
                  name="i-lucide-eye-off"
                  class="w-8 h-8 text-neutral-400 mb-3"
                />
                <span class="text-sm text-muted mb-2">Nenhum ativo na watchlist</span>
                <p class="text-xs text-muted text-center max-w-sm">
                  Use a barra de pesquisa acima para adicionar ativos à sua watchlist
                </p>
              </div>
            </div>
          </template>
        </UTable>
      </div>

      <!-- Controles de Paginação -->
      <TablePaginationControls
        :table="table"
        :total-items="totalItems"
        :select-options="pageSizeSelectOptions"
        :start-item="startItem"
        :end-item="endItem"
      />
    </div>

    <!-- Drawer de Filtros de Colunas -->
    <Teleport to="body">
      <UDrawer
        v-model:open="isFiltersOpen"
        title="Filtros de Colunas"
        description="Selecione as colunas que deseja visualizar na watchlist"
        direction="right"
        :handle="false"
      >
        <template #content>
          <InsightsWatchlistColumnFilters
            :visible-columns="visibleColumns"
            @update:visible-columns="updateVisibleColumns"
            @close="isFiltersOpen = false"
          />
        </template>
      </UDrawer>
    </Teleport>

    <!-- Modal de Confirmação de Remoção de Ativo -->
    <UModal
      v-model:open="deleteAssetConfirmOpen"
      title="Remover ativo da watchlist?"
      :description="`Tem a certeza que deseja remover ${assetToDelete?.codigo || 'este ativo'} da watchlist? Esta ação é irreversível.`"
      :ui="{ footer: 'justify-end' }"
    >
      <template #footer>
        <UButton
          label="Cancelar"
          color="neutral"
          variant="outline"
          @click="cancelDeleteAsset"
        />
        <UButton
          label="Remover"
          color="error"
          @click="confirmDeleteAsset"
        />
      </template>
    </UModal>
  </div>
</template>
