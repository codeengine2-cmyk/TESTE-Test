import { computed } from 'vue'
import type { OrderBookEntry } from '~/types/shared/OrderBook'
import { useCategoryFilters } from './useCategoryFilters'

// Interface para os dados do Top Yields
export interface TopYieldItem {
  id: number // ID único da linha na tabela ti_livro_ordens
  codigo: string
  nome: string
  imagem_ativo?: string | null
  tipologia: string
  vnua: number
  cotacao: number
  dias_corridos?: number | null // Campo vazio por enquanto
  quantidade: number
  yield: number
  dirty_price?: number | null // Novo campo para Dirty Price
  data_emissao: string | null
  data_vencimento: string | null
}

export const useTopYields = (orderBookData: Ref<OrderBookEntry[]>) => {
  // Usar filtros de categoria
  const { filterByCategory } = useCategoryFilters()

  // Top 10 títulos com MAIOR Yield de Venda (filtrados por categoria)
  // Lógica: Para oportunidades de COMPRA, mostramos os títulos com maiores yields de VENDA
  // Preço usado: Preço_Venda (preço ao qual podemos comprar do vendedor)
  const topHighestSellYields = computed<TopYieldItem[]>(() => {
    const filteredData = orderBookData.value
      .filter(item =>
        // Yield de venda deve existir e ser maior que 0
        item.Yield_Venda !== null
        && item.Yield_Venda > 0
        && item['Preço_Venda'] !== null // Garantir que existe preço de venda
      )
      .map(item => ({
        id: item.id, // ID único da linha na tabela ti_livro_ordens
        codigo: item['Código_de_Negociação'],
        nome: item.nome_ativo || item['Código_de_Negociação'],
        imagem_ativo: item.imagem_ativo,
        tipologia: item.Tipologia_do_Título || '',
        vnua: item['VNUA_/_Dividendos'] || 0,
        cotacao: item['Preço_Venda']!, // Usar Preço_Venda para Top Yield Venda
        dias_corridos: item.dias_corridos, // Agora vem da view calculada
        quantidade: item['Quantidade_Venda'] || 0,
        yield: item.Yield_Venda!,
        dirty_price: item.dirty_price_venda, // Agora vem da view calculada
        data_emissao: item['Data_de_Emissão'],
        data_vencimento: item['Data_de_Vencimento']
      }))

    // Aplicar filtro de categoria
    const categoryFiltered = filterByCategory(filteredData)

    return categoryFiltered
      .sort((a, b) => b.yield - a.yield) // Ordenar por yield decrescente (maiores primeiro)
      .slice(0, 10) // Top 10
  })

  // Top 10 títulos com MENOR Yield de Compra (filtrados por categoria)
  const topLowestBuyYields = computed<TopYieldItem[]>(() => {
    const filteredData = orderBookData.value
      .filter(item =>
        // Yield de compra deve existir e ser maior que 0
        item.Yield_Compra !== null
        && item.Yield_Compra > 0
        && item['Preço_Compra'] !== null // Garantir que existe preço de compra
      )
      .map(item => ({
        id: item.id, // ID único da linha na tabela ti_livro_ordens
        codigo: item['Código_de_Negociação'],
        nome: item.nome_ativo || item['Código_de_Negociação'],
        imagem_ativo: item.imagem_ativo,
        tipologia: item.Tipologia_do_Título || '',
        vnua: item['VNUA_/_Dividendos'] || 0,
        cotacao: item['Preço_Compra']!, // Usar Preço_Compra para Top Yield Compra
        dias_corridos: item.dias_corridos, // Agora vem da view calculada
        quantidade: item['Quantidade_Compra'] || 0,
        yield: item.Yield_Compra!,
        dirty_price: item.dirty_price_compra, // Agora vem da view calculada
        data_emissao: item['Data_de_Emissão'],
        data_vencimento: item['Data_de_Vencimento']
      }))

    // Aplicar filtro de categoria
    const categoryFiltered = filterByCategory(filteredData)

    return categoryFiltered
      .sort((a, b) => a.yield - b.yield) // Ordenar por yield crescente (menores primeiro)
      .slice(0, 10) // Top 10
  })

  return {
    topHighestSellYields,
    topLowestBuyYields
  }
}
