import type { FilterType } from '~/composables/useTableColumnFilters'

/**
 * Definição de metadados de filtro por coluna de transação
 * Define o tipo de filtro e opções para cada coluna
 */
export interface TransactionColumnFilterMeta {
  filterType: FilterType
  filterOptions?: string[]
}

/**
 * Mapeamento de colunas para seus metadados de filtro
 */
export const transactionColumnFilters: Record<string, TransactionColumnFilterMeta> = {
  // Colunas de texto
  cliente_nome: { filterType: 'text' },
  conta_custodia: { filterType: 'text' },
  codigo_negociacao: { filterType: 'text' },
  isin: { filterType: 'text' },
  tipo_ativo: { filterType: 'text' },
  sector: { filterType: 'text' },
  moeda_codigo: { filterType: 'text' },
  moeda_nome: { filterType: 'text' },
  nome_ativo: { filterType: 'text' },
  correctora: { filterType: 'text' },

  // Colunas de data
  data_liquidacao: { filterType: 'date' },
  data_emissao: { filterType: 'date' },
  data_maturidade: { filterType: 'date' },

  // Colunas de enum/select
  tipo_transacao: {
    filterType: 'select',
    filterOptions: ['Compra', 'Venda']
  },
  mercado: {
    filterType: 'select',
    filterOptions: ['primário', 'secundário']
  },

  // Colunas numéricas (quantidades)
  quantidade: { filterType: 'number' },

  // Colunas monetárias
  preco: { filterType: 'currency' },
  preco_medio: { filterType: 'currency' },
  custo_compra: { filterType: 'currency' },
  margem_venda: { filterType: 'currency' },
  valor_nominal: { filterType: 'currency' },
  juros_corridos_brutos: { filterType: 'currency' },
  iac: { filterType: 'currency' },
  juros_corridos_liquidos: { filterType: 'currency' },
  comissao_correctora: { filterType: 'currency' },
  comissao_cevama: { filterType: 'currency' },
  comissao_bodiva: { filterType: 'currency' },
  iva: { filterType: 'currency' },
  total_movimentar: { filterType: 'currency' },

  // Colunas de percentagem
  taxa_cupao: { filterType: 'percent' }
}

/**
 * Obtém os metadados de filtro para uma coluna específica
 */
export function getColumnFilterMeta(columnId: string): TransactionColumnFilterMeta | undefined {
  return transactionColumnFilters[columnId]
}

/**
 * Verifica se uma coluna suporta filtragem
 */
export function isColumnFilterable(columnId: string): boolean {
  return columnId in transactionColumnFilters
}
