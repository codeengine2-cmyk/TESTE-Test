import { h, computed } from 'vue'
import type { Ref } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { TransactionDetail } from '~/types/shared/Transaction'
import { useFormatters } from '~/composables/useFormatters'

export const useTransactionsColumns = (
  visibleColumns: Ref<string[]>,
  isGestor: Ref<boolean>,
  userName: Ref<string | undefined>
) => {
  const { formatCurrency, formatDate } = useFormatters()

  // Formatação de porcentagem local para manter consistência com o original (ou usar useFormatters se preferir)
  // O original usava uma lógica específica para decimais. Vamos adaptar para usar useFormatters mas mantendo o estilo se possível,
  // ou simplesmente usar o formatPercent do useFormatters que é padronizado.
  // O useFormatters divide por 100. O original assume que o valor já está na escala correta (ex: 5.5 para 5.5%).
  // Vamos usar uma função local que se comporta como a original para evitar mudanças visuais drásticas,
  // mas usando Intl como base se possível.
  const formatPercentage = (value: number | null): string => {
    if (value === null || value === undefined) return '0%'
    const hasDecimals = value % 1 !== 0
    if (hasDecimals) {
      return `${value.toFixed(2).replace('.', ',')}%`
    }
    return `${value}%`
  }

  // Função para formatar valores monetários, retornando "0" para valores nulos
  const formatCurrencyOrZero = (value: number | null): string => {
    if (value === null || value === undefined) return '0'
    return formatCurrency(value)
  }

  const columns = computed<TableColumn<TransactionDetail>[]>(() => {
    const cols: TableColumn<TransactionDetail>[] = [
      {
        accessorKey: 'conta_custodia',
        header: 'Conta',
        enableSorting: true,
        cell: ({ row }) => {
          return h('div', { class: 'flex flex-col min-w-[120px]' }, [
            h('span', { class: 'text-[13px] sm:text-md font-medium whitespace-nowrap' }, row.getValue('conta_custodia')),
            h('span', { class: 'text-[10px] sm:text-xs text-gray-500 whitespace-nowrap' }, row.original.correctora)
          ])
        },
        meta: {
          class: {
            th: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'data_liquidacao',
        header: 'Data Liquidação',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'whitespace-nowrap' }, formatDate(row.getValue('data_liquidacao'))),
        meta: {
          class: {
            th: 'whitespace-nowrap text-right',
            td: 'whitespace-nowrap text-right'
          }
        }
      },
      {
        accessorKey: 'tipo_transacao',
        header: 'Tipo',
        enableSorting: true,
        meta: {
          class: {
            th: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'codigo_negociacao',
        header: 'Código',
        enableSorting: true,
        cell: ({ row }) => {
          return h('div', { class: 'flex flex-col min-w-[150px]' }, [
            h('span', { class: 'text-[13px] sm:text-md font-medium' }, row.getValue('codigo_negociacao')),
            h('span', { class: 'text-[10px] sm:text-xs text-gray-500 truncate' }, row.original.nome_ativo)
          ])
        },
        meta: {
          class: {
            th: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'isin',
        header: 'ISIN',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'whitespace-nowrap' }, row.getValue('isin') || '—'),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'tipo_ativo',
        header: 'Tipo Ativo',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'whitespace-nowrap' }, row.getValue('tipo_ativo')),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'sector',
        header: 'Setor',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'whitespace-nowrap' }, row.getValue('sector') || '—'),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'mercado',
        header: 'Mercado',
        enableSorting: true,
        meta: {
          class: {
            th: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'moeda_codigo',
        header: 'Moeda',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'whitespace-nowrap' }, row.getValue('moeda_codigo') || '—'),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'moeda_nome',
        header: 'Nome Moeda',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'whitespace-nowrap' }, row.getValue('moeda_nome') || '—'),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'quantidade',
        header: 'Quantidade',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('quantidade'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'preco',
        header: 'Preço',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('preco'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'preco_medio',
        header: 'Preço Médio',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('preco_medio'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'custo_compra',
        header: 'Custo Compra',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('custo_compra'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'preco_medio_dirty',
        header: 'Average Dirty Price',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('preco_medio_dirty'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'custo_compra_dirty',
        header: 'Acquisition Dirty Cost',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('custo_compra_dirty'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'margem_venda',
        header: 'Margem de Venda',
        enableSorting: true,
        cell: ({ row }) => {
          const value = row.getValue('margem_venda') as number | null
          return h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(value))
        },
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'lucros_realizados',
        header: 'Lucros Realizados',
        enableSorting: true,
        cell: ({ row }) => {
          const value = row.getValue('lucros_realizados') as number | null
          return h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(value))
        },
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'valor_nominal',
        header: 'Valor Nominal',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('valor_nominal'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'taxa_cupao',
        header: 'Taxa Cupão',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatPercentage(row.getValue('taxa_cupao'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'juros_corridos_brutos',
        header: 'Juros Brutos',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('juros_corridos_brutos'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'iac',
        header: 'IAC',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('iac'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'juros_corridos_liquidos',
        header: 'Juros Líquidos',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('juros_corridos_liquidos'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'comissao_correctora',
        header: 'Com. Corretora',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('comissao_correctora'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'comissao_cevama',
        header: 'Com. CEVAMA',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('comissao_cevama'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'comissao_bodiva',
        header: 'Com. BODIVA',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('comissao_bodiva'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'iva',
        header: 'IVA',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('iva'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'total_movimentar',
        header: 'Total',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'text-[13px] sm:text-md font-medium text-right block whitespace-nowrap' }, formatCurrencyOrZero(row.getValue('total_movimentar'))),
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      },
      {
        accessorKey: 'data_emissao',
        header: 'Emissão',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'whitespace-nowrap' }, formatDate(row.getValue('data_emissao'))),
        meta: {
          class: {
            th: 'whitespace-nowrap text-right',
            td: 'whitespace-nowrap text-right'
          }
        }
      },
      {
        accessorKey: 'data_maturidade',
        header: 'Vencimento',
        enableSorting: true,
        cell: ({ row }) => h('span', { class: 'whitespace-nowrap' }, formatDate(row.getValue('data_maturidade'))),
        meta: {
          class: {
            th: 'whitespace-nowrap text-right',
            td: 'whitespace-nowrap text-right'
          }
        }
      },
      {
        id: 'actions',
        meta: {
          class: {
            th: 'w-[50px]'
          }
        }
      }
    ]

    // Adicionar coluna de Cliente se for gestor
    if (isGestor.value) {
      cols.unshift({
        accessorKey: 'cliente_nome',
        header: 'Cliente',
        enableSorting: true,
        cell: ({ row }) => {
          const clienteName = row.getValue('cliente_nome') as string | null
          const displayName = clienteName || userName.value || '—'
          return h('span', { class: 'whitespace-nowrap font-medium' }, displayName)
        },
        sortingFn: (rowA, rowB, columnId) => {
          const a = rowA.getValue(columnId) as string | null
          const b = rowB.getValue(columnId) as string | null

          // Se ambos são nulos, são iguais
          if (!a && !b) return 0
          // Se A é nulo, vai para o final (é maior)
          if (!a) return 1
          // Se B é nulo, vai para o final (A é menor)
          if (!b) return -1

          // Comparação alfabética normal (case insensitive)
          return a.toLowerCase().localeCompare(b.toLowerCase(), 'pt-PT')
        },
        meta: {
          class: {
            th: 'whitespace-nowrap',
            td: 'whitespace-nowrap'
          }
        }
      })
    }

    // Filtrar colunas visíveis
    return cols.filter((col) => {
      // Actions sempre visível
      if (col.id === 'actions') return true
      // Cliente depende da lógica acima, mas também do filtro visível
      if ('accessorKey' in col && col.accessorKey === 'cliente_nome') return visibleColumns.value.includes('cliente_nome')

      const key = 'accessorKey' in col ? col.accessorKey : col.id
      return visibleColumns.value.includes(key as string)
    })
  })

  return {
    columns
  }
}
