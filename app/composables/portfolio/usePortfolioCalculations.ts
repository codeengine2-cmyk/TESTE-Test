import type { PortfolioItem } from '~/types/shared/PortfolioItem'

export const usePortfolioCalculations = () => {
  /**
     * Calcula comissão com base em limites min/max
     * @param base Taxa percentual base (em decimal)
     * @param min Valor mínimo (já convertido para a moeda do ativo se aplicável)
     * @param max Valor máximo (já convertido para a moeda do ativo se aplicável)
     * @param value Valor sobre o qual calcular a comissão
     */
  function calculateCommission(base: number, min: number, max: number, value: number): number {
    // Comissão base é percentual (já em decimal) sobre o valor
    const calculated = value * base

    // Se calculado < min, usa min
    if (calculated < min) return min

    // Se max > 0 e calculado > max, usa max
    if (max > 0 && calculated > max) return max

    return calculated
  }

  /**
     * Calcula valores em tempo real para um item do portfólio
     * @param item Item do portfólio com dados base
     * @param secondsElapsed Segundos passados desde o cálculo base
     * @param exchangeRate Taxa de câmbio para converter limites de comissão (1 para AOA, ou taxa para moedas estrangeiras)
     */
  function calculateRealTimeValues(item: PortfolioItem, secondsElapsed: number, exchangeRate: number = 1) {
    // Se não tiver dados de incremento por segundo, retorna o item original
    // Nota: Precisamos garantir que o item tenha esses campos.
    // Como eles vêm de f_carteira_saldos_mercado, vamos assumir que existem no PortfolioItem
    // Mas precisamos tipar corretamente. Por enquanto, vamos usar 'any' para os campos novos se não estiverem na interface

    // Interface estendida para incluir propriedades que podem não estar na definição base
    interface ExtendedPortfolioItem extends PortfolioItem {
      juros_corridos_brutos_seg?: number
      initial_juros_corridos_brutos?: number
      juros_corridos_liquidos_seg?: number
      initial_juros_corridos_liquidos?: number
      initial_vm_atual?: number
      bodiva_base?: number
      bodiva_min?: number
      bodiva_max?: number
      correctora_base?: number
      correctora_min?: number
      correctora_max?: number
      cevama_base?: number
      cevama_min?: number
      cevama_max?: number
    }

    const i = item as ExtendedPortfolioItem

    // 1. Juros Corridos Brutos
    // Valor base inicial + (valor por segundo * segundos passados)
    const juros_corridos_brutos_seg = i.juros_corridos_brutos_seg || 0
    const base_juros_brutos = i.initial_juros_corridos_brutos ?? i.juros_corridos_brutos ?? 0
    const juros_corridos_brutos_atual = base_juros_brutos + (juros_corridos_brutos_seg * secondsElapsed)

    // 2. Juros Corridos Líquidos
    const juros_corridos_liquidos_seg = i.juros_corridos_liquidos_seg || 0
    const base_juros_liquidos = i.initial_juros_corridos_liquidos ?? i.juros_corridos_liquidos ?? 0
    const juros_corridos_liquidos_atual = base_juros_liquidos + (juros_corridos_liquidos_seg * secondsElapsed)

    // 3. Valor de Mercado (VM Atual)
    // O VM Atual base já inclui juros até o momento do cálculo
    // Queremos adicionar o incremento dos juros corridos brutos
    // VM Atual = (Quantidade * Preço Mercado) + Juros Corridos Brutos
    // Como o preço de mercado não muda segundo a segundo (só cotação),
    // o incremento do VM é exatamente o incremento dos juros brutos
    const base_vm_atual = i.initial_vm_atual ?? i.vm_atual ?? 0
    const incremento_juros = juros_corridos_brutos_atual - base_juros_brutos
    const vm_atual_realtime = base_vm_atual + incremento_juros

    // 4. Comissões
    // Os limites min/max estão em AOA, precisamos convertê-los para a moeda do ativo
    // Se exchangeRate > 1, dividimos os limites pela taxa (ex: 2000 AOA / 1000 = 2 USD)
    const rate = exchangeRate > 0 ? exchangeRate : 1

    const comissao_bodiva = calculateCommission(
      i.bodiva_base || 0,
      (i.bodiva_min || 0) / rate,
      (i.bodiva_max || 0) / rate,
      vm_atual_realtime
    )

    const comissao_correctora = calculateCommission(
      i.correctora_base || 0,
      (i.correctora_min || 0) / rate,
      (i.correctora_max || 0) / rate,
      vm_atual_realtime
    )

    const comissao_cevama = calculateCommission(
      i.cevama_base || 0,
      (i.cevama_min || 0) / rate,
      (i.cevama_max || 0) / rate,
      vm_atual_realtime
    )

    const total_comissoes = comissao_bodiva + comissao_correctora + comissao_cevama

    // 5. Valor de Mercado Líquido
    const vm_liquido = vm_atual_realtime - total_comissoes

    // 6. Potenciais Valias Líquidas
    const valias_liquidas = vm_liquido - (i.valor_investido || 0)

    // 7. Mais/Menos Valias (Brutas)
    // Mais/Menos Valias = VM Atual - Valor Investido
    // Como VM Atual já inclui os juros em tempo real, as valias também incluirão
    const mais_menos_valias = vm_atual_realtime - (i.valor_investido || 0)

    return {
      ...item,
      juros_corridos_brutos: juros_corridos_brutos_atual,
      juros_corridos_liquidos: juros_corridos_liquidos_atual,
      vm_atual: vm_atual_realtime,
      variacao_vm: vm_atual_realtime - (i.vm_dia_anterior || 0),
      comissao_bodiva,
      comissao_correctora,
      comissao_cevama,
      total_comissoes,
      vm_liquido,
      valias_liquidas,
      mais_menos_valias
    }
  }

  /**
     * Calcula a porcentagem de alocação de um item em relação ao total do portfólio
     * @param itemValue Valor do item (vm_atual)
     * @param totalPortfolioValue Valor total do portfólio
     */
  function calculateAllocationPercentage(itemValue: number, totalPortfolioValue: number): number {
    if (!totalPortfolioValue || totalPortfolioValue === 0) return 0
    return (itemValue / totalPortfolioValue) * 100
  }

  return {
    calculateRealTimeValues,
    calculateAllocationPercentage
  }
}
