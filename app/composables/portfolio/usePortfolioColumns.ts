import { h, computed } from 'vue'
import type { Ref } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { PortfolioItem } from '~/types/shared/PortfolioItem'

export const usePortfolioColumns = (
  viewMode: Ref<'client_account' | 'account' | 'aggregated'>,
  userProfile: { isGestor: boolean, userName: string }
) => {
  const { formatCurrency, formatPercent, formatNumber } = useFormatters()

  const nullSafeSort = (rowA: unknown, rowB: unknown, columnId: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const a = (rowA as any).getValue(columnId)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const b = (rowB as any).getValue(columnId)
    if (a === null && b === null) return 0
    if (a === null) return 1
    if (b === null) return -1
    return a < b ? -1 : a > b ? 1 : 0
  }

  const columns = computed<TableColumn<PortfolioItem>[]>(() => {
    const cols: TableColumn<PortfolioItem>[] = [
      // 1. Ativo
      {
        id: 'asset_info',
        header: 'Ativo',
        enableSorting: true,
        sortingFn: nullSafeSort,
        accessorFn: row => row.nome_ativo // Permite ordenação pelo nome do ativo
        // Cell rendering será feito via slot #asset_info-cell no template
      },
      // 2. Tipo
      {
        accessorKey: 'tipo_ativo',
        header: 'Tipo',
        enableSorting: true,
        sortingFn: nullSafeSort
      },
      // 3. Dias Corridos
      {
        accessorKey: 'dias_corridos',
        header: 'Dias Corridos',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => {
          const value = row.getValue('dias_corridos')
          return h('div', { class: 'text-right' }, value !== null && value !== undefined ? String(value) : '0')
        }
      },
      // 4. Alocação %
      {
        accessorKey: 'alocacao_pct',
        header: 'Alocação %',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => h('div', { class: 'text-right' }, formatPercent(row.getValue('alocacao_pct')))
      },
      // 5. Quantidade
      {
        accessorKey: 'quantidade',
        header: 'Quantidade',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => {
          return h('div', { class: 'text-right' }, formatNumber(row.getValue('quantidade')))
        }
      },
      // 6. Preço Médio
      {
        accessorKey: 'preco_medio',
        header: 'Preço Médio',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => {
          return h('div', { class: 'text-right' }, formatCurrency(row.getValue('preco_medio')))
        }
      },
      // 7. Cotação Dia Anterior
      {
        accessorKey: 'cotacao_dia_anterior',
        header: 'Cotação Anterior',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => {
          return h('div', { class: 'text-right' }, formatCurrency(row.getValue('cotacao_dia_anterior')))
        }
      },
      // 8. Cotação Atual
      {
        accessorKey: 'ultima_cotacao',
        header: 'Cotação',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => {
          return h('div', { class: 'text-right' }, formatCurrency(row.getValue('ultima_cotacao')))
        }
      },
      // 9. Variação Cotação (valor absoluto)
      {
        accessorKey: 'variacao_cotacao',
        header: 'Var. Cotação',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => {
          return h('div', { class: 'text-right' }, h('span', { class: useFormatters().getValueColor(row.getValue('variacao_cotacao')) }, formatCurrency(row.getValue('variacao_cotacao'))))
        }
      },
      // 10. Variação Cotação %
      {
        accessorKey: 'variacao_cotacao_pct',
        header: 'Var. %',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => {
          return h('div', { class: 'text-right' }, h('span', { class: useFormatters().getValueColor(row.getValue('variacao_cotacao_pct')) }, formatPercent(row.getValue('variacao_cotacao_pct'))))
        }
      },
      // 11. Moeda
      {
        accessorKey: 'moeda_codigo',
        header: 'Moeda',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => {
          const value = row.getValue('moeda_codigo')
          return h('div', { class: 'text-center' }, value !== null && value !== undefined ? String(value) : '—')
        }
      },
      // 9. Valor Investido
      {
        accessorKey: 'valor_investido',
        header: 'Valor Investido',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, formatCurrency(row.getValue('valor_investido'))),
        aggregatedCell: ({ getValue }) => {
          return h('div', { class: 'text-right' }, h('span', { class: 'font-bold text-gray-900 dark:text-white' }, formatCurrency(getValue() as number)))
        }
      },
      // 9. Valor de Mercado
      {
        accessorKey: 'vm_atual',
        header: 'Valor de Mercado',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, formatCurrency(row.getValue('vm_atual'))),
        aggregatedCell: ({ getValue }) => {
          return h('div', { class: 'text-right' }, h('span', { class: 'font-bold text-gray-900 dark:text-white' }, formatCurrency(getValue() as number)))
        }
      },
      // 10. Variação VM
      {
        accessorKey: 'variacao_vm',
        header: 'Variação VM',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, h('span', { class: useFormatters().getValueColor(row.getValue('variacao_vm')) }, formatCurrency(row.getValue('variacao_vm')))),
        aggregatedCell: ({ getValue }) => {
          const value = getValue() as number
          return h('div', { class: 'text-right' }, h('span', { class: `font-bold ${useFormatters().getValueColor(value)}` }, formatCurrency(value)))
        }
      },
      // 11. Valias Potenciais
      {
        accessorKey: 'mais_menos_valias',
        header: 'Valias Potenciais',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, h('span', { class: useFormatters().getValueColor(row.getValue('mais_menos_valias')) }, formatCurrency(row.getValue('mais_menos_valias')))),
        aggregatedCell: ({ getValue }) => {
          const value = getValue() as number
          return h('div', { class: 'text-right' }, h('span', { class: `font-bold ${useFormatters().getValueColor(value)}` }, formatCurrency(value)))
        }
      },
      // 12. VM Líquido
      {
        accessorKey: 'vm_liquido',
        header: 'VM Líquido',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, formatCurrency(row.getValue('vm_liquido'))),
        aggregatedCell: ({ getValue }) => {
          return h('div', { class: 'text-right' }, h('span', { class: 'font-bold text-gray-900 dark:text-white' }, formatCurrency(getValue() as number)))
        }
      },
      // 13. Valias Líquidas
      {
        accessorKey: 'valias_liquidas',
        header: 'Valias Líquidas',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, h('span', { class: useFormatters().getValueColor(row.getValue('valias_liquidas')) }, formatCurrency(row.getValue('valias_liquidas')))),
        aggregatedCell: ({ getValue }) => {
          const value = getValue() as number
          return h('div', { class: 'text-right' }, h('span', { class: `font-bold ${useFormatters().getValueColor(value)}` }, formatCurrency(value)))
        }
      },
      // Colunas de Agrupamento (ocultas visualmente mas necessárias para agrupamento)
      {
        accessorKey: 'conta_custodia',
        header: 'Conta',
        enableSorting: true,
        enableGrouping: true,
        sortingFn: nullSafeSort
      },
      {
        accessorKey: 'cliente_nome',
        header: 'Cliente',
        enableSorting: true,
        enableGrouping: true,
        sortingFn: nullSafeSort
      },
      {
        accessorKey: 'correctora',
        header: 'Corretora',
        enableSorting: true,
        enableGrouping: true,
        sortingFn: nullSafeSort
      },
      {
        accessorKey: 'conta_custodia_id',
        header: 'Conta ID',
        enableSorting: true,
        enableGrouping: true,
        sortingFn: nullSafeSort
      },
      // Colunas adicionais (não visíveis por padrão)
      {
        accessorKey: 'juros_corridos_brutos',
        header: 'Juros Brutos',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, formatCurrency(row.getValue('juros_corridos_brutos'))),
        aggregatedCell: ({ getValue }) => {
          return h('div', { class: 'text-right' }, h('span', { class: 'font-bold text-gray-900 dark:text-white' }, formatCurrency(getValue() as number)))
        }
      },
      {
        accessorKey: 'juros_corridos_liquidos',
        header: 'Juros Líquidos',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, formatCurrency(row.getValue('juros_corridos_liquidos'))),
        aggregatedCell: ({ getValue }) => {
          return h('div', { class: 'text-right' }, h('span', { class: 'font-bold text-gray-900 dark:text-white' }, formatCurrency(getValue() as number)))
        }
      },
      {
        accessorKey: 'comissao_bodiva',
        header: 'Com. BODIVA',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, formatCurrency(row.getValue('comissao_bodiva'))),
        aggregatedCell: ({ getValue }) => {
          return h('div', { class: 'text-right' }, h('span', { class: 'font-bold text-gray-900 dark:text-white' }, formatCurrency(getValue() as number)))
        }
      },
      {
        accessorKey: 'comissao_correctora',
        header: 'Com. Corretora',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, formatCurrency(row.getValue('comissao_correctora'))),
        aggregatedCell: ({ getValue }) => {
          return h('div', { class: 'text-right' }, h('span', { class: 'font-bold text-gray-900 dark:text-white' }, formatCurrency(getValue() as number)))
        }
      },
      {
        accessorKey: 'comissao_cevama',
        header: 'Com. CEVAMA',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, formatCurrency(row.getValue('comissao_cevama'))),
        aggregatedCell: ({ getValue }) => {
          return h('div', { class: 'text-right' }, h('span', { class: 'font-bold text-gray-900 dark:text-white' }, formatCurrency(getValue() as number)))
        }
      },
      {
        accessorKey: 'total_comissoes',
        header: 'Total Comissões',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, formatCurrency(row.getValue('total_comissoes'))),
        aggregatedCell: ({ getValue }) => {
          return h('div', { class: 'text-right' }, h('span', { class: 'font-bold text-gray-900 dark:text-white' }, formatCurrency(getValue() as number)))
        }
      },
      {
        accessorKey: 'data_maturidade',
        header: 'Vencimento',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => {
          return h('div', { class: 'text-right' }, useFormatters().formatDate(row.getValue('data_maturidade')))
        }
      },
      {
        accessorKey: 'valor_nominal',
        header: 'Valor Nominal',
        enableSorting: true,
        sortingFn: nullSafeSort,
        aggregationFn: 'sum',
        cell: ({ row }) => h('div', { class: 'text-right' }, formatCurrency(row.getValue('valor_nominal'))),
        aggregatedCell: ({ getValue }) => {
          return h('div', { class: 'text-right' }, h('span', { class: 'font-bold text-gray-900 dark:text-white' }, formatCurrency(getValue() as number)))
        }
      },
      {
        accessorKey: 'data_ultimo_cupao',
        header: 'Último Cupão',
        enableSorting: true,
        sortingFn: nullSafeSort,
        cell: ({ row }) => {
          return h('div', { class: 'text-right' }, useFormatters().formatDate(row.getValue('data_ultimo_cupao')))
        }
      }
    ]

    // Filtrar colunas redundantes
    // IMPORTANTE: NÃO podemos filtrar as colunas de agrupamento (cliente_nome, conta_custodia_id)
    // porque o TanStack Table precisa delas para o agrupamento funcionar!
    // O groupedColumnMode: 'remove' já cuida de ocultá-las visualmente.

    // Se estivermos em modo 'aggregated', removemos TODAS as colunas de agrupamento
    if (viewMode.value === 'aggregated') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return cols.filter(col => !['conta_custodia', 'cliente_nome', 'correctora', 'conta_custodia_id'].includes((col as any).accessorKey))
    }

    // Modo "Por Cliente": agrupa por cliente_nome, correctora e conta_custodia_id
    // Mantemos essas três colunas, removemos apenas conta_custodia
    if (viewMode.value === 'client_account') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return cols.filter(col => !['conta_custodia'].includes((col as any).accessorKey))
    }

    // Modo "Por Conta": agrupa por correctora e conta_custodia_id
    // Mantemos essas duas colunas, removemos conta_custodia e cliente_nome
    if (viewMode.value === 'account') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return cols.filter(col => !['conta_custodia', 'cliente_nome'].includes((col as any).accessorKey))
    }

    return cols
  })

  // Funções auxiliares para renderização de grupos
  const getRowIndentation = (depth: number) => `${depth * 1}rem` // 1rem por nível (reduzido de 1.5rem)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getGroupLabel = (row: any) => {
    // Nível 1 (em Por Cliente): Cliente
    if (row.groupingColumnId === 'cliente_nome') {
      const clienteNome = row.original.cliente_nome
      return !clienteNome || (userProfile.isGestor && clienteNome === userProfile.userName)
        ? 'Minhas Contas'
        : clienteNome
    }

    // Nível 2 (em Por Cliente) ou Nível 1 (em Por Conta): Corretora
    if (row.groupingColumnId === 'correctora') {
      return row.original.correctora || 'Sem Corretora'
    }

    // Nível 3 (em Por Cliente) ou Nível 2 (em Por Conta): Conta
    if (row.groupingColumnId === 'conta_custodia_id') {
      return row.original.conta_custodia || 'N/A'
    }

    return ''
  }

  const getGroupSubLabel = () => {
    // Sem sublabel - cada nível tem seu próprio grupo
    return ''
  }

  const columnPinning = ref({
    left: ['asset_info']
  })

  return {
    columns,
    columnPinning,
    getRowIndentation,
    getGroupLabel,
    getGroupSubLabel
  }
}
