/**
 * Utilitários para cálculo de comissões no servidor
 * Migrado de app/composables/transactions/useBrokerPricing.ts
 */

/**
 * Calcula uma comissão individual aplicando taxa base e limites mínimo/máximo
 * @param base - Taxa base da comissão (percentual, ex: 0.005 para 0.5%)
 * @param min - Valor mínimo da comissão (valor monetário)
 * @param max - Valor máximo da comissão (valor monetário, 0 = sem máximo)
 * @param value - Valor da transação sobre o qual aplicar a comissão
 * @returns Valor da comissão calculada
 */
export function calculateCommission(
  base: number | null,
  min: number | null,
  max: number | null,
  value: number
): number {
  // Se não há taxa base, retorna 0
  if (!base || base <= 0) {
    return 0
  }

  // Calcula comissão aplicando a taxa base
  let commissionValue = value * base

  // Aplica mínimo se o valor calculado for menor que o mínimo
  if (min && min > 0 && commissionValue < min) {
    commissionValue = min
  }

  // Aplica máximo se existir e for maior que 0 (0 = sem máximo)
  if (max && max > 0 && commissionValue > max) {
    commissionValue = max
  }

  return commissionValue
}

/**
 * Interface para o resultado do cálculo de comissões
 */
export interface CommissionsResult {
  correctora: number
  cevama: number
  bodiva: number
  total: number
}

/**
 * Interface para dados de preçário necessários para cálculo
 */
export interface PricingData {
  correctora_base: number | null
  correctora_min: number | null
  correctora_max: number | null
  cevama_base: number | null
  cevama_min: number | null
  cevama_max: number | null
  bodiva_base: number | null
  bodiva_min: number | null
  bodiva_max: number | null
}

/**
 * Calcula todas as comissões baseado no preçário
 * Migrado de useBrokerPricing.calculateCommissions()
 * @param pricing - Preçário da corretora com taxas e limites
 * @param valorTransacao - Valor da transação
 * @returns Objeto com todas as comissões calculadas ou null se não há preçário
 */
export function calculateCommissions(
  pricing: PricingData | null,
  valorTransacao: number
): CommissionsResult | null {
  if (!pricing) return null

  // Calcula cada comissão individualmente
  const correctora = calculateCommission(
    pricing.correctora_base,
    pricing.correctora_min,
    pricing.correctora_max,
    valorTransacao
  )

  const cevama = calculateCommission(
    pricing.cevama_base,
    pricing.cevama_min,
    pricing.cevama_max,
    valorTransacao
  )

  const bodiva = calculateCommission(
    pricing.bodiva_base,
    pricing.bodiva_min,
    pricing.bodiva_max,
    valorTransacao
  )

  return {
    correctora,
    cevama,
    bodiva,
    total: correctora + cevama + bodiva
  }
}

/**
 * Calcula o IVA sobre o total de comissões
 * @param totalCommissions - Total das comissões
 * @returns Valor do IVA (14% sobre o total)
 */
export function calculateIVA(totalCommissions: number): number {
  const IVA_RATE = 0.14 // 14%
  return totalCommissions * IVA_RATE
}

/**
 * Calcula o total da operação (valor da transação +/- comissões com IVA)
 * @param transactionValue - Valor da transação
 * @param totalWithIva - Total das comissões com IVA
 * @param type - Tipo da transação ('compra' ou 'venda')
 * @returns Total da operação
 */
export function calculateOperationTotal(
  transactionValue: number,
  totalWithIva: number,
  type: 'compra' | 'venda'
): number {
  // Para compras: valor + comissões
  // Para vendas: valor - comissões
  return type === 'compra'
    ? transactionValue + totalWithIva
    : transactionValue - totalWithIva
}
