import { ref, computed } from 'vue'

// Definição das categorias e suas tipologias baseadas nos nomes da base de dados
export const CATEGORY_FILTERS = {
  obrigacoes: [
    'Obrigações Corporativas', // id: 3
    'OT-ME', // id: 4
    'OT-NR', // id: 5
    'OT-TV', // id: 6
    'OT-TX', // id: 7
    'BT', // id: 9
    'Fraccionado' // id: 10
  ],
  acoes: [
    'Acção' // id: 1
  ],
  fundos: [
    'Fundo (OIC)' // id: 2
  ],
  watchlist: [] // Watchlist não filtra por tipologia
} as const

export type CategoryType = keyof typeof CATEGORY_FILTERS

// Estado global da categoria ativa (partilhado entre todos os componentes)
const globalActiveCategory = ref<CategoryType>('obrigacoes')

/**
 * Composable para gerir filtros de categoria nas tabelas de insights
 */
export function useCategoryFilters() {
  // Usar o estado global
  const activeCategory = globalActiveCategory

  // Tipologias permitidas para a categoria ativa
  const allowedTipologias = computed((): readonly string[] => {
    return CATEGORY_FILTERS[activeCategory.value] || []
  })

  /**
   * Verifica se uma tipologia está permitida na categoria ativa
   */
  const isTipologiaAllowed = (tipologia: string | null | undefined): boolean => {
    if (!tipologia) return false
    return allowedTipologias.value.includes(tipologia)
  }

  /**
   * Filtra uma lista de itens baseado na tipologia
   */
  const filterByCategory = <T extends { tipologia?: string, Tipologia_do_Título?: string, tipo_tipologia?: string }>(
    items: T[]
  ): T[] => {
    return items.filter((item) => {
      // Verificar diferentes campos de tipologia dependendo do tipo de dados
      const tipologia = item.tipologia || item.Tipologia_do_Título || item.tipo_tipologia
      return isTipologiaAllowed(tipologia)
    })
  }

  /**
   * Atualiza a categoria ativa
   */
  const setActiveCategory = (category: CategoryType) => {
    globalActiveCategory.value = category
  }

  return {
    activeCategory,
    allowedTipologias,
    isTipologiaAllowed,
    filterByCategory,
    setActiveCategory
  }
}
