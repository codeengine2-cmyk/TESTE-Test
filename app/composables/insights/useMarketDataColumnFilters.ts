import type { FilterType } from '~/composables/useTableColumnFilters'

/**
 * Metadados de filtros para colunas de dados de mercado
 */
interface ColumnFilterMeta {
  filterType: FilterType
  filterOptions?: string[]
}

/**
 * Mapa de metadados de filtros por coluna
 */
const columnFilterMetaMap: Record<string, ColumnFilterMeta> = {
  codigo_negociacao: {
    filterType: 'text'
  },
  tipo_tipologia: {
    filterType: 'select',
    filterOptions: [] // Será preenchido dinamicamente
  },
  cotacao: {
    filterType: 'number'
  },
  variacao: {
    filterType: 'number'
  },
  numero_negocios: {
    filterType: 'number'
  },
  quantidade: {
    filterType: 'number'
  },
  montante: {
    filterType: 'number'
  }
}

/**
 * Colunas que suportam filtros
 */
const filterableColumns = new Set([
  'codigo_negociacao',
  'tipo_tipologia',
  'cotacao',
  'variacao',
  'numero_negocios',
  'quantidade',
  'montante'
])

/**
 * Verifica se uma coluna é filtrável
 */
export function isMarketDataColumnFilterable(columnId: string): boolean {
  return filterableColumns.has(columnId)
}

/**
 * Obtém os metadados de filtro para uma coluna
 */
export function getMarketDataColumnFilterMeta(columnId: string): ColumnFilterMeta | undefined {
  return columnFilterMetaMap[columnId]
}
