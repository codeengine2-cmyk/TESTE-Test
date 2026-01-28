import { computed } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { OrderBookDisplay } from '~/types/shared/OrderBook'
import { useFormatters } from '~/composables/useFormatters'
import { useCategoryFilters } from '~/composables/insights/useCategoryFilters'

export function useOrderBookColumns(visibleColumns: Ref<string[]>) {
  const { formatCurrency, formatNumber, formatDate, formatPercent } = useFormatters()
  const { activeCategory } = useCategoryFilters()

  // Header dinâmico baseado na categoria
  const vnuaHeader = computed(() => {
    switch (activeCategory.value) {
      case 'obrigacoes':
        return 'VNUA'
      case 'acoes':
        return 'Divid.'
      case 'fundos':
        return 'VNUA'
      default:
        return 'VNUA / Divid.'
    }
  })

  // Definir todas as colunas disponíveis (sem Data) - usar computed para reatividade
  const allColumns = computed<TableColumn<OrderBookDisplay>[]>(() => [
    {
      accessorKey: 'Código_de_Negociação',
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
      accessorKey: 'ISIN',
      header: 'ISIN',
      enableSorting: true,
      meta: {
        class: {
          th: 'text-left',
          td: 'text-left'
        }
      }
    },
    {
      accessorKey: 'Tipologia_do_Título',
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
      accessorKey: 'VNUA_/_Dividendos',
      header: vnuaHeader.value,
      enableSorting: true,
      cell: ({ row }) => row.original['VNUA_/_Dividendos'] ? formatCurrency(row.original['VNUA_/_Dividendos']) : '0',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'Taxa_de_Cupão_(%)',
      header: 'Cupão(%)',
      enableSorting: true,
      cell: ({ row }) => {
        const taxa = row.original['Taxa_de_Cupão_(%)']
        if (taxa === null || taxa === undefined) return 'N/A'
        // Multiplicar por 100 para mostrar como percentagem (ex: 0.21 → 21%)
        return formatPercent(taxa * 100)
      },
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'dias_corridos',
      header: 'Dias Corridos',
      enableSorting: true,
      cell: ({ row }) => row.original['dias_corridos'] !== null ? formatNumber(row.original['dias_corridos']) : '-',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'Última_Cotação',
      header: 'Últ. Cotação',
      enableSorting: true,
      cell: ({ row }) => row.original['Última_Cotação'] ? formatCurrency(row.original['Última_Cotação']) : '0',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'Quantidade_Compra',
      header: 'Qtd Compra',
      enableSorting: true,
      cell: ({ row }) => row.original['Quantidade_Compra'] !== null ? formatNumber(row.original['Quantidade_Compra']) : '0',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-info'
        }
      }
    },
    {
      accessorKey: 'Preço_Compra',
      header: 'Preço Compra',
      enableSorting: true,
      cell: ({ row }) => row.original['Preço_Compra'] !== null ? formatCurrency(row.original['Preço_Compra']) : '0',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-info'
        }
      }
    },
    {
      accessorKey: 'dirty_price_compra',
      header: 'Dirty Price Compra',
      enableSorting: true,
      cell: ({ row }) => row.original['dirty_price_compra'] !== null ? formatCurrency(row.original['dirty_price_compra']) : '-',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-info'
        }
      }
    },
    {
      accessorKey: 'Yield_Compra',
      header: 'Yield Compra',
      enableSorting: true,
      cell: ({ row }) => row.original['Yield_Compra'] !== null ? formatPercent(row.original['Yield_Compra']) : '0%',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-info'
        }
      }
    },
    {
      accessorKey: 'total_compra',
      header: 'Total Compra',
      enableSorting: true,
      sortUndefined: 1, // Coloca valores undefined/null no final
      accessorFn: row => row.total_compra ?? 0, // Converte null para 0 para ordenação
      cell: ({ row }) => row.original.total_compra ? formatCurrency(row.original.total_compra) : '0',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-info'
        }
      }
    },
    {
      accessorKey: 'Quantidade_Venda',
      header: 'Qtd Venda',
      enableSorting: true,
      cell: ({ row }) => row.original['Quantidade_Venda'] !== null ? formatNumber(row.original['Quantidade_Venda']) : '0',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-success'
        }
      }
    },
    {
      accessorKey: 'Preço_Venda',
      header: 'Preço Venda',
      enableSorting: true,
      cell: ({ row }) => row.original['Preço_Venda'] !== null ? formatCurrency(row.original['Preço_Venda']) : '0',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-success'
        }
      }
    },
    {
      accessorKey: 'dirty_price_venda',
      header: 'Dirty Price Venda',
      enableSorting: true,
      cell: ({ row }) => row.original['dirty_price_venda'] !== null ? formatCurrency(row.original['dirty_price_venda']) : '-',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-success'
        }
      }
    },
    {
      accessorKey: 'Yield_Venda',
      header: 'Yield Venda',
      enableSorting: true,
      cell: ({ row }) => row.original['Yield_Venda'] !== null ? formatPercent(row.original['Yield_Venda']) : '0%',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-success'
        }
      }
    },
    {
      accessorKey: 'total_venda',
      header: 'Total Venda',
      enableSorting: true,
      sortUndefined: 1, // Coloca valores undefined/null no final
      accessorFn: row => row.total_venda ?? 0, // Converte null para 0 para ordenação
      cell: ({ row }) => row.original.total_venda ? formatCurrency(row.original.total_venda) : '0',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-success'
        }
      }
    },
    {
      accessorKey: 'spread',
      header: 'Spread',
      enableSorting: true,
      cell: ({ row }) => row.original.spread ? formatCurrency(row.original.spread) : '0',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'spread_percentual',
      header: 'Spread(%)',
      enableSorting: true,
      cell: ({ row }) => row.original.spread_percentual ? formatPercent(row.original.spread_percentual) : '0%',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'juros_corridos',
      header: 'Juros Corridos',
      enableSorting: true,
      cell: ({ row }) => row.original['juros_corridos'] !== null ? formatCurrency(row.original['juros_corridos']) : '-',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'data_ultimo_cupao',
      header: 'Último Cupão',
      enableSorting: true,
      cell: ({ row }) => row.original['data_ultimo_cupao'] ? formatDate(row.original['data_ultimo_cupao']) : '-',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'data_proximo_cupao',
      header: 'Próximo Cupão',
      enableSorting: true,
      cell: ({ row }) => row.original['data_proximo_cupao'] ? formatDate(row.original['data_proximo_cupao']) : '-',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'Data_de_Emissão',
      header: 'Emissão',
      enableSorting: true,
      cell: ({ row }) => row.original['Data_de_Emissão'] ? formatDate(row.original['Data_de_Emissão']) : 'N/A',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'Data_de_Vencimento',
      header: 'Vencimento',
      enableSorting: true,
      cell: ({ row }) => row.original['Data_de_Vencimento'] ? formatDate(row.original['Data_de_Vencimento']) : 'N/A',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    }
  ])

  // Filtrar colunas baseado na visibilidade
  const columns = computed(() => {
    return allColumns.value.filter((col) => {
      // Usar type assertion para aceder às propriedades
      const column = col as TableColumn<OrderBookDisplay> & { accessorKey?: string, id?: string }
      const key = column.accessorKey || column.id
      return visibleColumns.value.includes(key as string)
    })
  })

  // Configuração de pinning para manter Ativo fixo
  const columnPinning = ref({
    left: ['Código_de_Negociação']
  })

  return {
    columns,
    allColumns,
    columnPinning
  }
}
