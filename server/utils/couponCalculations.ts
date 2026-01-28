/**
 * Server-side utility functions for coupon calculations
 * Migrated from app/composables/transactions/useCouponCalculations.ts
 */

/**
 * Maps periodicity string to annual frequency
 * @param periodicidade - The periodicity string (e.g., 'anual', 'semestral', 'trimestral')
 * @returns The number of coupon payments per year, or null if invalid
 */
export function getFrequencyFromPeriodicity(periodicidade: string | null): number | null {
  if (!periodicidade) return null

  const periodicidadeLower = periodicidade.toLowerCase()

  const frequencyMap: Record<string, number> = {
    anual: 1,
    semestral: 2,
    trimestral: 4,
    quadrimestral: 3,
    mensal: 12,
    bimensal: 6
  }

  return frequencyMap[periodicidadeLower] || null
}

/**
 * Calcula a data do último cupão anterior à data de liquidação (COUPPCD)
 * Começa na data de maturidade e recua até encontrar o último cupão anterior à liquidação
 * @param settlementDate - Data de liquidação
 * @param maturityDate - Data de maturidade do título
 * @param frequency - Frequência de pagamento de cupões por ano
 * @returns Data do último cupão anterior à liquidação
 */
export function calculatePreviousCouponDate(
  settlementDate: Date,
  maturityDate: Date,
  frequency: number
): Date {
  const settlement = new Date(settlementDate)
  const maturity = new Date(maturityDate)
  const monthsPerCoupon = 12 / frequency

  // Começa na data de maturidade e recua até encontrar o último cupão anterior à liquidação
  const couponDate = new Date(maturity)

  while (couponDate > settlement) {
    couponDate.setMonth(couponDate.getMonth() - monthsPerCoupon)
  }

  return couponDate
}

/**
 * Calcula a data do próximo cupão após a data de liquidação (COUPNCD)
 * Adiciona o período de cupão à data do último cupão
 * @param previousCouponDate - Data do último cupão anterior à liquidação
 * @param frequency - Frequência de pagamento de cupões por ano
 * @returns Data do próximo cupão após a liquidação
 */
export function calculateNextCouponDate(
  previousCouponDate: Date,
  frequency: number
): Date {
  const nextCoupon = new Date(previousCouponDate)
  const monthsPerCoupon = 12 / frequency

  nextCoupon.setMonth(nextCoupon.getMonth() + monthsPerCoupon)

  return nextCoupon
}

/**
 * Interface para o resultado do cálculo de datas de cupão
 */
export interface CouponDates {
  previousCoupon: Date | null
  nextCoupon: Date | null
}

/**
 * Calcula ambas as datas de cupão (último e próximo) para um título
 * Combina as funções calculatePreviousCouponDate e calculateNextCouponDate
 * @param settlementDate - Data de liquidação (pode ser undefined)
 * @param maturityDate - Data de maturidade do título em formato string ISO
 * @param periodicidade - Periodicidade do cupão (e.g., 'anual', 'semestral')
 * @returns Objeto com as datas do último e próximo cupão, ou null se dados inválidos
 */
export function calculateCouponDates(
  settlementDate: Date | undefined,
  maturityDate: string | null,
  periodicidade: string | null
): CouponDates {
  // Validações de parâmetros obrigatórios
  if (!settlementDate || !maturityDate || !periodicidade) {
    return { previousCoupon: null, nextCoupon: null }
  }

  // Obtém a frequência a partir da periodicidade
  const frequency = getFrequencyFromPeriodicity(periodicidade)

  if (!frequency) {
    return { previousCoupon: null, nextCoupon: null }
  }

  // Converte a data de maturidade de string para Date
  const maturity = new Date(maturityDate)

  // Calcula a data do último cupão anterior à liquidação
  const previousCoupon = calculatePreviousCouponDate(settlementDate, maturity, frequency)

  // Calcula a data do próximo cupão após a liquidação
  const nextCoupon = calculateNextCouponDate(previousCoupon, frequency)

  return { previousCoupon, nextCoupon }
}

