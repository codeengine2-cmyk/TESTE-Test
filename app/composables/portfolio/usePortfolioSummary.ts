import { storeToRefs } from 'pinia'
import { usePortfolioStore } from '~/stores/portfolio'
import type { Database } from '~/types/database.types'

export interface PortfolioSummary {
  variacao_dia: number
  valor_investido: number
  valor_mercado: number
  mais_valias_potenciais: number
  valor_mercado_liquido: number
  mais_valias_liquidas: number
  total_ativos: number
  perc_variacao_dia: number
  perc_retorno_total: number
  perc_retorno_liquido: number
  perc_liquido_sobre_mercado: number
  crescimento_por_segundo: number
  // Rendimentos realizados
  juros_recebidos: number
  dividendos_recebidos: number
  // Lucros de vendas
  lucros_liquidos: number
  lucro_total: number
}

export const usePortfolioSummary = () => {
  const portfolioStore = usePortfolioStore()
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const supabase = useSupabaseClient<Database>()
  const { displayPortfolio, loading, exchangeRates, ratesLoading, historicalRendiments } = storeToRefs(portfolioStore)

  /**
   * Converte um valor para AOA baseado no código da moeda
   */
  const convertToAOA = (value: number, moedaCodigo: string | null): number => {
    // Se já é AOA ou não tem moeda, não converte
    if (!moedaCodigo || moedaCodigo === 'AOA') {
      return value
    }

    // Se temos a taxa no store, multiplica
    const rate = exchangeRates.value[moedaCodigo]
    if (rate) {
      return value * rate
    }

    // Se não temos taxa, retorna o valor original (fallback)
    return value
  }

  const summary = computed<PortfolioSummary>(() => {
    const initialSums = {
      variacao_dia: 0,
      valor_investido: 0,
      valor_mercado: 0,
      mais_valias_potenciais: 0,
      valor_mercado_liquido: 0,
      mais_valias_liquidas: 0,
      total_ativos: 0,
      crescimento_por_segundo: 0,
      // Rendimentos realizados
      juros_recebidos: 0,
      dividendos_recebidos: 0,
      // Lucros de vendas
      lucros_liquidos: 0,
      lucro_total: 0
    }

    if (!displayPortfolio.value || displayPortfolio.value.length === 0) {
      return {
        ...initialSums,
        perc_variacao_dia: 0,
        perc_retorno_total: 0,
        perc_retorno_liquido: 0,
        perc_liquido_sobre_mercado: 0
      }
    }

    // Usar um Set para contar ativos únicos (baseado no ativo_id)
    const uniqueAssets = new Set(displayPortfolio.value.map(item => item.ativo_id))

    // Tipo auxiliar para o acumulador (sem as porcentagens)
    type PortfolioSums = Omit<PortfolioSummary, 'perc_variacao_dia' | 'perc_retorno_total' | 'perc_retorno_liquido' | 'perc_liquido_sobre_mercado'>

    const sums = displayPortfolio.value.reduce<PortfolioSums>((acc, item) => {
      const moeda = item.moeda_codigo

      return {
        variacao_dia: acc.variacao_dia + convertToAOA(item.variacao_vm || 0, moeda),
        valor_investido: acc.valor_investido + convertToAOA(item.valor_investido || 0, moeda),
        valor_mercado: acc.valor_mercado + convertToAOA(item.vm_atual || 0, moeda),
        mais_valias_potenciais: acc.mais_valias_potenciais + convertToAOA(item.mais_menos_valias || 0, moeda),
        valor_mercado_liquido: acc.valor_mercado_liquido + convertToAOA(item.vm_liquido || 0, moeda),
        mais_valias_liquidas: acc.mais_valias_liquidas + convertToAOA(item.valias_liquidas || 0, moeda),
        total_ativos: uniqueAssets.size,
        crescimento_por_segundo: acc.crescimento_por_segundo + convertToAOA(item.juros_corridos_brutos_seg || 0, moeda),
        // Rendimentos realizados - usar os totais históricos (incluindo ativos com quantidade = 0)
        juros_recebidos: historicalRendiments.value.juros_recebidos,
        dividendos_recebidos: historicalRendiments.value.dividendos_recebidos,
        // Lucros de vendas - usar os totais históricos
        lucros_liquidos: historicalRendiments.value.lucros_liquidos,
        lucro_total: historicalRendiments.value.lucro_total
      }
    }, {
      ...initialSums,
      total_ativos: uniqueAssets.size,
      // Inicializar com os valores históricos totais
      juros_recebidos: historicalRendiments.value.juros_recebidos,
      dividendos_recebidos: historicalRendiments.value.dividendos_recebidos,
      lucros_liquidos: historicalRendiments.value.lucros_liquidos,
      lucro_total: historicalRendiments.value.lucro_total
    })

    // Cálculos de Porcentagem
    const prevMarketValue = sums.valor_mercado - sums.variacao_dia
    const perc_variacao_dia = prevMarketValue !== 0 ? (sums.variacao_dia / prevMarketValue) : 0

    const perc_retorno_total = sums.valor_investido !== 0 ? (sums.mais_valias_potenciais / sums.valor_investido) : 0

    const perc_retorno_liquido = sums.valor_investido !== 0 ? (sums.mais_valias_liquidas / sums.valor_investido) : 0

    const perc_liquido_sobre_mercado = sums.valor_mercado !== 0 ? (sums.valor_mercado_liquido / sums.valor_mercado) : 0

    return {
      ...sums,
      perc_variacao_dia,
      perc_retorno_total,
      perc_retorno_liquido,
      perc_liquido_sobre_mercado
    }
  })

  return {
    summary,
    loading,
    ratesLoading,
    exchangeRates
  }
}
