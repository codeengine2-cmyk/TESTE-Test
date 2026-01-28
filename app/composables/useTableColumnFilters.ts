import { ref, computed } from 'vue'
import type { Ref } from 'vue'
import type { ColumnFiltersState, FilterFn, Row } from '@tanstack/vue-table'

/**
 * Tipos de filtro suportados
 */
export type FilterType = 'text' | 'date' | 'number' | 'currency' | 'percent' | 'select'

/**
 * Valor de filtro para texto
 */
export interface TextFilterValue {
  value: string
}

/**
 * Valor de filtro para intervalo de datas
 */
export interface DateRangeFilterValue {
  from: string | null
  to: string | null
}

/**
 * Valor de filtro para intervalo numérico
 */
export interface NumberRangeFilterValue {
  min: number | null
  max: number | null
}

/**
 * Valor de filtro para seleção múltipla
 */
export interface SelectFilterValue {
  selected: string[]
}

/**
 * União de todos os tipos de valor de filtro
 */
export type ColumnFilterValue
  = | TextFilterValue
    | DateRangeFilterValue
    | NumberRangeFilterValue
    | SelectFilterValue

/**
 * Metadados de filtro para uma coluna
 */
export interface ColumnFilterMeta {
  filterType: FilterType
  filterOptions?: string[] // Para select: opções disponíveis
}

/**
 * Composable para gerir filtros de colunas numa tabela TanStack Table
 */
export function useTableColumnFilters<T>() {
  // Estado dos filtros por coluna (formato TanStack Table)
  const columnFilters: Ref<ColumnFiltersState> = ref([])

  /**
     * Função de filtro para texto (contém, case-insensitive)
     */
  const textFilter: FilterFn<T> = (
    row: Row<T>,
    columnId: string,
    filterValue: TextFilterValue
  ): boolean => {
    if (!filterValue?.value) return true

    const cellValue = row.getValue(columnId)
    if (cellValue === null || cellValue === undefined) return false

    const searchValue = filterValue.value.toLowerCase()
    const cellString = String(cellValue).toLowerCase()

    return cellString.includes(searchValue)
  }

  /**
     * Função de filtro para intervalo de datas
     */
  const dateRangeFilter: FilterFn<T> = (
    row: Row<T>,
    columnId: string,
    filterValue: DateRangeFilterValue
  ): boolean => {
    if (!filterValue?.from && !filterValue?.to) return true

    const cellValue = row.getValue(columnId)
    if (cellValue === null || cellValue === undefined) return false

    const cellDate = new Date(cellValue as string)
    if (isNaN(cellDate.getTime())) return false

    if (filterValue.from) {
      const fromDate = new Date(filterValue.from)
      if (cellDate < fromDate) return false
    }

    if (filterValue.to) {
      const toDate = new Date(filterValue.to)
      // Adicionar 1 dia para incluir o dia "até"
      toDate.setDate(toDate.getDate() + 1)
      if (cellDate >= toDate) return false
    }

    return true
  }

  /**
     * Função de filtro para intervalo numérico
     */
  const numberRangeFilter: FilterFn<T> = (
    row: Row<T>,
    columnId: string,
    filterValue: NumberRangeFilterValue
  ): boolean => {
    if (filterValue?.min === null && filterValue?.max === null) return true
    if (filterValue?.min === undefined && filterValue?.max === undefined) return true

    const cellValue = row.getValue(columnId)
    if (cellValue === null || cellValue === undefined) return false

    const numValue = Number(cellValue)
    if (isNaN(numValue)) return false

    if (filterValue.min !== null && filterValue.min !== undefined) {
      if (numValue < filterValue.min) return false
    }

    if (filterValue.max !== null && filterValue.max !== undefined) {
      if (numValue > filterValue.max) return false
    }

    return true
  }

  /**
     * Função de filtro para seleção múltipla
     */
  const selectFilter: FilterFn<T> = (
    row: Row<T>,
    columnId: string,
    filterValue: SelectFilterValue
  ): boolean => {
    if (!filterValue?.selected?.length) return true

    const cellValue = row.getValue(columnId)
    if (cellValue === null || cellValue === undefined) return false

    const cellString = String(cellValue).toLowerCase()
    return filterValue.selected.some(
      option => option.toLowerCase() === cellString
    )
  }

  /**
     * Objeto com todas as funções de filtro para passar ao TanStack Table
     */
  const filterFns = {
    text: textFilter,
    dateRange: dateRangeFilter,
    numberRange: numberRangeFilter,
    select: selectFilter
  }

  /**
     * Define um filtro para uma coluna específica
     */
  const setFilter = (columnId: string, value: ColumnFilterValue | undefined) => {
    const currentFilters = [...columnFilters.value]
    const existingIndex = currentFilters.findIndex(f => f.id === columnId)

    if (value === undefined || isEmptyFilter(value)) {
      // Remover filtro
      if (existingIndex !== -1) {
        currentFilters.splice(existingIndex, 1)
      }
    } else {
      // Adicionar ou atualizar filtro
      if (existingIndex !== -1) {
        currentFilters[existingIndex] = { id: columnId, value }
      } else {
        currentFilters.push({ id: columnId, value })
      }
    }

    columnFilters.value = currentFilters
  }

  /**
     * Limpa o filtro de uma coluna específica
     */
  const clearFilter = (columnId: string) => {
    columnFilters.value = columnFilters.value.filter(f => f.id !== columnId)
  }

  /**
     * Limpa todos os filtros
     */
  const clearAllFilters = () => {
    columnFilters.value = []
  }

  /**
     * Verifica se uma coluna tem filtro ativo
     */
  const hasFilter = (columnId: string): boolean => {
    const filter = columnFilters.value.find(f => f.id === columnId)
    if (!filter) return false
    return !isEmptyFilter(filter.value as ColumnFilterValue)
  }

  /**
     * Conta quantos filtros estão ativos
     */
  const activeFiltersCount = computed(() => {
    return columnFilters.value.filter(
      f => !isEmptyFilter(f.value as ColumnFilterValue)
    ).length
  })

  /**
     * Retorna o valor do filtro de uma coluna
     */
  const getFilterValue = (columnId: string): ColumnFilterValue | undefined => {
    const filter = columnFilters.value.find(f => f.id === columnId)
    return filter?.value as ColumnFilterValue | undefined
  }

  return {
    columnFilters,
    filterFns,
    setFilter,
    clearFilter,
    clearAllFilters,
    hasFilter,
    activeFiltersCount,
    getFilterValue
  }
}

/**
 * Verifica se um valor de filtro está vazio
 */
function isEmptyFilter(value: ColumnFilterValue): boolean {
  if (!value) return true

  // TextFilterValue
  if ('value' in value && typeof value.value === 'string') {
    return !value.value.trim()
  }

  // DateRangeFilterValue
  if ('from' in value && 'to' in value) {
    return !value.from && !value.to
  }

  // NumberRangeFilterValue
  if ('min' in value && 'max' in value) {
    return value.min === null && value.max === null
  }

  // SelectFilterValue
  if ('selected' in value && Array.isArray(value.selected)) {
    return value.selected.length === 0
  }

  return true
}