/**
 * Calcula a diferença em dias entre duas datas
 * @param date1 - Primeira data
 * @param date2 - Segunda data
 * @returns Diferença absoluta em dias entre as duas datas
 */
export function getDaysDifference(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000 // milissegundos em um dia
  return Math.round(Math.abs((date1.getTime() - date2.getTime()) / oneDay))
}

/**
 * Verifica se o tipo de ativo requer cálculo de juros corridos
 * @param tipoNome - Nome do tipo de ativo
 * @returns true se o tipo de ativo requer cálculo de juros corridos, false caso contrário
 */
export function shouldCalculateAccruedInterest(tipoNome: string | null): boolean {
  if (!tipoNome) return false

  const tiposComJuros = [
    'OT-ME',
    'OT-TX',
    'OT-TV',
    'OT-NR',
    'Obrigações Corporativas'
  ]

  return tiposComJuros.includes(tipoNome)
}

/**
 * Calcula os juros corridos brutos
 * Fórmula: ((taxa_cupao * valor_nominal / frequencia) / (dias_proximo_cupao - dias_ultimo_cupao)) * (dias_liquidacao - dias_ultimo_cupao) * quantidade
 * @param taxaCupao - Taxa de cupão anual (em decimal, ex: 0.05 para 5%)
 * @param valorNominal - Valor nominal do título
 * @param periodicidade - Periodicidade do cupão (e.g., 'anual', 'semestral')
 * @param previousCoupon - Data do último cupão anterior à liquidação
 * @param nextCoupon - Data do próximo cupão após a liquidação
 * @param settlementDate - Data de liquidação
 * @param quantity - Quantidade de títulos
 * @returns Valor dos juros corridos brutos, ou null se dados inválidos
 */
export function calculateAccruedInterest(
  taxaCupao: number | null,
  valorNominal: number | null,
  periodicidade: string | null,
  previousCoupon: Date | null,
  nextCoupon: Date | null,
  settlementDate: Date | undefined,
  quantity: number
): number | null {
  // Validações de parâmetros obrigatórios
  if (
    !taxaCupao
    || !valorNominal
    || !periodicidade
    || !previousCoupon
    || !nextCoupon
    || !settlementDate
    || !quantity
  ) {
    return null
  }

  // Obtém a frequência a partir da periodicidade
  const frequency = getFrequencyFromPeriodicity(periodicidade)

  if (!frequency) {
    return null
  }

  // Valor do cupão por período
  const couponValue = (taxaCupao * valorNominal) / frequency

  // Dias entre cupões (período completo)
  const daysBetweenCoupons = getDaysDifference(nextCoupon, previousCoupon)

  // Dias desde o último cupão até a liquidação
  const daysSinceLastCoupon = getDaysDifference(settlementDate, previousCoupon)

  // Cálculo dos juros corridos brutos
  const accruedInterest = (couponValue / daysBetweenCoupons) * daysSinceLastCoupon * quantity

  return accruedInterest
}

/**
 * Calcula os juros corridos líquidos
 * Fórmula: Juros Corridos Brutos - IAC
 * @param accruedInterestGross - Valor dos juros corridos brutos
 * @param iac - Valor do IAC (Imposto sobre Acréscimo de Capital)
 * @returns Valor dos juros corridos líquidos, ou null se dados inválidos
 *
 * Nota: O cálculo do IAC é feito pela função PostgreSQL fn_get_taxa_iac
 * que implementa a lógica temporal correta (5%/10% antes de 2026, 10% fixo a partir de 2026)
 */
export function calculateNetAccruedInterest(
  accruedInterestGross: number | null,
  iac: number | null
): number | null {
  if (!accruedInterestGross || !iac) {
    return null
  }

  return accruedInterestGross - iac
}
