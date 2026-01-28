import { defineEventHandler, readBody, createError } from 'h3'
import { serverSupabaseUser } from '#supabase/server'
import type {
  PortfolioCalculationsRequest,
  PortfolioCalculationsResponse,
  PortfolioCalculatedItem
} from '~/types/api/CalculationsApi'

/**
 * API para cálculos de portfólio em tempo real
 * POST /api/calculations/portfolio
 *
 * Calcula valores de mercado atualizados com juros corridos
 * Calcula comissões de venda potenciais (BODIVA, corretora, CEVAMA)
 * Calcula mais/menos valias brutas e líquidas
 *
 * Requer autenticação via Supabase
 */
export default defineEventHandler(async (event) => {
  // Verificar autenticação
  const user = await serverSupabaseUser(event)

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Não autorizado'
    })
  }

  // Validar body do request
  let body: PortfolioCalculationsRequest
  try {
    body = await readBody<PortfolioCalculationsRequest>(event)
  } catch {
    throw createError({
      statusCode: 400,
      statusMessage: 'Body do request inválido'
    })
  }

  // Validar campos obrigatórios
  if (!body.items || !Array.isArray(body.items)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Campo obrigatório: items (deve ser um array)'
    })
  }

  if (typeof body.secondsElapsed !== 'number' || body.secondsElapsed < 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'secondsElapsed deve ser um número não negativo'
    })
  }

  if (!body.exchangeRates || typeof body.exchangeRates !== 'object') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Campo obrigatório: exchangeRates (deve ser um objeto)'
    })
  }

  try {
    // Processar cada item do portfólio
    const calculatedItems: PortfolioCalculatedItem[] = []

    for (const item of body.items) {
      // Validar item básico
      if (!item.ativo_id || typeof item.ativo_id !== 'number') {
        console.warn('Item inválido ignorado: ativo_id ausente ou inválido', item)
        continue
      }

      // Obter taxa de câmbio para o ativo (default 1 para AOA)
      const exchangeRate = (item.moeda_codigo && body.exchangeRates[item.moeda_codigo]
        ? body.exchangeRates[item.moeda_codigo]
        : 1) as number

      // 1. Calcular juros corridos atualizados
      let updatedAccruedInterestGross = item.juros_corridos_brutos || 0
      let updatedAccruedInterestNet = item.juros_corridos_liquidos || 0

      // Se o ativo tem incremento de juros por segundo, aplicar
      if (item.juros_corridos_brutos_seg && item.juros_corridos_brutos_seg > 0) {
        const incrementGross = item.juros_corridos_brutos_seg * body.secondsElapsed
        const incrementNet = (item.juros_corridos_liquidos_seg || 0) * body.secondsElapsed

        updatedAccruedInterestGross = (item.initial_juros_corridos_brutos || item.juros_corridos_brutos || 0) + incrementGross
        updatedAccruedInterestNet = (item.initial_juros_corridos_liquidos || item.juros_corridos_liquidos || 0) + incrementNet
      }

      // 2. Calcular VM atual com incremento de juros
      const baseVm = item.initial_vm_atual || item.vm_atual || 0
      const jurosIncrement = updatedAccruedInterestGross - (item.initial_juros_corridos_brutos || item.juros_corridos_brutos || 0)
      const currentVm = baseVm + jurosIncrement

      // 3. Calcular variação do VM
      const vmVariation = currentVm - (item.vm_dia_anterior || 0)

      // 4. Calcular comissões de venda potenciais
      let commissionBodiva = 0
      let commissionCorrectora = 0
      let commissionCevama = 0
      let totalCommissions = 0

      if (item.quantidade && item.quantidade > 0) {
        // Valor da transação de venda (VM atual)
        const saleValue = currentVm

        // Aplicar limites min/max ajustados pela taxa de câmbio
        // Os limites estão em AOA no banco, precisamos convertê-los para a moeda do ativo
        // Se exchangeRate > 1, dividimos os limites pela taxa (ex: 2000 AOA / 825 = 2,42 USD)
        const adjustedBodivaMin = (item.bodiva_min || 0) / exchangeRate
        const adjustedBodivaMax = (item.bodiva_max || 0) / exchangeRate
        const adjustedCorretoraMin = (item.correctora_min || 0) / exchangeRate
        const adjustedCorretoraMax = (item.correctora_max || 0) / exchangeRate
        const adjustedCevamaMin = (item.cevama_min || 0) / exchangeRate
        const adjustedCevamaMax = (item.cevama_max || 0) / exchangeRate

        // Calcular cada comissão individualmente
        if (item.bodiva_base) {
          const baseCommission = saleValue * (item.bodiva_base / 100)
          commissionBodiva = Math.max(
            adjustedBodivaMin,
            adjustedBodivaMax > 0 ? Math.min(baseCommission, adjustedBodivaMax) : baseCommission
          )
        }

        if (item.correctora_base) {
          const baseCommission = saleValue * (item.correctora_base / 100)
          commissionCorrectora = Math.max(
            adjustedCorretoraMin,
            adjustedCorretoraMax > 0 ? Math.min(baseCommission, adjustedCorretoraMax) : baseCommission
          )
        }

        if (item.cevama_base) {
          const baseCommission = saleValue * (item.cevama_base / 100)
          commissionCevama = Math.max(
            adjustedCevamaMin,
            adjustedCevamaMax > 0 ? Math.min(baseCommission, adjustedCevamaMax) : baseCommission
          )
        }

        totalCommissions = commissionBodiva + commissionCorrectora + commissionCevama
      }

      // 5. Calcular VM líquido (VM - comissões)
      const liquidVm = currentVm - totalCommissions

      // 6. Calcular mais/menos valias
      const grossCapitalGains = currentVm - (item.valor_investido || 0)
      const netCapitalGains = liquidVm - (item.valor_investido || 0)

      // 7. Construir item calculado
      const calculatedItem: PortfolioCalculatedItem = {
        ...item,
        // Valores atualizados
        juros_corridos_brutos: updatedAccruedInterestGross,
        juros_corridos_liquidos: updatedAccruedInterestNet,
        vm_atual: currentVm,
        variacao_vm: vmVariation,

        // Comissões calculadas
        comissao_bodiva: commissionBodiva,
        comissao_correctora: commissionCorrectora,
        comissao_cevama: commissionCevama,
        total_comissoes: totalCommissions,

        // Valores líquidos e valias
        vm_liquido: liquidVm,
        valias_liquidas: netCapitalGains,
        mais_menos_valias: grossCapitalGains
      }

      calculatedItems.push(calculatedItem)
    }

    // Retornar resultado
    return {
      items: calculatedItems,
      calculatedAt: new Date().toISOString()
    } as PortfolioCalculationsResponse
  } catch (error) {
    // Se o erro já foi tratado acima, re-throw
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error
    }

    // Erro não esperado
    console.error('Erro inesperado ao calcular portfólio:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Erro interno do servidor'
    })
  }
})
