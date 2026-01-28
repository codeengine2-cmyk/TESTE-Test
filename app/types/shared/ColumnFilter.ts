/**
 * Metadados de filtro para uma coluna
 */
export interface ColumnFilterMeta {
  filterType: 'text' | 'number' | 'date' | 'select' | 'currency'
  filterable?: boolean
  filterOptions?: string[]
}
