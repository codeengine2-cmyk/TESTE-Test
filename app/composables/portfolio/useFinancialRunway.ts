import { computed, type Ref } from 'vue'

export function useFinancialRunway(
  netWorth: Ref<number>,
  assetGrowthRate: Ref<number>,
  liabilityGrowthRate: Ref<number>
) {
  /**
     * Taxa líquida de crescimento do património (Ativo - Passivo)
     */
  const netGrowthRate = computed(() => {
    return (assetGrowthRate.value || 0) - (liabilityGrowthRate.value || 0)
  })

  /**
     * Status do "Runway":
     * - 'sustainable': O património está a crescer (Ativo > Passivo)
     * - 'burning': O património está a diminuir (Passivo > Ativo)
     * - 'neutral': As taxas são iguais
     */
  const status = computed(() => {
    if (netGrowthRate.value > 0) return 'sustainable'
    if (netGrowthRate.value < 0) return 'burning'
    return 'neutral'
  })

  /**
     * Calcula o tempo restante em segundos até o património chegar a zero.
     * Só é relevante se status === 'burning'.
     */
  const secondsToZero = computed(() => {
    if (status.value !== 'burning' || netWorth.value <= 0) return Infinity

    // Como a taxa é negativa, usamos Math.abs para ter o divisor positivo
    return netWorth.value / Math.abs(netGrowthRate.value)
  })

  /**
     * Formata os segundos em uma string amigável (Anos, Meses, Dias)
     */
  const formattedRunway = computed(() => {
    if (status.value === 'sustainable') {
      return 'Sustentável'
    }

    if (status.value === 'neutral') {
      return 'Estável'
    }

    if (netWorth.value <= 0) {
      return 'Negativo'
    }

    const seconds = secondsToZero.value
    if (seconds === Infinity) return 'Infinito'

    const minutes = seconds / 60
    const hours = minutes / 60
    const days = hours / 24
    const months = days / 30.44 // Média de dias por mês
    const years = days / 365.25

    // Lógica de formatação inteligente
    if (years >= 50) {
      return '> 50 Anos'
    }

    if (years >= 1) {
      const y = Math.floor(years)
      const m = Math.round((years - y) * 12)
      if (m === 0) return `${y} ano${y !== 1 ? 's' : ''}`
      if (m === 12) return `${y + 1} anos`
      return `${y} ano${y !== 1 ? 's' : ''} e ${m} m${m !== 1 ? 'eses' : 'ês'}`
    }

    if (months >= 1) {
      const m = Math.floor(months)
      const d = Math.round((months - m) * 30.44)
      if (d === 0) return `${m} m${m !== 1 ? 'eses' : 'ês'}`
      return `${m} m${m !== 1 ? 'eses' : 'ês'} e ${d} dia${d !== 1 ? 's' : ''}`
    }

    if (days >= 1) {
      return `${Math.round(days)} dias`
    }

    return '< 1 dia'
  })

  /**
     * Cor sugerida para a UI baseada no status
     */
  const statusColor = computed(() => {
    if (status.value === 'sustainable') return 'text-green-500' // Sucesso
    if (status.value === 'burning') return 'text-red-500' // Perigo
    return 'text-neutral-500' // Neutro
  })

  return {
    netGrowthRate,
    status,
    secondsToZero,
    formattedRunway,
    statusColor
  }
}
