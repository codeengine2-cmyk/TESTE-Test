import type { TopYieldItem } from '~/composables/insights/useTopYields'

// Metadados de filtros para cada coluna
export interface TopYieldsColumnFilterMeta {
  filterType: 'text' | 'select' | 'number' | 'date'
  filterOptions?: string[]
}

// Configuração de filtros por coluna
const columnFilterConfig: Record<string, TopYieldsColumnFilterMeta> = {
  codigo: {
    filterType: 'text'
  },
  tipologia: {
    filterType: 'select'
  },
  vnua: {
    filterType: 'number'
  },
  cotacao: {
    filterType: 'number'
  },
  dias_corridos: {
    filterType: 'number'
  },
  quantidade: {
    filterType: 'number'
  },
  yield: {
    filterType: 'number'
  },
  dirty_price: {
    filterType: 'number'
  },
  data_maturidade: {
    filterType: 'date'
  },
  data_vencimento: {
    filterType: 'date'
  }
}

/**
 * Verifica se uma coluna é filtrável
 */
export function isTopYieldsColumnFilterable(columnId: string): boolean {
  return columnId in columnFilterConfig
}

/**
 * Obtém os metadados de filtro para uma coluna
 */
export function getTopYieldsColumnFilterMeta(columnId: string): TopYieldsColumnFilterMeta | undefined {
  return columnFilterConfig[columnId]
}

/**
 * Extrai valores únicos de uma coluna para filtros de seleção
 */
export function getTopYieldsUniqueValues(data: TopYieldItem[], columnId: keyof TopYieldItem): string[] {
  const values = data
    .map(item => item[columnId])
    .filter((value): value is NonNullable<typeof value> => value !== null && value !== undefined)
    .map(value => String(value))

  return [...new Set(values)].sort()
}
