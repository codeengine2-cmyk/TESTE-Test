import { ref, computed, watchEffect, nextTick, watch } from 'vue'
import type { Ref } from 'vue'

interface TableRef {
  tableApi?: {
    getState: () => { pagination: { pageIndex: number, pageSize: number } }
    setPageSize: (size: number) => void
    setPageIndex: (index: number) => void
    getExpandedRowModel: () => { rows: unknown[] }
  }
}

export const useTablePagination = (
  tableRef: Ref<TableRef | null>,
  data: Ref<unknown[]>,
  grouping: Ref<string[]> | undefined = undefined,
  defaultPageSize: number = 5,
  pageSizeOptions: number[] = [5, 10, 25, 50, 75, 100]
) => {
  const pagination = ref({
    pageIndex: 0,
    pageSize: defaultPageSize
  })

  const expanded = ref({})
  const totalItems = ref(0)
  const availablePageSizes = ref(pageSizeOptions)

  const setPageSize = (size: number) => {
    // Update reactive state for UI
    pagination.value = {
      ...pagination.value,
      pageSize: size,
      pageIndex: 0
    }

    // Update table API directly for data
    if (tableRef.value?.tableApi) {
      tableRef.value.tableApi.setPageSize(size)
      tableRef.value.tableApi.setPageIndex(0)
    }
  }

  const goToPage = (page: number) => {
    // Update reactive state for UI
    pagination.value = {
      ...pagination.value,
      pageIndex: page - 1
    }

    // Update table API directly for data
    if (tableRef.value?.tableApi) {
      tableRef.value.tableApi.setPageIndex(page - 1)
    }
  }

  // Resetar para a primeira página quando o agrupamento (visualização) mudar
  if (grouping) {
    watch(grouping, () => {
      pagination.value = {
        ...pagination.value,
        pageIndex: 0
      }
      if (tableRef.value?.tableApi) {
        tableRef.value.tableApi.setPageIndex(0)
      }
    })
  }

  const currentPage = computed(() => {
    if (tableRef.value?.tableApi) {
      return tableRef.value.tableApi.getState().pagination.pageIndex + 1
    }
    return pagination.value.pageIndex + 1
  })

  const pageSize = computed(() => pagination.value.pageSize)

  // Calcular total de itens baseado nas linhas visíveis (pós-agrupamento/filtro)
  watchEffect(async () => {
    // Dependências que disparam a atualização
    const _data = data.value
    const _grouping = grouping?.value
    const _expanded = expanded.value
    const _table = tableRef.value
    // Force dependency on pagination to re-calc total when page changes if needed (though total usually constant unless filtered)
    const _pagination = pagination.value

    await nextTick()

    if (_table?.tableApi) {
      // Usar getExpandedRowModel para contar as linhas visíveis (grupos ou itens)
      // Isso garante que a paginação corresponda ao que é realmente exibido
      const expandedModel = _table.tableApi.getExpandedRowModel()
      totalItems.value = expandedModel.rows.length
    } else {
      totalItems.value = _data.length
    }
  })

  const startItem = computed(() =>
    totalItems.value === 0 ? 0 : (pagination.value.pageIndex * pagination.value.pageSize) + 1
  )

  const endItem = computed(() =>
    Math.min((pagination.value.pageIndex + 1) * pagination.value.pageSize, totalItems.value)
  )

  // Transformar array de números em objetos para USelectMenu
  const pageSizeSelectOptions = computed(() =>
    availablePageSizes.value.map(size => ({
      label: String(size),
      value: size
    }))
  )

  return {
    pagination,
    expanded,
    totalItems,
    availablePageSizes,
    currentPage,
    pageSize,
    startItem,
    endItem,
    pageSizeSelectOptions,
    setPageSize,
    goToPage
  }
}
