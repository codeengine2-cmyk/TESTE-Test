<script setup lang="ts">
import type { TransactionDetail } from '~/types/shared/Transaction'
import { getPaginationRowModel } from '@tanstack/vue-table'
import { useTransactionsColumns } from '~/composables/transactions/useTransactionsColumns'
import { useTablePagination } from '~/composables/useTablePagination'
import { useTableColumnFilters } from '~/composables/useTableColumnFilters'
import { getColumnFilterMeta, isColumnFilterable } from '~/composables/transactions/useTransactionColumnFilters'

import TablePaginationControls from '~/components/common/TablePaginationControls.vue'
import TransactionsHeader from '~/components/transactions/TransactionsHeader.vue'
import DeleteConfirmationModal from '~/components/common/DeleteConfirmationModal.vue'
import TableColumnHeader from '~/components/common/TableColumnHeader.vue'

const { getAllTransactionsDetail, loading, deleteTransaction } = useTransactions()
const user = useSupabaseUser()
const userProfileStore = useUserProfileStore()
const { isGestor, userName } = storeToRefs(userProfileStore)
const { exportToExcel } = useExportToExcel()

const transactions = ref<TransactionDetail[]>([])

// Colunas visíveis por padrão
const visibleColumns = ref<string[]>([
  'conta_custodia',
  'tipo_transacao',
  'data_liquidacao',
  'codigo_negociacao',
  'moeda_codigo',
  'quantidade',
  'preco',
  'total_movimentar'
])

// Adicionar coluna de cliente para gestores
if (isGestor.value) {
  visibleColumns.value.unshift('cliente_nome')
}

// Estado e funções de filtragem (definido antes do computed para poder usar)
const {
  columnFilters,
  setFilter,
  getFilterValue
} = useTableColumnFilters<TransactionDetail>()

// Filtrar transações por cliente selecionado (apenas para gestores)
const filteredTransactions = computed(() => {
  if (!isGestor.value) {
    // Se não for gestor, mostra apenas transações próprias (sem cliente_id)
    return transactions.value.filter(t => !t.cliente_id)
  }

  // Para gestores, mostra todas as transações (filtro será feito pelos filtros de coluna)
  return transactions.value
})

