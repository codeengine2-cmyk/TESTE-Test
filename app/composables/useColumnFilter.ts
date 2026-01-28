import { ref, computed, watch } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import type {
  FilterType,
  ColumnFilterValue,
  DateRangeFilterValue,
  NumberRangeFilterValue,
  SelectFilterValue
} from '~/composables/useTableColumnFilters'
import { useFormatters } from '~/composables/useFormatters'

/**
 * Estrutura de agrupamento de datas hierárquico
 */
export interface DateGroup {
  year: number
  months: {
    month: number
    monthName: string
    days: { day: number, value: string }[]
  }[]
}

/**
 * Props esperadas pelo composable
 */
export interface ColumnFilterProps {
  columnId: string
  filterType: FilterType
  filterValue?: ColumnFilterValue
  filterOptions?: string[]
  columnData?: unknown[]
  preserveOrder?: boolean // Preservar ordem original dos dados em vez de ordenar alfabeticamente
}

/**
 * Retorno do composable useColumnFilter
 */
export interface UseColumnFilterReturn {
  // Estado
  isOpen: Ref<boolean>
  searchQuery: Ref<string>
  selectedValues: Ref<string[]>
  showRangeMode: Ref<boolean>
  rangeMin: Ref<number | null>
  rangeMax: Ref<number | null>
  dateFrom: Ref<string | null>
  dateTo: Ref<string | null>
  isCalculating: Ref<boolean>

  // Valores computados
  uniqueValues: ComputedRef<string[]>
  filteredUniqueValues: ComputedRef<string[]>
  visibleValues: ComputedRef<string[]>
  hasMoreValues: ComputedRef<boolean>
  hasActiveFilter: ComputedRef<boolean>
  hasFilterApplied: ComputedRef<boolean>
  activeFilterCount: ComputedRef<number>
  showAdvancedInputs: ComputedRef<boolean>
  groupedDates: ComputedRef<DateGroup[]>

  // Estado de seleção global (checkbox "Selecionar Todos")
  isAllSelected: ComputedRef<boolean>
  isIndeterminate: ComputedRef<boolean>

  // Estado de expansão (datas)
  expandedYears: Ref<Set<number>>
  expandedMonths: Ref<Set<string>>

  // Funções
  formatValueForDisplay: (value: string) => string
  toggleValue: (value: string) => void
  selectOnly: (value: string, onApply: () => Promise<void>) => Promise<void>
  isSelected: (value: string) => boolean
  selectAll: () => void
  clearSelection: () => void
  toggleAllSelection: () => void
  showMoreValues: () => void

  // Funções de datas
  toggleYear: (year: number) => void
  toggleMonth: (year: number, month: number) => void
  isYearExpanded: (year: number) => boolean
  isMonthExpanded: (year: number, month: number) => boolean
  isYearSelected: (yearGroup: DateGroup) => boolean
  isYearPartiallySelected: (yearGroup: DateGroup) => boolean
  toggleYearSelection: (yearGroup: DateGroup) => void
  isMonthSelected: (days: { day: number, value: string }[]) => boolean
  toggleMonthSelection: (days: { day: number, value: string }[]) => void

  // Ações de filtro
  applyFilter: (emit: (value: ColumnFilterValue | undefined) => void) => Promise<void>
  clearFilter: (emit: (value: ColumnFilterValue | undefined) => void) => void
  applyRangeFilter: (emit: (value: ColumnFilterValue | undefined) => void, filterType: FilterType) => void
}

/**
 * Composable que contém toda a lógica de um filtro de coluna
 * Separa a lógica da UI seguindo as boas práticas do Nuxt 4
 */
