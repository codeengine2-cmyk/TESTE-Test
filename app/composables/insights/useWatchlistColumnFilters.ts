import type { ColumnFilterMeta } from '~/types/shared/ColumnFilter'

// Metadados de filtros para cada coluna da watchlist
const columnFilterMetadata: Record<string, ColumnFilterMeta> = {
  codigo_negociacao: {
    filterType: 'text',
    filterable: true
  },
  tipo_tipologia: {
    filterType: 'select',
    filterable: true
  },
  cotacao: {
    filterType: 'number',
    filterable: true
  },
  variacao: {
    filterType: 'number',
    filterable: true
  },
  numero_negocios_dia: {
    filterType: 'number',
    filterable: true
  },
  montante_dia: {
    filterType: 'number',
    filterable: true
  },
  qtd_melhor_compra: {
    filterType: 'number',
    filterable: true
  },
  qtd_melhor_venda: {
    filterType: 'number',
    filterable: true
  },
  preco_compra: {
    filterType: 'number',
    filterable: true
  },
  preco_venda: {
    filterType: 'number',
    filterable: true
  },
  dirty_price_compra: {
    filterType: 'number',
    filterable: true
  },
  yield_compra: {
    filterType: 'number',
    filterable: true
  },
  dirty_price_venda: {
    filterType: 'number',
    filterable: true
  },
  yield_venda: {
    filterType: 'number',
    filterable: true
  },
  dias_corridos: {
    filterType: 'number',
    filterable: true
  },
  data_proximo_cupao: {
    filterType: 'date',
    filterable: true
  },
  data_maturidade: {
    filterType: 'date',
    filterable: true
  },
  maturidade_residual: {
    filterType: 'number',
    filterable: true
  },
  vol_neg: {
    filterType: 'number',
    filterable: true
  },
  vol_neg_3m: {
    filterType: 'number',
    filterable: true
  },
  vol_neg_6m: {
    filterType: 'number',
    filterable: true
  },
  vol_neg_1y: {
    filterType: 'number',
    filterable: true
  },
  volume_3m: {
    filterType: 'number',
    filterable: true
  },
  volume_6m: {
    filterType: 'number',
    filterable: true
  },
  volume_1y: {
    filterType: 'number',
    filterable: true
  },
  negocios_3m: {
    filterType: 'number',
    filterable: true
  },
  negocios_6m: {
    filterType: 'number',
    filterable: true
  },
  negocios_1y: {
    filterType: 'number',
    filterable: true
  }
}

/**
 * Obtém os metadados de filtro para uma coluna específica
 */
export function getWatchlistColumnFilterMeta(columnId: string): ColumnFilterMeta | undefined {
  return columnFilterMetadata[columnId]
}

/**
 * Verifica se uma coluna é filtrável
 */
export function isWatchlistColumnFilterable(columnId: string): boolean {
  return columnFilterMetadata[columnId]?.filterable ?? false
}