// Helper para verificar se uma linha passa num filtro específico
const checkFilterMatch = (row: TransactionDetail, filter: { id: string, value: unknown }): boolean => {
  const columnId = filter.id
  const filterValue = filter.value as Record<string, unknown>
  let cellValue = (row as unknown as Record<string, unknown>)[columnId]

  // Para a coluna cliente_nome, converter null/undefined para "Minhas Transações"
  if (columnId === 'cliente_nome' && !cellValue) {
    cellValue = 'Minhas Transações'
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

// Transações com filtros de coluna aplicados
const columnFilteredTransactions = computed(() => {
  if (columnFilters.value.length === 0) {
    return filteredTransactions.value
  }

  return filteredTransactions.value.filter((row) => {
    // Verificar cada filtro ativo
    for (const filter of columnFilters.value) {
      if (!checkFilterMatch(row, filter)) return false
    }
    return true
  })
})

// Limpar cliente selecionado ao mudar de view

// Função para carregar/recarregar transações
const loadTransactions = async (force = false) => {
  if (!user.value) return
  transactions.value = await getAllTransactionsDetail(force)
}

// Carregar transações quando o usuário estiver disponível
// Usa cache para evitar chamadas desnecessárias ao banco
watch(user, async (newUser) => {
  if (newUser) {
    await loadTransactions() // Usa cache (force=false)
  }
}, { immediate: true })

// Estado do modal de confirmação de delete
const toast = useToast()
const showDeleteModal = ref(false)
const transactionToDelete = ref<TransactionDetail | undefined>(undefined)

// Abrir modal de confirmação
const handleDeleteClick = (transaction: TransactionDetail) => {
  transactionToDelete.value = transaction
  showDeleteModal.value = true
}

// Confirmar e executar delete
const confirmDelete = async () => {
  if (!transactionToDelete.value) return

  const success = await deleteTransaction(transactionToDelete.value.transacao_id)

  if (success) {
    toast.add({
      title: 'Transação deletada',
      description: 'A transação foi removida com sucesso',
      color: 'success'
    })
    // Recarregar transações
    await loadTransactions(true)
  } else {
    toast.add({
      title: 'Erro ao deletar',
      description: 'Não foi possível remover a transação',
      color: 'error'
    })
  }

  transactionToDelete.value = undefined
}

// Função para exportar dados
const handleExport = async () => {
  if (columnFilteredTransactions.value.length === 0) {
    toast.add({
      title: 'Sem dados para exportar',
      description: 'Não há transações para exportar',
      color: 'warning'
    })
    return
  }

  const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const filename = `transacoes_${timestamp}.xlsx`

  await exportToExcel(
    columnFilteredTransactions.value,
    columns.value,
    visibleColumns.value,
    { filename, sheetName: 'Transações' }
  )

  toast.add({
    title: 'Exportação concluída',
    description: `${columnFilteredTransactions.value.length} transações exportadas`,
    color: 'success'
  })
}

// Emits
const emit = defineEmits<{
  'new-transaction': []
  'edit-transaction': [transaction: TransactionDetail]
  'open-filters': []
}>()

// Estado para controlar visibilidade dos filtros
const showColumnFilters = ref(false)

// Expor função e estado para componente pai
// refresh agora força atualização do cache
defineExpose({
  refresh: () => loadTransactions(true),
  visibleColumns
})

// Header com ordenação e formatação movidos para composable
const { columns } = useTransactionsColumns(visibleColumns, isGestor, userName)

// Estado de ordenação inicial
const sorting = ref([{
  id: 'data_liquidacao',
  desc: true
}])

// Referência para a tabela
const table = useTemplateRef('table')

// Paginação usando composable
const {
  pagination,
  totalItems,
  startItem,
  endItem,
  pageSizeSelectOptions
} = useTablePagination(table, columnFilteredTransactions, undefined, 25, [10, 15, 25, 50, 100])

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
// Implementa filtros interdependentes: mostra valores considerando filtros OUTRAS colunas
const getColumnData = (columnId: string): unknown[] => {
  // Se não houver filtros, usa a lista base
  if (columnFilters.value.length === 0) {
    const values = filteredTransactions.value.map(row => (row as unknown as Record<string, unknown>)[columnId])

    // Para a coluna cliente_nome, substituir valores null/undefined por "Minhas Transações"
    if (columnId === 'cliente_nome') {
      const processedValues = values.map(value => value || 'Minhas Transações')
      const uniqueValues = [...new Set(processedValues)]
      // Garantir que "Minhas Transações" seja sempre o primeiro
      const otherValues = uniqueValues.filter(v => v !== 'Minhas Transações').sort()
      const result = uniqueValues.includes('Minhas Transações')
        ? ['Minhas Transações', ...otherValues]
        : otherValues
      return result
    }

    return values
  }

  // Se houver filtros, aplica todos EXCETO o da coluna atual
  const relevantRows = filteredTransactions.value.filter((row) => {
    for (const filter of columnFilters.value) {
      // Pula o filtro da própria coluna para permitir ver todas opções disponíveis
      if (filter.id === columnId) continue

      if (!checkFilterMatch(row, filter)) return false
    }
    return true
  })

  const values = relevantRows.map(row => (row as unknown as Record<string, unknown>)[columnId])

  // Para a coluna cliente_nome, substituir valores null/undefined por "Minhas Transações"
  if (columnId === 'cliente_nome') {
    const processedValues = values.map(value => value || 'Minhas Transações')
    const uniqueValues = [...new Set(processedValues)]
    // Garantir que "Minhas Transações" seja sempre o primeiro
    const otherValues = uniqueValues.filter(v => v !== 'Minhas Transações').sort()
    const result = uniqueValues.includes('Minhas Transações')
      ? ['Minhas Transações', ...otherValues]
      : otherValues

    return result
  }

  return values
}

// Handler para atualização de filtro
const handleFilterUpdate = (columnId: string, value: unknown) => {
  setFilter(columnId, value as Parameters<typeof setFilter>[1])
}
</script>

<template>
  <div class="w-full">
    <!-- Container com header, tabela e paginação -->
    <div class="border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden">
      <!-- Header da Tabela -->
      <div class="p-4 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
        <TransactionsHeader
          :is-gestor="isGestor"
          :filtered-transactions="columnFilteredTransactions"
          :show-column-filters="showColumnFilters"
          @new-transaction="emit('new-transaction')"
          @export="handleExport"
          @open-filters="emit('open-filters')"
          @toggle-filters="showColumnFilters = !showColumnFilters"
          @update-dividends="loadTransactions(true)"
          @update-coupons="loadTransactions(true)"
        />
      </div>

      <!-- Tabela com scroll -->
      <UTable
        ref="table"
        v-model:sorting="sorting"
        v-model:pagination="pagination"
        :data="columnFilteredTransactions"
        :columns="columns"
        :loading="loading"
        :pagination-options="{
          getPaginationRowModel: getPaginationRowModel()
        }"
        :ui="{
          root: 'max-h-[calc(100vh-350px)] overflow-y-auto min-w-full text-[10px] sm:text-xs',
          thead: 'sticky top-0 z-10 bg-neutral-100 dark:bg-neutral-800',
          th: 'py-1.5 sm:py-2 px-2 sm:px-3 text-[9px] sm:text-[10px] bg-neutral-100 dark:bg-neutral-800 border-0',
          tbody: '[&>tr]:hover:bg-neutral-100 [&>tr]:dark:hover:bg-neutral-800 [&>tr]:transition-colors [&>tr]:duration-200 [&>tr]:cursor-pointer',
          td: 'empty:p-0 py-1.5 sm:py-2 px-2 sm:px-3 text-[13px] sm:text-md bg-white dark:bg-neutral-900 border-0 group-hover:bg-neutral-100 dark:group-hover:bg-neutral-800',
          tr: 'h-auto border-0 group'
        }"
        class="flex-1"
      >
        <!-- Headers Customizados para Ordenação -->
        <template
          v-for="(col, index) in columns"
          :key="index"
          #[getHeaderSlotName(col)]="{ column }"
        >
          <TableColumnHeader
            :column="column"
            :column-config="col"
            :show-filters="showColumnFilters"
            :is-filterable="isColumnFilterable(getColumnKey(col))"
            :filter-type="getColumnFilterMeta(getColumnKey(col))?.filterType || 'text'"
            :filter-value="getFilterValue(getColumnKey(col))"
            :filter-options="getColumnFilterMeta(getColumnKey(col))?.filterOptions"
            :column-data="getColumnData(getColumnKey(col))"
            :preserve-order="getColumnKey(col) === 'cliente_nome'"
            @update:filter-value="handleFilterUpdate(getColumnKey(col), $event)"
          />
        </template>

        <!-- Slot para tipo_transacao -->
        <template #tipo_transacao-cell="{ row }">
          <UBadge
            :color="row.original.tipo_transacao?.toLowerCase() === 'compra' ? 'primary' : 'success'"
            variant="subtle"
          >
            {{ row.original.tipo_transacao }}
          </UBadge>
        </template>

        <!-- Slot para mercado -->
        <template #mercado-cell="{ row }">
          <UBadge
            :color="row.original.mercado === 'primário' ? 'primary' : 'secondary'"
            variant="subtle"
          >
            {{ row.original.mercado }}
          </UBadge>
        </template>

        <!-- Actions Slot -->
        <template #actions-cell="{ row }">
          <div class="text-right">
            <UDropdownMenu
              :content="{ align: 'end' }"
              :items="[
                [{
                  label: 'Editar',
                  icon: 'i-lucide-pencil',
                  onSelect: () => emit('edit-transaction', row.original)
                }],
                [{
                  label: 'Deletar',
                  icon: 'i-lucide-trash-2',
                  onSelect: () => handleDeleteClick(row.original)
                }]
              ]"
              aria-label="Actions dropdown"
            >
              <UButton
                icon="i-lucide-ellipsis-vertical"
                color="neutral"
                variant="ghost"
                class="ml-auto"
                aria-label="Actions dropdown"
              />
            </UDropdownMenu>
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
                A carregar transações...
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
              <span class="text-sm text-muted">Nenhuma transação encontrada</span>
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

    <!-- Modal de Confirmação de Exclusão -->
    <DeleteConfirmationModal
      v-model:open="showDeleteModal"
      title="Confirmar Exclusão de Transação"
      message="Tem certeza que deseja excluir esta transação?"
      :item-label="transactionToDelete ? 'Código de Negociação' : undefined"
      :item-value="transactionToDelete?.codigo_negociacao"
      @confirm="confirmDelete"
    />
  </div>
</template>
