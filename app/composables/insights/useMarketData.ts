import { ref, computed } from 'vue'
import type { MarketData, MarketDataDisplay } from '~/types/shared/MarketData'
import { useFormatters } from '~/composables/useFormatters'

// Cache global para dados de mercado (similar ao OrderBook)
const topGainersCache = ref<MarketData[] | null>(null)
const topLosersCache = ref<MarketData[] | null>(null)
const mostTradedCache = ref<MarketData[] | null>(null)

const gainersTimestamp = ref<number | null>(null)
const losersTimestamp = ref<number | null>(null)
const mostTradedTimestamp = ref<number | null>(null)

const CACHE_DURATION = 1 * 60 * 1000 // 1 minuto (igual ao OrderBook)

/**
 * Composable para gestão de dados de mercado
 */
export function useMarketData() {
  const { formatCurrency, formatNumber, formatPercent } = useFormatters()

  // Estado dos dados
  const topGainers = ref<MarketData[]>([])
  const topLosers = ref<MarketData[]>([])
  const mostTraded = ref<MarketData[]>([])

  // Estados de loading
  const loadingGainers = ref(false)
  const loadingLosers = ref(false)
  const loadingMostTraded = ref(false)

  // Função para buscar maiores ganhos com cache
  const fetchTopGainers = async (limit = 10, force = false, tipologias?: readonly string[]) => {
    // Verificar se o cache é válido
    const now = Date.now()
    const isCacheValid = topGainersCache.value !== null
      && gainersTimestamp.value !== null
      && (now - gainersTimestamp.value) < CACHE_DURATION

    // Se não forçar atualização e cache é válido, usar cache
    if (!force && isCacheValid && !tipologias) {
      topGainers.value = topGainersCache.value!
      return
    }

    loadingGainers.value = true
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const queryParams: any = { limit }

      // Adicionar filtro de tipologias se fornecido
      if (tipologias && tipologias.length > 0) {
        queryParams.tipologias = tipologias.join(',')
      }

      const data = await $fetch<MarketData[]>('/api/market-data/top-gainers', {
        query: queryParams
      })
      const result = data || []

      // Atualizar cache apenas se não há filtros específicos
      if (!tipologias) {
        topGainersCache.value = result
        gainersTimestamp.value = Date.now()
      }

      topGainers.value = result
    } catch (error) {
      console.error('Erro ao buscar top gainers:', error)
      topGainers.value = []
    } finally {
      loadingGainers.value = false
    }
  }

  // Função para buscar maiores perdas com cache
  const fetchTopLosers = async (limit = 10, force = false, tipologias?: readonly string[]) => {
    // Verificar se o cache é válido
    const now = Date.now()
    const isCacheValid = topLosersCache.value !== null
      && losersTimestamp.value !== null
      && (now - losersTimestamp.value) < CACHE_DURATION

    // Se não forçar atualização e cache é válido, usar cache
    if (!force && isCacheValid && !tipologias) {
      topLosers.value = topLosersCache.value!
      return
    }

    loadingLosers.value = true
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const queryParams: any = { limit }

      // Adicionar filtro de tipologias se fornecido
      if (tipologias && tipologias.length > 0) {
        queryParams.tipologias = tipologias.join(',')
      }

      const data = await $fetch<MarketData[]>('/api/market-data/top-losers', {
        query: queryParams
      })
      const result = data || []

      // Atualizar cache apenas se não há filtros específicos
      if (!tipologias) {
        topLosersCache.value = result
        losersTimestamp.value = Date.now()
      }

      topLosers.value = result
    } catch (error) {
      console.error('Erro ao buscar top losers:', error)
      topLosers.value = []
    } finally {
      loadingLosers.value = false
    }
  }

  // Função para buscar mais negociados com cache
  const fetchMostTraded = async (limit = 10, force = false, tipologias?: readonly string[], startDate?: string, endDate?: string) => {
    // Se há datas, usar dados históricos (sem cache)
    if (startDate && endDate) {
      loadingMostTraded.value = true
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const queryParams: any = {
          start_date: startDate,
          end_date: endDate,
          limit
        }

        // Adicionar filtro de tipologias se fornecido
        if (tipologias && tipologias.length > 0) {
          queryParams.tipologias = tipologias.join(',')
        }

        const data = await $fetch<MarketData[]>('/api/historico-negociacoes', {
          query: queryParams
        })
        const result = data || []

        // Limitar resultados se necessário
        mostTraded.value = result.slice(0, limit)

        // Limpar cache quando usar dados históricos
        mostTradedCache.value = null
        mostTradedTimestamp.value = null
      } catch (error) {
        console.error('Erro ao buscar dados históricos:', error)
        mostTraded.value = []
      } finally {
        loadingMostTraded.value = false
      }
      return
    }

    // Lógica original para dados atuais com cache
    const now = Date.now()
    const isCacheValid = mostTradedCache.value !== null
      && mostTradedTimestamp.value !== null
      && (now - mostTradedTimestamp.value) < CACHE_DURATION

    // Se não forçar atualização e cache é válido, usar cache
    if (!force && isCacheValid && !tipologias) {
      mostTraded.value = mostTradedCache.value!
      return
    }

    loadingMostTraded.value = true
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const queryParams: any = { limit }

      // Adicionar filtro de tipologias se fornecido
      if (tipologias && tipologias.length > 0) {
        queryParams.tipologias = tipologias.join(',')
      }

      const data = await $fetch<MarketData[]>('/api/market-data/most-traded', {
        query: queryParams
      })
      const result = data || []

      // Atualizar cache apenas se não há filtros específicos
      if (!tipologias) {
        mostTradedCache.value = result
        mostTradedTimestamp.value = Date.now()
      }

      mostTraded.value = result
    } catch (error) {
      console.error('Erro ao buscar most traded:', error)
      mostTraded.value = []
    } finally {
      loadingMostTraded.value = false
    }
  }

  // Computed para dados formatados para exibição
  const topGainersDisplay = computed<MarketDataDisplay[]>(() =>
    topGainers.value.map(item => ({
      ...item,
      tipo_tipologia: item.tipo_tipologia || '',
      cotacao: formatCurrency(item.cotacao),
      cotacao_num: item.cotacao || 0,
      variacao: formatPercent(item.variacao),
      variacao_num: item.variacao || 0,
      montante: formatCurrency(item.montante),
      montante_num: item.montante || 0,
      quantidade: formatNumber(item.quantidade),
      quantidade_num: item.quantidade || 0,
      numero_negocios: formatNumber(item.numero_negocios),
      numero_negocios_num: item.numero_negocios || 0
    }))
  )

  const topLosersDisplay = computed<MarketDataDisplay[]>(() =>
    topLosers.value.map(item => ({
      ...item,
      tipo_tipologia: item.tipo_tipologia || '',
      cotacao: formatCurrency(item.cotacao),
      cotacao_num: item.cotacao || 0,
      variacao: formatPercent(item.variacao),
      variacao_num: item.variacao || 0,
      montante: formatCurrency(item.montante),
      montante_num: item.montante || 0,
      quantidade: formatNumber(item.quantidade),
      quantidade_num: item.quantidade || 0,
      numero_negocios: formatNumber(item.numero_negocios),
      numero_negocios_num: item.numero_negocios || 0
    }))
  )

  const mostTradedDisplay = computed<MarketDataDisplay[]>(() =>
    mostTraded.value
      .filter(item => (item.montante || 0) > 0) // Filtrar apenas montantes maiores que 0
      .map(item => ({
        ...item,
        tipo_tipologia: item.tipo_tipologia || '',
        cotacao: formatCurrency(item.cotacao),
        cotacao_num: item.cotacao || 0,
        variacao: formatPercent(item.variacao),
        variacao_num: item.variacao || 0,
        montante: formatCurrency(item.montante),
        montante_num: item.montante || 0,
        quantidade: formatNumber(item.quantidade),
        quantidade_num: item.quantidade || 0,
        numero_negocios: formatNumber(item.numero_negocios),
        numero_negocios_num: item.numero_negocios || 0
      }))
  )

  return {
    // Estados
    topGainers,
    topLosers,
    mostTraded,
    loadingGainers,
    loadingLosers,
    loadingMostTraded,

    // Dados formatados
    topGainersDisplay,
    topLosersDisplay,
    mostTradedDisplay,

    // Funções
    fetchTopGainers,
    fetchTopLosers,
    fetchMostTraded,

    // Função para limpar cache e recarregar
    clearCache: () => {
      topGainersCache.value = null
      topLosersCache.value = null
      mostTradedCache.value = null
      gainersTimestamp.value = null
      losersTimestamp.value = null
      mostTradedTimestamp.value = null
      topGainers.value = []
      topLosers.value = []
      mostTraded.value = []
    }
  }
}
