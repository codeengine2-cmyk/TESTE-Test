import { h } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { MarketDataDisplay } from '~/types/shared/MarketData'
import { useFormatters } from '~/composables/useFormatters'

/**
 * Composable para configuração das colunas da tabela de dados de mercado
 */
export function useMarketDataColumns(visibleColumns?: Ref<string[]>) {
  const { formatCurrency, formatNumber, formatPercent } = useFormatters()

  // Se não for fornecido, criar um ref com todas as colunas visíveis por padrão
  if (!visibleColumns) {
    visibleColumns = ref([
      'codigo_negociacao',
      'tipo_tipologia',
      'cotacao',
      'variacao',
      'numero_negocios',
      'quantidade',
      'montante'
    ])
  }
  // Definição de todas as colunas disponíveis
  const allColumns: TableColumn<MarketDataDisplay>[] = [
    {
      accessorKey: 'codigo_negociacao',
      header: 'Ativo',
      enableSorting: true,
      meta: {
        class: {
          th: 'text-left',
          td: 'text-left'
        }
      }
    },
    {
      accessorKey: 'tipo_tipologia',
      header: 'Tipologia',
      enableSorting: true,
      meta: {
        class: {
          th: 'text-left',
          td: 'text-left'
        }
      }
    },
    {
      accessorKey: 'cotacao',
      header: 'Preço',
      enableSorting: true,
      accessorFn: (row) => {
        // Usar valor numérico original para ordenação
        return row.cotacao_num || 0
      },
      cell: ({ row }) => {
        // Obter valor da variação para determinar a cor
        const variacao = row.original.variacao_num || 0

        // Determinar classe de cor baseada na variação
        let colorClass = ''
        if (variacao > 0) {
          colorClass = 'text-green-600 dark:text-green-400'
        } else if (variacao < 0) {
          colorClass = 'text-red-600 dark:text-red-400'
        } else {
          colorClass = 'text-yellow-600 dark:text-yellow-400'
        }

        // Retornar elemento com cor aplicada
        return h('span', { class: colorClass }, formatCurrency(row.original.cotacao_num || 0))
      },
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'variacao',
      header: 'Variação',
      enableSorting: true,
      accessorFn: (row) => {
        // Usar valor numérico original para ordenação
        return row.variacao_num || 0
      },
      cell: ({ row }) => {
        // Usar formatação do useFormatters
        return formatPercent(row.original.variacao_num || 0)
      },
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'numero_negocios',
      header: 'Nº Negócios',
      enableSorting: true,
      accessorFn: (row) => {
        // Usar valor numérico original para ordenação
        return row.numero_negocios_num || 0
      },
      cell: ({ row }) => {
        // Usar formatação do useFormatters
        return formatNumber(row.original.numero_negocios_num || 0)
      },
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'quantidade',
      header: 'Quantidade',
      enableSorting: true,
      accessorFn: (row) => {
        // Usar valor numérico original para ordenação
        return row.quantidade_num || 0
      },
      cell: ({ row }) => {
        // Usar formatação do useFormatters
        return formatNumber(row.original.quantidade_num || 0)
      },
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'montante',
      header: 'Volume',
      enableSorting: true,
      accessorFn: (row) => {
        // Usar valor numérico original para ordenação
        return row.montante_num || 0
      },
      cell: ({ row }) => {
        // Usar formatação do useFormatters
        return formatCurrency(row.original.montante_num || 0)
      },
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    }
  ]

  // Filtrar colunas baseado na visibilidade
  const columns = computed(() => {
    if (!visibleColumns) return allColumns

    return allColumns.filter((col) => {
      // Usar type assertion para aceder às propriedades
      const column = col as TableColumn<MarketDataDisplay> & { accessorKey?: string, id?: string }
      const key = column.accessorKey || column.id
      return visibleColumns.value.includes(key as string)
    })
  })

  // Configuração de pinning para manter Ativo fixo
  const columnPinning = ref({
    left: ['codigo_negociacao']
  })

  // Obter todas as colunas disponíveis para configuração
  const getAvailableColumns = () => {
    return allColumns.map(col => ({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      id: (col as any).accessorKey || col.header,
      label: col.header,
      canHide: true
    }))
  }

  // Resetar colunas para configuração padrão
  const resetColumns = () => {
    if (!visibleColumns) return

    visibleColumns.value = [
      'codigo_negociacao',
      'tipo_tipologia',
      'cotacao',
      'variacao',
      'numero_negocios',
      'quantidade',
      'montante'
    ]
  }

  return {
    columns,
    allColumns,
    columnPinning,
    getAvailableColumns,
    resetColumns
  }
}
