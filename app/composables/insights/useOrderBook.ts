import { ref } from 'vue'
import type { OrderBookEntry, OrderBookDisplay, OrderBookSummary, OrderBookFilters } from '~/types/shared/OrderBook'

// Cache global para dados do livro de ordens
const orderBookCache = ref<OrderBookDisplay[] | null>(null)
const cacheTimestamp = ref<number | null>(null)
const CACHE_DURATION = 1 * 60 * 1000 // 1 minuto

export function useOrderBook() {
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Função para buscar dados do livro de ordens via API
  const fetchOrderBook = async (filters?: OrderBookFilters): Promise<OrderBookEntry[]> => {
    loading.value = true
    error.value = null

    try {
      // Construir query parameters
      const params = new URLSearchParams()
      if (filters?.isin) params.append('isin', filters.isin)
      if (filters?.tipologia) params.append('tipologia', filters.tipologia)

      const queryString = params.toString()
      const url = `/api/order-book${queryString ? `?${queryString}` : ''}`

      const response = await $fetch<OrderBookEntry[]>(url)
      return response || []
    } catch (err) {
      console.error('Erro ao buscar livro de ordens:', err)
      error.value = 'Erro ao carregar dados do livro de ordens'
      return []
    } finally {
      loading.value = false
    }
  }

  // Função para processar dados para exibição
  const processOrderBookData = (data: OrderBookEntry[]): OrderBookDisplay[] => {
    return data.map((entry) => {
      const processed: OrderBookDisplay = { ...entry }

      // Verificar se é OT-NR ou OT-ME para aplicar fórmula especial
      const isOT = entry['Tipologia_do_Título'] === 'OT-NR' || entry['Tipologia_do_Título'] === 'OT-ME'
      const vnua = entry['VNUA_/_Dividendos'] || 0

      // Calcular total de compra
      if (entry['Quantidade_Compra'] && entry['Preço_Compra']) {
        if (isOT) {
          // Para OT-NR e OT-ME: (Preço / 100) × VNUA × Quantidade
          processed.total_compra = (entry['Preço_Compra'] / 100) * vnua * entry['Quantidade_Compra']
        } else {
          // Para outros: Preço × Quantidade
          processed.total_compra = entry['Preço_Compra'] * entry['Quantidade_Compra']
        }
      }

      // Calcular total de venda
      if (entry['Quantidade_Venda'] && entry['Preço_Venda']) {
        if (isOT) {
          // Para OT-NR e OT-ME: (Preço / 100) × VNUA × Quantidade
          processed.total_venda = (entry['Preço_Venda'] / 100) * vnua * entry['Quantidade_Venda']
        } else {
          // Para outros: Preço × Quantidade
          processed.total_venda = entry['Preço_Venda'] * entry['Quantidade_Venda']
        }
      }

      // Calcular spread se houver ambos os preços
      if (entry['Preço_Compra'] && entry['Preço_Venda']) {
        processed.spread = entry['Preço_Venda'] - entry['Preço_Compra']
        processed.spread_percentual = ((entry['Preço_Venda'] - entry['Preço_Compra']) / entry['Preço_Compra']) * 100
      }

      return processed
    })
  }

  // Função principal para obter dados do livro de ordens com cache
  const getOrderBook = async (force = false): Promise<OrderBookDisplay[]> => {
    // Verificar se o cache é válido
    const now = Date.now()
    const isCacheValid = orderBookCache.value !== null
      && cacheTimestamp.value !== null
      && (now - cacheTimestamp.value) < CACHE_DURATION

    // Se não forçar atualização e cache é válido, retornar cache
    if (!force && isCacheValid) {
      return orderBookCache.value!
    }

    // Buscar dados da API
    const rawData = await fetchOrderBook()

    // Processar dados
    const processedData = processOrderBookData(rawData)

    // Atualizar cache
    orderBookCache.value = processedData
    cacheTimestamp.value = Date.now()

    return processedData
  }

  // Função para calcular resumo dos dados
  const calculateSummary = (data: OrderBookDisplay[]): OrderBookSummary => {
    const buyOrders = data.filter(entry => entry['Quantidade_Compra'] && entry['Preço_Compra'])
    const sellOrders = data.filter(entry => entry['Quantidade_Venda'] && entry['Preço_Venda'])

    const totalBuyValue = buyOrders.reduce((sum, entry) => sum + (entry.total_compra || 0), 0)
    const totalSellValue = sellOrders.reduce((sum, entry) => sum + (entry.total_venda || 0), 0)
    const totalBuyQuantity = buyOrders.reduce((sum, entry) => sum + (entry['Quantidade_Compra'] || 0), 0)
    const totalSellQuantity = sellOrders.reduce((sum, entry) => sum + (entry['Quantidade_Venda'] || 0), 0)

    const uniqueAssets = new Set(data.map(entry => entry.ISIN)).size

    const avgBuyPrice = buyOrders.length > 0
      ? buyOrders.reduce((sum, entry) => sum + (entry['Preço_Compra'] || 0), 0) / buyOrders.length
      : 0

    const avgSellPrice = sellOrders.length > 0
      ? sellOrders.reduce((sum, entry) => sum + (entry['Preço_Venda'] || 0), 0) / sellOrders.length
      : 0

    return {
      total_buy_orders: buyOrders.length,
      total_sell_orders: sellOrders.length,
      total_buy_value: totalBuyValue,
      total_sell_value: totalSellValue,
      total_buy_quantity: totalBuyQuantity,
      total_sell_quantity: totalSellQuantity,
      unique_assets: uniqueAssets,
      avg_buy_price: avgBuyPrice,
      avg_sell_price: avgSellPrice
    }
  }

  return {
    loading,
    error,
    getOrderBook,
    fetchOrderBook,
    processOrderBookData,
    calculateSummary
  }
}