export function useColumnFilter(props: ColumnFilterProps): UseColumnFilterReturn {
  const { formatCurrency, formatDate } = useFormatters()

  // === ESTADO ===
  const isOpen = ref(false)
  const searchQuery = ref('')
  const isInitialized = ref(false)
  const selectedValues = ref<string[]>([])
  const showRangeMode = ref(false)
  const rangeMin = ref<number | null>(null)
  const rangeMax = ref<number | null>(null)
  const dateFrom = ref<string | null>(null)
  const dateTo = ref<string | null>(null)

  // Estado de expansão para datas
  const expandedYears = ref<Set<number>>(new Set())
  const expandedMonths = ref<Set<string>>(new Set())

  const isCalculating = ref(false)

  // Cache de valores únicos
  const cachedUniqueValues = ref<string[]>([])

  // Paginação para performance
  const ITEMS_PER_PAGE = 50
  const visibleItemsCount = ref(ITEMS_PER_PAGE)

  // === NOMES DOS MESES ===
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ]

  // === COMPUTAR VALORES ÚNICOS (ASSÍNCRONO PARA NÃO BLOQUEAR UI) ===
  const calculateUniqueValuesAsync = async () => {
    if (!props.columnData || props.columnData.length === 0) {
      cachedUniqueValues.value = []
      return
    }

    isCalculating.value = true

    // Pequeno delay para permitir que a UI responda ao clique (abrir popover) antes de iniciar o cálculo pesado
    await new Promise(resolve => setTimeout(resolve, 10))

    try {
      const values = new Set<string>()
      // Processamento em chunks opcional se for muito pesado, mas setTimeout já ajuda muito no INP
      for (const val of props.columnData) {
        if (val !== null && val !== undefined && String(val).trim()) {
          values.add(String(val))
        }
      }

      // Se preserveOrder for true, manter ordem original dos dados
      // Caso contrário, ordenar alfabeticamente (comportamento padrão)
      if (props.preserveOrder && props.columnData && props.columnData.length > 0) {
        // Preservar ordem original dos dados únicos
        const orderedValues: string[] = []
        const seenValues = new Set<string>()
        for (const val of props.columnData) {
          const strVal = String(val)
          if (val !== null && val !== undefined && strVal.trim() && !seenValues.has(strVal)) {
            orderedValues.push(strVal)
            seenValues.add(strVal)
          }
        }
        cachedUniqueValues.value = orderedValues
      } else {
        cachedUniqueValues.value = Array.from(values).sort((a, b) => a.localeCompare(b, 'pt-PT'))
      }

      // Se não houver seleção inicial e temos valores, selecionar todos (padrão)
      if (!props.filterValue && cachedUniqueValues.value.length > 0 && selectedValues.value.length === 0) {
        selectedValues.value = [...cachedUniqueValues.value]
      }
    } finally {
      isCalculating.value = false
    }
  }

  // === VALORES COMPUTADOS ===
  const uniqueValues = computed(() => cachedUniqueValues.value)

  const filteredUniqueValues = computed(() => {
    if (!searchQuery.value.trim()) return uniqueValues.value

    const query = searchQuery.value.toLowerCase()
    return uniqueValues.value.filter((v) => {
      const formatted = formatValueForDisplay(v)
      return formatted.toLowerCase().includes(query) || v.toLowerCase().includes(query)
    })
  })

  const hasActiveFilter = computed(() => {
    if (uniqueValues.value.length === 0) return false
    return selectedValues.value.length > 0 && selectedValues.value.length < uniqueValues.value.length
  })

  // Verificar se tem filtro aplicado baseado NO PROPS (funciona sem popover aberto)
  const hasFilterApplied = computed(() => {
    const filterValue = props.filterValue
    if (!filterValue) return false

    // SelectFilterValue
    if ('selected' in filterValue && Array.isArray(filterValue.selected)) {
      return filterValue.selected.length > 0
    }

    // DateRangeFilterValue
    if ('from' in filterValue || 'to' in filterValue) {
      const v = filterValue as { from?: string | null, to?: string | null }
      return !!(v.from || v.to)
    }

    // NumberRangeFilterValue
    if ('min' in filterValue || 'max' in filterValue) {
      const v = filterValue as { min?: number | null, max?: number | null }
      return v.min !== null || v.max !== null
    }

    return false
  })

  // Estado do checkbox "Selecionar Todos"
  // Lógica corrigida: considera o contexto da pesquisa corretamente
  const isAllSelected = computed(() => {
    if (uniqueValues.value.length === 0) return false

    // Se estiver filtrando pela busca
    if (searchQuery.value.trim()) {
      // Verifica se APENAS os resultados da busca estão selecionados
      // E se não há outros itens selecionados fora da busca
      const searchResults = new Set(filteredUniqueValues.value)
      const selectedSet = new Set(selectedValues.value)

      // Todos os resultados da busca devem estar selecionados
      const allSearchResultsSelected = filteredUniqueValues.value.every(v => selectedSet.has(v))

      // E não deve haver itens selecionados fora dos resultados da busca
      const onlySearchResultsSelected = selectedValues.value.every(v => searchResults.has(v))

      return allSearchResultsSelected && onlySearchResultsSelected
    }

    // Se não há busca, verifica se todos os valores únicos estão selecionados
    return selectedValues.value.length === uniqueValues.value.length
  })

  const isIndeterminate = computed(() => {
    if (uniqueValues.value.length === 0) return false
    if (searchQuery.value.trim()) {
      const selectedCount = filteredUniqueValues.value.filter(v => selectedValues.value.includes(v)).length
      return selectedCount > 0 && selectedCount < filteredUniqueValues.value.length
    }
    return selectedValues.value.length > 0 && selectedValues.value.length < uniqueValues.value.length
  })

  // Contador de filtros ativos (quantos items foram desmarcados)
  const activeFilterCount = computed(() => {
    if (!hasActiveFilter.value) return 0
    return uniqueValues.value.length - selectedValues.value.length
  })

  // Valores visiveis (paginados para performance)
  const visibleValues = computed(() => {
    return filteredUniqueValues.value.slice(0, visibleItemsCount.value)
  })

  // Verificar se tem mais valores para mostrar
  const hasMoreValues = computed(() => {
    return filteredUniqueValues.value.length > visibleItemsCount.value
  })

  const showAdvancedInputs = computed(() => {
    return props.filterType === 'date' || props.filterType === 'number'
      || props.filterType === 'currency' || props.filterType === 'percent'
  })

  // === AGRUPAMENTO DE DATAS ===
  const groupedDates = computed<DateGroup[]>(() => {
    if (props.filterType !== 'date') return []

    const groups: Map<number, Map<number, { day: number, value: string }[]>> = new Map()

    for (const value of filteredUniqueValues.value) {
      const date = new Date(value)
      if (isNaN(date.getTime())) continue

      const year = date.getFullYear()
      const month = date.getMonth()
      const day = date.getDate()

      if (!groups.has(year)) {
        groups.set(year, new Map())
      }
      const yearGroup = groups.get(year)!

      if (!yearGroup.has(month)) {
        yearGroup.set(month, [])
      }
      yearGroup.get(month)!.push({ day, value })
    }

    const result: DateGroup[] = []
    const sortedYears = Array.from(groups.keys()).sort((a, b) => b - a)

    for (const year of sortedYears) {
      const yearGroup = groups.get(year)!
      const months: DateGroup['months'] = []

      const sortedMonths = Array.from(yearGroup.keys()).sort((a, b) => b - a)
      for (const month of sortedMonths) {
        const days = yearGroup.get(month)!.sort((a, b) => b.day - a.day)
        months.push({
          month,
          monthName: monthNames[month] || '',
          days
        })
      }

      result.push({ year, months })
    }

    return result
  })

  // === WATCHERS ===

  // Inicializar valores quando popover abre (lazy loading)
  watch(isOpen, async (open) => {
    if (open && !isInitialized.value) {
      isInitialized.value = true
      visibleItemsCount.value = ITEMS_PER_PAGE // Reset paginação
      await calculateUniqueValuesAsync()
    }
  })

  // Invalidar cache quando dados mudam
  watch(() => props.columnData, () => {
    isInitialized.value = false
    cachedUniqueValues.value = []
  }, { deep: false })

  // Sincronizar valores selecionados com filterValue externo
  watch(() => props.filterValue, (newValue) => {
    if (newValue && 'selected' in newValue) {
      selectedValues.value = [...(newValue as SelectFilterValue).selected]
    } else if (!newValue && uniqueValues.value.length > 0) {
      selectedValues.value = [...uniqueValues.value]
    }
  }, { immediate: true })

  // === FUNÇÕES DE FORMATAÇÃO ===
  const formatValueForDisplay = (value: string): string => {
    if (props.filterType === 'date') {
      return formatDate(value)
    }
    if (props.filterType === 'currency') {
      const num = parseFloat(value)
      if (!isNaN(num)) return formatCurrency(num)
    }
    if (props.filterType === 'number') {
      const num = parseFloat(value)
      if (!isNaN(num)) {
        return num.toLocaleString('pt-PT')
      }
    }
    if (props.filterType === 'percent') {
      const num = parseFloat(value)
      if (!isNaN(num)) {
        return `${num.toLocaleString('pt-PT')}%`
      }
    }
    return value
  }

  // === FUNÇÕES DE SELEÇÃO ===
  const toggleValue = (value: string) => {
    const index = selectedValues.value.indexOf(value)

    // Se há pesquisa ativa, comportamento especial
    if (searchQuery.value.trim()) {
      // Quando há pesquisa, trabalhar APENAS com os resultados visíveis
      // Ignorar completamente os valores fora da pesquisa
      const searchResultsSet = new Set(filteredUniqueValues.value)
      const currentlySelectedInSearch = selectedValues.value.filter(v => searchResultsSet.has(v))

      if (index === -1) {
        // Adicionar o valor clicado aos selecionados da pesquisa
        selectedValues.value = [...currentlySelectedInSearch, value]
      } else {
        // Remover o valor clicado dos selecionados da pesquisa
        selectedValues.value = currentlySelectedInSearch.filter(v => v !== value)
      }
      return
    }

    // Comportamento normal de toggle quando não há pesquisa
    if (index === -1) {
      selectedValues.value = [...selectedValues.value, value]
    } else {
      selectedValues.value = selectedValues.value.filter(v => v !== value)
    }
  }

  const selectOnly = async (value: string, onApply: () => Promise<void>) => {
    selectedValues.value = [value]
    await onApply()
  }

  const isSelected = (value: string): boolean => {
    return selectedValues.value.includes(value)
  }

  const selectAll = () => {
    selectedValues.value = [...filteredUniqueValues.value]
  }

  const clearSelection = () => {
    selectedValues.value = []
  }

  const toggleAllSelection = () => {
    if (isAllSelected.value) {
      // Se tudo estiver selecionado (no contexto atual), limpar
      if (searchQuery.value.trim()) {
        // Remover apenas os visíveis da busca
        const visible = new Set(filteredUniqueValues.value)
        selectedValues.value = selectedValues.value.filter(v => !visible.has(v))
      } else {
        // Limpar tudo
        selectedValues.value = []
      }
    } else {
      // Selecionar tudo (no contexto atual)
      if (searchQuery.value.trim()) {
        const current = new Set(selectedValues.value)
        filteredUniqueValues.value.forEach(v => current.add(v))
        selectedValues.value = Array.from(current)
      } else {
        selectedValues.value = [...uniqueValues.value]
      }
    }
  }

  // Mostrar mais valores (paginação)
  const showMoreValues = () => {
    visibleItemsCount.value += ITEMS_PER_PAGE
  }

  // === FUNÇÕES DE EXPANSÃO (DATAS) ===
  const toggleYear = (year: number) => {
    if (expandedYears.value.has(year)) {
      expandedYears.value.delete(year)
    } else {
      expandedYears.value.add(year)
    }
    expandedYears.value = new Set(expandedYears.value)
  }

  const toggleMonth = (year: number, month: number) => {
    const key = `${year}-${month}`
    if (expandedMonths.value.has(key)) {
      expandedMonths.value.delete(key)
    } else {
      expandedMonths.value.add(key)
    }
    expandedMonths.value = new Set(expandedMonths.value)
  }

  const isYearExpanded = (year: number) => expandedYears.value.has(year)
  const isMonthExpanded = (year: number, month: number) => expandedMonths.value.has(`${year}-${month}`)

  // === FUNÇÕES DE SELEÇÃO DE GRUPOS (DATAS) ===
  const isYearSelected = (yearGroup: DateGroup): boolean => {
    return yearGroup.months.every(m =>
      m.days.every(d => selectedValues.value.includes(d.value))
    )
  }

  const isYearPartiallySelected = (yearGroup: DateGroup): boolean => {
    const allDays = yearGroup.months.flatMap(m => m.days.map(d => d.value))
    const selectedCount = allDays.filter(v => selectedValues.value.includes(v)).length
    return selectedCount > 0 && selectedCount < allDays.length
  }

  const toggleYearSelection = (yearGroup: DateGroup) => {
    const allDays = yearGroup.months.flatMap(m => m.days.map(d => d.value))
    const allSelected = isYearSelected(yearGroup)

    if (allSelected) {
      selectedValues.value = selectedValues.value.filter(v => !allDays.includes(v))
    } else {
      const newSelected = new Set([...selectedValues.value, ...allDays])
      selectedValues.value = Array.from(newSelected)
    }
  }

  const isMonthSelected = (days: { day: number, value: string }[]): boolean => {
    return days.every(d => selectedValues.value.includes(d.value))
  }

  const toggleMonthSelection = (days: { day: number, value: string }[]) => {
    const allValues = days.map(d => d.value)
    const allSelected = isMonthSelected(days)

    if (allSelected) {
      selectedValues.value = selectedValues.value.filter(v => !allValues.includes(v))
    } else {
      const newSelected = new Set([...selectedValues.value, ...allValues])
      selectedValues.value = Array.from(newSelected)
    }
  }

  // === AÇÕES DE FILTRO ===
  const applyFilter = async (emit: (value: ColumnFilterValue | undefined) => void) => {
    // Garantir que os valores únicos foram calculados antes de aplicar o filtro
    if (!isInitialized.value || uniqueValues.value.length === 0) {
      await calculateUniqueValuesAsync()
    }

    // Se há pesquisa ativa, considerar apenas os valores da pesquisa
    if (searchQuery.value.trim()) {
      const searchResultsSet = new Set(filteredUniqueValues.value)
      const selectedInSearch = selectedValues.value.filter(v => searchResultsSet.has(v))

      if (selectedInSearch.length === 0) {
        emit(undefined)
      } else {
        const filterValue: SelectFilterValue = {
          selected: [...selectedInSearch]
        }
        emit(filterValue)
      }
    } else {
      // Comportamento normal quando não há pesquisa
      if (selectedValues.value.length === uniqueValues.value.length) {
        emit(undefined)
      } else if (selectedValues.value.length === 0) {
        emit(undefined)
      } else {
        const filterValue: SelectFilterValue = {
          selected: [...selectedValues.value]
        }
        emit(filterValue)
      }
    }
    isOpen.value = false
  }

  const clearFilter = (emit: (value: ColumnFilterValue | undefined) => void) => {
    selectedValues.value = [...uniqueValues.value]
    searchQuery.value = ''
    emit(undefined)
    isOpen.value = false
  }

  const applyRangeFilter = (emit: (value: ColumnFilterValue | undefined) => void, filterType: FilterType) => {
    if (filterType === 'date') {
      const filterValue: DateRangeFilterValue = {
        from: dateFrom.value,
        to: dateTo.value
      }
      emit(filterValue)
    } else {
      const filterValue: NumberRangeFilterValue = {
        min: rangeMin.value,
        max: rangeMax.value
      }
      emit(filterValue)
    }
    isOpen.value = false
  }

  return {
    // Estado
    isOpen,
    searchQuery,
    selectedValues,
    showRangeMode,
    rangeMin,
    rangeMax,
    dateFrom,
    dateTo,
    isCalculating,
    expandedYears,
    expandedMonths,

    // Computados
    uniqueValues,
    filteredUniqueValues,
    visibleValues,
    hasMoreValues,
    hasActiveFilter,
    hasFilterApplied,
    activeFilterCount,
    isAllSelected,
    isIndeterminate,
    showAdvancedInputs,
    groupedDates,

    // Funções
    formatValueForDisplay,
    toggleValue,
    selectOnly,
    isSelected,
    selectAll,
    clearSelection,
    toggleAllSelection,
    showMoreValues,
    toggleYear,
    toggleMonth,
    isYearExpanded,
    isMonthExpanded,
    isYearSelected,
    isYearPartiallySelected,
    toggleYearSelection,
    isMonthSelected,
    toggleMonthSelection,
    applyFilter,
    clearFilter,
    applyRangeFilter
  }
}
