import type { Ref } from 'vue'

export interface ColumnDefinition {
  id: string
  label: string
  required?: boolean
}

export interface ColumnCategory {
  name: string
  columns: ColumnDefinition[]
}

export function usePortfolioColumnFilters(visibleColumns: Ref<string[]>) {
  // Definir todas as colunas disponíveis organizadas por categoria
  // Sincronizado com usePortfolioColumns.ts
  const columnCategories: ColumnCategory[] = [
    {
      name: 'Informação Geral',
      columns: [
        { id: 'asset_info', label: 'Ativo', required: true },
        { id: 'tipo_ativo', label: 'Tipo' },
        { id: 'data_maturidade', label: 'Vencimento' },
        { id: 'valor_nominal', label: 'Valor Nominal' },
        { id: 'quantidade', label: 'Quantidade' },
        { id: 'preco_medio', label: 'Preço Médio' },
        { id: 'valor_investido', label: 'Valor Investido' },
        { id: 'moeda_codigo', label: 'Moeda' }
      ]
    },
    {
      name: 'Valores de Mercado',
      columns: [
        { id: 'cotacao_dia_anterior', label: 'Cotação Anterior' },
        { id: 'ultima_cotacao', label: 'Cotação Atual' },
        { id: 'variacao_cotacao', label: 'Var. Cotação' },
        { id: 'variacao_cotacao_pct', label: 'Var. %' },
        { id: 'vm_atual', label: 'Valor de Mercado' },
        { id: 'alocacao_pct', label: 'Alocação %' },
        { id: 'variacao_vm', label: 'Variação VM' },
        { id: 'mais_menos_valias', label: 'Potenciais Valias' },
        { id: 'vm_liquido', label: 'VM Líquido' },
        { id: 'valias_liquidas', label: 'Valias Líquidas' }
      ]
    },
    {
      name: 'Juros',
      columns: [
        { id: 'juros_corridos_brutos', label: 'Juros Brutos' },
        { id: 'juros_corridos_liquidos', label: 'Juros Líquidos' },
        { id: 'data_ultimo_cupao', label: 'Último Cupão' },
        { id: 'dias_corridos', label: 'Dias Corridos' }
      ]
    },
    {
      name: 'Comissões',
      columns: [
        { id: 'comissao_bodiva', label: 'Com. BODIVA' },
        { id: 'comissao_correctora', label: 'Com. Corretora' },
        { id: 'comissao_cevama', label: 'Com. CEVAMA' },
        { id: 'total_comissoes', label: 'Total Comissões' }
      ]
    }
  ]

  // Estado local das colunas visíveis
  const localVisibleColumns = ref<string[]>([...visibleColumns.value])

  // Busca
  const searchQuery = ref('')

  // Filtrar categorias e colunas baseado na busca
  const filteredCategories = computed(() => {
    if (!searchQuery.value) return columnCategories

    const query = searchQuery.value.toLowerCase()

    return columnCategories
      .map(category => ({
        ...category,
        columns: category.columns.filter(col =>
          col.label.toLowerCase().includes(query)
        )
      }))
      .filter(category => category.columns.length > 0)
  })

  // Verificar se uma coluna está visível
  const isColumnVisible = (columnId: string): boolean => {
    return localVisibleColumns.value.includes(columnId)
  }

  // Toggle de uma coluna
  const toggleColumn = (columnId: string, required: boolean = false): void => {
    if (required) return // Não permitir desabilitar colunas obrigatórias

    const index = localVisibleColumns.value.indexOf(columnId)
    if (index > -1) {
      localVisibleColumns.value.splice(index, 1)
    } else {
      localVisibleColumns.value.push(columnId)
    }
  }

  // Selecionar todas as colunas
  const selectAll = (): void => {
    const allColumns = columnCategories.flatMap(cat => cat.columns.map(col => col.id))
    localVisibleColumns.value = [...allColumns]
  }

  // Desselecionar todas (exceto obrigatórias)
  const deselectAll = (): void => {
    const requiredColumns = columnCategories
      .flatMap(cat => cat.columns)
      .filter(col => col.required)
      .map(col => col.id)

    localVisibleColumns.value = [...requiredColumns]
  }

  // Resetar para padrão
  const resetToDefault = (): void => {
    const defaultColumns = [
      'asset_info',
      'tipo_ativo',
      'dias_corridos',
      'alocacao_pct',
      'quantidade',
      'preco_medio',
      'ultima_cotacao',
      'moeda_codigo',
      'valor_investido',
      'vm_atual',
      'variacao_vm',
      'mais_menos_valias',
      'vm_liquido',
      'valias_liquidas'
    ]

    localVisibleColumns.value = [...defaultColumns]
  }

  // Contador de colunas visíveis
  const visibleCount = computed(() => localVisibleColumns.value.length)
  const totalCount = computed(() => columnCategories.flatMap(cat => cat.columns).length)

  // Obter as colunas selecionadas
  const getSelectedColumns = (): string[] => {
    return [...localVisibleColumns.value]
  }

  return {
    columnCategories,
    localVisibleColumns,
    searchQuery,
    filteredCategories,
    isColumnVisible,
    toggleColumn,
    selectAll,
    deselectAll,
    resetToDefault,
    visibleCount,
    totalCount,
    getSelectedColumns
  }
}
