import type { TableColumn } from '@nuxt/ui'
import type { TopYieldItem } from '~/composables/insights/useTopYields'
import { useFormatters } from '~/composables/useFormatters'
import { useCategoryFilters } from '~/composables/insights/useCategoryFilters'

/**
 * Composable para configuração das colunas da tabela de Top Yields
 */
export function useTopYieldsColumns(visibleColumns?: Ref<string[]>) {
  const { formatCurrency, formatPercent, formatNumber, formatDate } = useFormatters()
  const { activeCategory } = useCategoryFilters()

  // Se não for fornecido, criar um ref com todas as colunas visíveis por padrão
  if (!visibleColumns) {
    visibleColumns = ref([
      'codigo',
      'tipologia',
      'vnua',
      'dias_corridos',
      'quantidade',
      'cotacao',
      'dirty_price',
      'yield',
      'data_emissao',
      'data_vencimento'
    ])
  }

  // Header dinâmico baseado na categoria
  const vnuaHeader = computed(() => {
    switch (activeCategory.value) {
      case 'obrigacoes':
        return 'VNUA'
      case 'acoes':
      case 'fundos':
        return 'Divid.'
      default:
        return 'VNUA'
    }
  })

  // Definição de todas as colunas disponíveis - usar computed para reatividade
  const allColumns = computed<TableColumn<TopYieldItem>[]>(() => [
    {
      accessorKey: 'codigo',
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
      accessorKey: 'tipologia',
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
      accessorKey: 'vnua',
      header: vnuaHeader.value,
      enableSorting: true,
      cell: ({ row }) => formatCurrency(row.original.vnua),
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
      cell: ({ row }) => row.original.dias_corridos !== null ? formatNumber(row.original.dias_corridos) : '-',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'quantidade',
      header: 'Qtd',
      enableSorting: true,
      cell: ({ row }) => formatNumber(row.original.quantidade),
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'cotacao',
      header: 'Preço',
      enableSorting: true,
      cell: ({ row }) => formatCurrency(row.original.cotacao),
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'dirty_price',
      header: 'Dirty Price',
      enableSorting: true,
      cell: ({ row }) => row.original.dirty_price ? formatCurrency(row.original.dirty_price) : '0',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'yield',
      header: 'Yield',
      enableSorting: true,
      cell: ({ row }) => row.original.yield !== null ? formatPercent(row.original.yield) : '0%',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'data_emissao',
      header: 'Emissão',
      enableSorting: true,
      cell: ({ row }) => row.original.data_emissao ? formatDate(row.original.data_emissao) : '-',
      meta: {
        class: {
          th: 'text-right',
          td: 'text-right'
        }
      }
    },
    {
      accessorKey: 'data_vencimento',
      header: 'Vencimento',
      enableSorting: true,
      cell: ({ row }) => row.original.data_vencimento ? formatDate(row.original.data_vencimento) : '-',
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
    if (!visibleColumns) return allColumns.value

    return allColumns.value.filter((col) => {
      // Usar type assertion para aceder às propriedades
      const column = col as TableColumn<TopYieldItem> & { accessorKey?: string, id?: string }
      const key = column.accessorKey || column.id
      return visibleColumns.value.includes(key as string)
    })
  })

  // Obter todas as colunas disponíveis para configuração
  const getAvailableColumns = () => {
    return allColumns.value.map(col => ({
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
      'codigo',
      'tipologia',
      'vnua',
      'dias_corridos',
      'quantidade',
      'cotacao',
      'dirty_price',
      'yield',
      'data_emissao',
      'data_vencimento'
    ]
  }

  // Configuração de pinning para manter Ativo fixo
  const columnPinning = ref({
    left: ['codigo']
  })

  return {
    columns,
    allColumns,
    columnPinning,
    getAvailableColumns,
    resetColumns
  }
}
