import type { FilterType } from '~/composables/useTableColumnFilters'

/**
 * Definição de metadados de filtro por coluna do livro de ordens
 * Define o tipo de filtro e opções para cada coluna
 */
export interface OrderBookColumnFilterMeta {
  filterType: FilterType
  filterOptions?: string[]
}

/**
 * Mapeamento de colunas para seus metadados de filtro
 */
export const orderBookColumnFilters: Record<string, OrderBookColumnFilterMeta> = {
  // Colunas de texto
  'Código_de_Negociação': { filterType: 'text' },
  'ISIN': { filterType: 'text' },
  'Tipologia_do_Título': { filterType: 'text' },

  // Colunas monetárias
  'VNUA_/_Dividendos': { filterType: 'currency' },
  'Última_Cotação': { filterType: 'currency' },
  'Preço_Compra': { filterType: 'currency' },
  'Preço_Venda': { filterType: 'currency' },
  'total_compra': { filterType: 'currency' },
  'total_venda': { filterType: 'currency' },
  'spread': { filterType: 'currency' },

  // Colunas de percentagem
  'Taxa_de_Cupão_(%)': { filterType: 'percent' },
  'Yield_Compra': { filterType: 'percent' },
  'Yield_Venda': { filterType: 'percent' },
  'spread_percentual': { filterType: 'percent' },

  // Colunas numéricas (quantidades)
  'Quantidade_Compra': { filterType: 'number' },
  'Quantidade_Venda': { filterType: 'number' },

  // Colunas de data (Emissão e Vencimento)
  'Data_de_Emissão': { filterType: 'date' },
  'Data_de_Vencimento': { filterType: 'date' }
}

/**
 * Obtém os metadados de filtro para uma coluna específica do livro de ordens
 */
export function getOrderBookColumnFilterMeta(columnId: string): OrderBookColumnFilterMeta | undefined {
  return orderBookColumnFilters[columnId]
}

/**
 * Verifica se uma coluna do livro de ordens suporta filtragem
 */
export function isOrderBookColumnFilterable(columnId: string): boolean {
  return columnId in orderBookColumnFilters
}
