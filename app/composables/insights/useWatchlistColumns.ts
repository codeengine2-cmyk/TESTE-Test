import { computed } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { WatchlistData } from '~/types/shared/WatchlistData'
import { useFormatters } from '~/composables/useFormatters'

export function useWatchlistColumns(visibleColumns: Ref<string[]>) {
  const { formatCurrency, formatNumber, formatDate, formatPercent } = useFormatters()

  // Definir todas as colunas disponíveis - usar computed para reatividade
  const allColumns = computed<TableColumn<WatchlistData>[]>(() => [
    {
      accessorKey: 'codigo_negociacao',
      header: 'Ativo',
      enableSorting: true,
      class: 'text-left',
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
      cell: ({ row }) => row.original.tipo_tipologia || '-',
      class: 'text-left',
      meta: {
        class: {
          th: 'text-left',
          td: 'text-left'
        }
      }
    },
    {
      accessorKey: 'cotacao',
      header: 'Últ. Cotação',
      enableSorting: true,
      cell: ({ row }) => row.original.cotacao ? formatCurrency(row.original.cotacao) : '0',
      class: 'text-right',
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
      cell: ({ row }) => {
        const variacao = row.original.variacao
        const formatted = variacao > 0 ? `+${formatPercent(variacao)}` : formatPercent(variacao)
        return formatted
      },
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        },
        // Adicionar flag para indicar que precisa de slot customizado
        customSlot: true
      }
    },
    {
      accessorKey: 'numero_negocios_dia',
      header: 'Nº Negócios',
      enableSorting: true,
      cell: ({ row }) => formatNumber(row.original.numero_negocios_dia || 0),
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'qtd_melhor_compra',
      header: 'Qtd Compra',
      enableSorting: true,
      cell: ({ row }) => formatNumber(row.original.qtd_melhor_compra || 0),
      class: 'text-right text-info',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-info'
        }
      }
    },
    {
      accessorKey: 'preco_compra',
      header: 'Preço Compra',
      enableSorting: true,
      cell: ({ row }) => row.original.preco_compra !== null ? formatCurrency(row.original.preco_compra) : '0',
      class: 'text-right text-info',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-info'
        }
      }
    },
    {
      accessorKey: 'qtd_melhor_venda',
      header: 'Qtd Venda',
      enableSorting: true,
      cell: ({ row }) => formatNumber(row.original.qtd_melhor_venda || 0),
      class: 'text-right text-success',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-success'
        }
      }
    },
    {
      accessorKey: 'preco_venda',
      header: 'Preço Venda',
      enableSorting: true,
      cell: ({ row }) => row.original.preco_venda !== null ? formatCurrency(row.original.preco_venda) : '0',
      class: 'text-right text-success',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-success'
        }
      }
    },
    {
      accessorKey: 'dirty_price_compra',
      header: 'Dirty Price Compra',
      enableSorting: true,
      cell: ({ row }) => row.original.dirty_price_compra !== null ? formatCurrency(row.original.dirty_price_compra) : '0',
      class: 'text-right text-info',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-info'
        }
      }
    },
    {
      accessorKey: 'yield_compra',
      header: 'Yield Compra',
      enableSorting: true,
      cell: ({ row }) => row.original.yield_compra !== null ? formatPercent(row.original.yield_compra) : '0%',
      class: 'text-right text-info',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-info'
        }
      }
    },
    {
      accessorKey: 'dirty_price_venda',
      header: 'Dirty Price Venda',
      enableSorting: true,
      cell: ({ row }) => row.original.dirty_price_venda !== null ? formatCurrency(row.original.dirty_price_venda) : '0',
      class: 'text-right text-success',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-success'
        }
      }
    },
    {
      accessorKey: 'yield_venda',
      header: 'Yield Venda',
      enableSorting: true,
      cell: ({ row }) => row.original.yield_venda !== null ? formatPercent(row.original.yield_venda) : '0%',
      class: 'text-right text-success',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right text-success'
        }
      }
    },
    {
      accessorKey: 'dias_corridos',
      header: 'Dias Corridos',
      enableSorting: true,
      cell: ({ row }) => row.original.dias_corridos !== null ? formatNumber(row.original.dias_corridos) : '0',
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'montante_dia',
      header: 'Volume',
      enableSorting: true,
      cell: ({ row }) => formatCurrency(row.original.montante_dia || 0),
      class: 'text-right',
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
      cell: ({ row }) => row.original.data_proximo_cupao ? formatDate(row.original.data_proximo_cupao) : '-',
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'data_maturidade',
      header: 'Vencimento',
      enableSorting: true,
      cell: ({ row }) => row.original.data_maturidade ? formatDate(row.original.data_maturidade) : '-',
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      id: 'maturidade_residual',
      header: 'Maturidade Residual',
      enableSorting: true,
      cell: ({ row }) => {
        if (!row.original.data_maturidade) return '-'
        const hoje = new Date()
        const vencimento = new Date(row.original.data_maturidade)
        const diffTime = vencimento.getTime() - hoje.getTime()
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

        if (diffDays <= 0) return 'Vencido'

        // Calcular anos e meses
        const anos = Math.floor(diffDays / 365)
        const mesesRestantes = Math.floor((diffDays % 365) / 30)

        if (anos > 0 && mesesRestantes > 0) {
          return `${anos} ${anos === 1 ? 'ano' : 'anos'}, ${mesesRestantes} ${mesesRestantes === 1 ? 'mês' : 'meses'}`
        } else if (anos > 0) {
          return `${anos} ${anos === 1 ? 'ano' : 'anos'}`
        } else if (mesesRestantes > 0) {
          return `${mesesRestantes} ${mesesRestantes === 1 ? 'mês' : 'meses'}`
        } else {
          const dias = diffDays
          return `${dias} ${dias === 1 ? 'dia' : 'dias'}`
        }
      },
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      id: 'vol_neg',
      header: 'Vol / Neg',
      enableSorting: true,
      cell: ({ row }) => {
        const volume = row.original.montante_dia || 0
        const negocios = row.original.numero_negocios_dia || 0
        if (negocios === 0) return '0'
        return formatCurrency(volume / negocios)
      },
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      id: 'vol_neg_3m',
      header: 'Vol / Neg 3M',
      enableSorting: true,
      cell: ({ row }) => {
        const volume = row.original.volume_3m || 0
        const negocios = row.original.negocios_3m || 0
        if (negocios === 0) return '0'
        return formatCurrency(volume / negocios)
      },
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      id: 'vol_neg_6m',
      header: 'Vol / Neg 6M',
      enableSorting: true,
      cell: ({ row }) => {
        const volume = row.original.volume_6m || 0
        const negocios = row.original.negocios_6m || 0
        if (negocios === 0) return '0'
        return formatCurrency(volume / negocios)
      },
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      id: 'vol_neg_1y',
      header: 'Vol / Neg 1Y',
      enableSorting: true,
      cell: ({ row }) => {
        const volume = row.original.volume_1y || 0
        const negocios = row.original.negocios_1y || 0
        if (negocios === 0) return '0'
        return formatCurrency(volume / negocios)
      },
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'volume_3m',
      header: 'Volume 3M',
      enableSorting: true,
      cell: ({ row }) => formatNumber(row.original.volume_3m || 0),
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'volume_6m',
      header: 'Volume 6M',
      enableSorting: true,
      cell: ({ row }) => formatNumber(row.original.volume_6m || 0),
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'volume_1y',
      header: 'Volume 1Y',
      enableSorting: true,
      cell: ({ row }) => formatNumber(row.original.volume_1y || 0),
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'negocios_3m',
      header: 'Negócios 3M',
      enableSorting: true,
      cell: ({ row }) => formatNumber(row.original.negocios_3m || 0),
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'negocios_6m',
      header: 'Negócios 6M',
      enableSorting: true,
      cell: ({ row }) => formatNumber(row.original.negocios_6m || 0),
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'negocios_1y',
      header: 'Negócios 1Y',
      enableSorting: true,
      cell: ({ row }) => formatNumber(row.original.negocios_1y || 0),
      class: 'text-right',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      id: 'actions',
      header: '',
      enableSorting: false,
      class: 'text-center w-12',
      meta: {
        class: {
          th: 'text-center w-12',
          td: 'text-center w-12'
        }
      }
    }
  ])

  // Filtrar colunas baseado na visibilidade
  const columns = computed(() => {
    return allColumns.value.filter((col) => {
      // Usar type assertion para aceder às propriedades
      const column = col as TableColumn<WatchlistData> & { accessorKey?: string, id?: string }
      const key = column.accessorKey || column.id
      return visibleColumns.value.includes(key as string)
    })
  })

  // Configuração de pinning para manter Ativo fixo
  const columnPinning = ref({
    left: ['codigo_negociacao']
  })

  return {
    columns,
    allColumns,
    columnPinning
  }
}
