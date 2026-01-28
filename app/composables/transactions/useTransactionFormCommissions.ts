import { ref, watch, onUnmounted, computed } from 'vue'
import type { Ref } from 'vue'
import type { CustodyAccount } from '~/types/shared/CustodyAccount'
import type { AssetSelectOption } from '~/types/shared/Asset'
import type { CommissionsRequest, CommissionsResponse } from '~/types/api/CalculationsApi'

export const useTransactionFormCommissions = (
  custodyAccount: Ref<number | undefined>,
  transactionType: Ref<string | undefined>,
  transactionTypeId: Ref<number | null>, // ID do tipo de transação (para detectar tipos especiais)
  asset: Ref<AssetSelectOption | undefined>,
  market: Ref<string | undefined>,
  quantity: Ref<string>,
  price: Ref<string>,
  netAccruedInterest: Ref<number | null>,
  date: Ref<Date | undefined>,
  custodyAccountsData: Ref<CustodyAccount[]>,
  isLoadingEdit?: Ref<boolean> // Flag para suprimir recálculos durante carregamento de edição
) => {
  // IDs de tipos de transação especiais que NÃO usam API de comissões
  // 3 = pgto juros, 4 = pgto dividendos
  const SPECIAL_TRANSACTION_TYPE_IDS = [3, 4]

  // Verificar se é tipo especial
  const isSpecialTransactionType = computed(() =>
    transactionTypeId.value !== null
    && SPECIAL_TRANSACTION_TYPE_IDS.includes(transactionTypeId.value)
  )

  // Formatadores
  const { formatInputCurrency, createCurrencyInputHandler } = useFormatters()

  // Estado de loading para chamadas à API
  const isCalculating = ref(false)

  // Timestamp de quando o carregamento de edição terminou
  // Usado para ignorar disparos do watch que ocorrem logo após o carregamento
  // (dentro de um período de "cooldown" de 500ms)
  let loadingEditEndTimestamp = 0
  const COOLDOWN_PERIOD = 500 // ms para ignorar disparos após carregamento

  // Timeout para debounce
  let debounceTimeout: NodeJS.Timeout | null = null

  // Função para cancelar debounce pendente
  const cancelDebounce = () => {
    if (debounceTimeout) {
      clearTimeout(debounceTimeout)
      debounceTimeout = null
    }
  }

  // Função de debounce simples
  const debounce = (func: () => void, delay: number) => {
    cancelDebounce()
    debounceTimeout = setTimeout(func, delay)
  }

  // Watch para cancelar debounce quando isLoadingEdit muda para true
  // Isto garante que nenhuma chamada pendente à API sobrescreva os valores carregados
  if (isLoadingEdit) {
    watch(isLoadingEdit, (newValue, oldValue) => {
      if (newValue) {
        // Cancelar qualquer debounce pendente quando iniciamos carregamento de edição
        cancelDebounce()
      } else if (oldValue && !newValue) {
        // Quando isLoadingEdit muda de true para false, registar o timestamp
        // Isto permite ignorar TODOS os disparos do watch que ocorrem logo após
        loadingEditEndTimestamp = Date.now()
      }
    }, { flush: 'sync' })
  }

  // Estado das comissões
  const commissions = ref<{
    correctora: number
    cevama: number
    bodiva: number
    total: number
  } | null>(null)

  const commissionRates = ref<{
    correctora: number
    cevama: number
    bodiva: number
  } | null>(null)

  // Valores formatados para exibição
  const correctoraCommissionDisplay = ref('')
  const cevamaCommissionDisplay = ref('')
  const bodivaCommissionDisplay = ref('')
  const totalCommissionDisplay = ref('')
  const ivaDisplay = ref('')
  const totalWithIvaDisplay = ref('')

  // Total da operação
  const operationTotal = ref<number | null>(null)
  const operationTotalDisplay = ref('')

  // Handlers para inputs manuais de comissão (override dos cálculos da API)
  const handleCorrectoraCommissionInput = createCurrencyInputHandler(
    correctoraCommissionDisplay,
    (numericValue) => {
      if (commissions.value) {
        commissions.value.correctora = numericValue
        commissions.value.total = commissions.value.correctora + commissions.value.cevama + commissions.value.bodiva
        totalCommissionDisplay.value = formatInputCurrency(commissions.value.total)

        // Recalcula IVA e total da operação manualmente
        const iva = commissions.value.total * 0.14
        ivaDisplay.value = formatInputCurrency(iva)
        const totalWithIva = commissions.value.total + iva
        totalWithIvaDisplay.value = formatInputCurrency(totalWithIva)

        const currentValorTransacao = calculateTransactionValue()
        if (currentValorTransacao !== null) {
          operationTotal.value = transactionType.value === 'compra'
            ? currentValorTransacao + totalWithIva
            : currentValorTransacao - totalWithIva
          operationTotalDisplay.value = formatInputCurrency(operationTotal.value)
        }
      }
    }
  )

  const handleCevamaCommissionInput = createCurrencyInputHandler(
    cevamaCommissionDisplay,
    (numericValue) => {
      if (commissions.value) {
        commissions.value.cevama = numericValue
        commissions.value.total = commissions.value.correctora + commissions.value.cevama + commissions.value.bodiva
        totalCommissionDisplay.value = formatInputCurrency(commissions.value.total)

        // Recalcula IVA e total da operação manualmente
        const iva = commissions.value.total * 0.14
        ivaDisplay.value = formatInputCurrency(iva)
        const totalWithIva = commissions.value.total + iva
        totalWithIvaDisplay.value = formatInputCurrency(totalWithIva)

        const currentValorTransacao = calculateTransactionValue()
        if (currentValorTransacao !== null) {
          operationTotal.value = transactionType.value === 'compra'
            ? currentValorTransacao + totalWithIva
            : currentValorTransacao - totalWithIva
          operationTotalDisplay.value = formatInputCurrency(operationTotal.value)
        }
      }
    }
  )

  const handleBodivaCommissionInput = createCurrencyInputHandler(
    bodivaCommissionDisplay,
    (numericValue) => {
      if (commissions.value) {
        commissions.value.bodiva = numericValue
        commissions.value.total = commissions.value.correctora + commissions.value.cevama + commissions.value.bodiva
        totalCommissionDisplay.value = formatInputCurrency(commissions.value.total)

        // Recalcula IVA e total da operação manualmente
        const iva = commissions.value.total * 0.14
        ivaDisplay.value = formatInputCurrency(iva)
        const totalWithIva = commissions.value.total + iva
        totalWithIvaDisplay.value = formatInputCurrency(totalWithIva)

        const currentValorTransacao = calculateTransactionValue()
        if (currentValorTransacao !== null) {
          operationTotal.value = transactionType.value === 'compra'
            ? currentValorTransacao + totalWithIva
            : currentValorTransacao - totalWithIva
          operationTotalDisplay.value = formatInputCurrency(operationTotal.value)
        }
      }
    }
  )

  // Função para calcular valor da transação
  const calculateTransactionValue = (): number | null => {
    if (!quantity.value || !price.value || !asset.value) return null

    const quantityNumber = parseFloat(quantity.value.replace(/\s/g, '').replace(',', '.'))
    const priceNumber = parseFloat(price.value.replace(/\s/g, '').replace(',', '.'))

    if (isNaN(quantityNumber) || isNaN(priceNumber)) return null

    // Tipos de ativos que usam preço percentual (preço/100 × valor_nominal)
    // Apenas obrigações do tesouro e corporativas
    const tiposPrecoPercentual = ['OT-ME', 'OT-TX', 'OT-TV', 'OT-NR', 'Obrigações Corporativas']
    const usaPrecoPercentual = asset.value.tipo_nome && tiposPrecoPercentual.includes(asset.value.tipo_nome)

    let valorTransacao: number

    if (usaPrecoPercentual && asset.value.valor_nominal) {
      // Obrigações: Quantidade × (Preço/100) × Valor Nominal
      valorTransacao = quantityNumber * (priceNumber / 100) * asset.value.valor_nominal
    } else {
      // Ações, BT, DP, Fraccionado, Fundos: Quantidade × Preço
      valorTransacao = quantityNumber * priceNumber
    }

    // Adiciona juros corridos líquidos se houver (apenas para obrigações)
    if (usaPrecoPercentual && netAccruedInterest.value && !isNaN(netAccruedInterest.value)) {
      valorTransacao += netAccruedInterest.value
    }

    return valorTransacao
  }

  // Função para calcular total para tipos especiais (pgto juros, pgto dividendos)
  // Estes tipos não usam a API de comissões, mas precisam recalcular o total localmente
  const calculateSpecialTransactionTotal = () => {
    if (!quantity.value || !price.value) {
      operationTotal.value = null
      operationTotalDisplay.value = ''
      return
    }

    const quantityNumber = parseFloat(quantity.value.replace(/\s/g, '').replace(',', '.'))
    const priceNumber = parseFloat(price.value.replace(/\s/g, '').replace(',', '.'))

    if (isNaN(quantityNumber) || isNaN(priceNumber) || quantityNumber <= 0 || priceNumber <= 0) {
      operationTotal.value = null
      operationTotalDisplay.value = ''
      return
    }

    // Valor base = preço × quantidade
    const valorBase = quantityNumber * priceNumber

    // Subtrair IAC (juros corridos líquidos já tem o IAC subtraído)
    // Para tipos especiais, usamos o netAccruedInterest que é o líquido
    const netInterest = netAccruedInterest.value || 0

    // Para pagamento de dividendos/juros:
    // O total é o valor bruto menos o IAC retido (representado pelos juros líquidos)
    // Como netAccruedInterest = valorBruto - IAC, usamos diretamente
    if (netAccruedInterest.value !== null && netAccruedInterest.value !== 0) {
      // Se temos juros líquidos, o total é esse valor
      operationTotal.value = netInterest
    } else {
      // Sem juros/IAC, total é apenas preço × quantidade
      operationTotal.value = valorBase
    }

    // Subtrair comissões se existirem
    if (commissions.value && commissions.value.total > 0) {
      const totalWithIva = commissions.value.total * 1.14 // Total + 14% IVA
      operationTotal.value = operationTotal.value - totalWithIva
    }

    operationTotalDisplay.value = formatInputCurrency(operationTotal.value)
  }

  // Função para chamar a API de cálculo de comissões
  const calculateCommissionsFromAPI = async () => {
    try {
      isCalculating.value = true

      // Busca a conta de custódia selecionada
      const selectedAccount = custodyAccountsData.value.find(acc => acc.id === custodyAccount.value)

      if (selectedAccount && asset.value && quantity.value && price.value && date.value) {
        const quantityNum = parseFloat(quantity.value.replace(/[^\d,.-]/g, '').replace(',', '.'))
        const priceNum = parseFloat(price.value.replace(/[^\d,.-]/g, '').replace(',', '.'))

        if (quantityNum > 0 && priceNum > 0) {
          // Chama a API do servidor para calcular comissões
          const request: CommissionsRequest = {
            custodyAccountId: selectedAccount.id,
            transactionType: (transactionType.value || 'compra') as 'compra' | 'venda',
            assetId: asset.value.id,
            assetTypeNome: asset.value.tipo_nome || 'Desconhecido',
            market: (market.value || 'secundário') as 'primário' | 'secundário',
            quantity: quantityNum,
            price: priceNum,
            netAccruedInterest: netAccruedInterest.value || undefined,
            // Formatar data sem conversão para UTC (evita problema de fuso horário)
            settlementDate: `${date.value.getFullYear()}-${String(date.value.getMonth() + 1).padStart(2, '0')}-${String(date.value.getDate()).padStart(2, '0')}`
          }

          const response = await $fetch<CommissionsResponse>('/api/calculations/commissions', {
            method: 'POST',
            body: request
          })

          // Atualiza os valores calculados
          commissions.value = response.commissions
          commissionRates.value = response.commissionRates

          // Atualiza os valores formatados para exibição
          correctoraCommissionDisplay.value = formatInputCurrency(response.commissions.correctora)
          cevamaCommissionDisplay.value = formatInputCurrency(response.commissions.cevama)
          bodivaCommissionDisplay.value = formatInputCurrency(response.commissions.bodiva)
          totalCommissionDisplay.value = formatInputCurrency(response.commissions.total)

          // Atualiza IVA e totais
          ivaDisplay.value = formatInputCurrency(response.iva)
          totalWithIvaDisplay.value = formatInputCurrency(response.totalWithIva)
          operationTotal.value = response.operationTotal
          operationTotalDisplay.value = formatInputCurrency(response.operationTotal)
        } else {
          resetCommissions()
        }
      } else {
        resetCommissions()
      }
    } catch (error) {
      console.error('Erro ao calcular comissões via API:', error)
      resetCommissions()
    } finally {
      isCalculating.value = false
    }
  }

  // Watch principal para recalcular automaticamente usando a API com debounce
  watch([custodyAccount, transactionType, asset, market, quantity, price, netAccruedInterest, date], () => {
    // Para tipos especiais: calcular total localmente (não chama API)
    if (isSpecialTransactionType.value) {
      // Ignorar durante carregamento de edição
      if (isLoadingEdit?.value) return

      // Ignorar disparos logo após carregamento
      const timeSinceLoadingEnd = Date.now() - loadingEditEndTimestamp
      if (loadingEditEndTimestamp > 0 && timeSinceLoadingEnd < COOLDOWN_PERIOD) {
        return
      }

      // Calcular total localmente com debounce
      debounce(() => {
        if (isLoadingEdit?.value) return
        calculateSpecialTransactionTotal()
      }, 300)
      return
    }

    // Ignorar durante carregamento de edição - evita chamadas desnecessárias à API
    if (isLoadingEdit?.value) return

    // Ignorar disparos que ocorrem logo após o carregamento de edição terminar
    // Isto evita que os valores carregados sejam sobrescritos por múltiplos disparos do watch
    const timeSinceLoadingEnd = Date.now() - loadingEditEndTimestamp
    if (loadingEditEndTimestamp > 0 && timeSinceLoadingEnd < COOLDOWN_PERIOD) {
      return
    }

    // Usar debounce para evitar muitas chamadas à API
    debounce(() => {
      // Verificação dupla: garante que não recalcula se isLoadingEdit mudou durante o debounce
      if (isLoadingEdit?.value) return

      // Verificação dupla do cooldown dentro do debounce
      const timeSinceLoadingEndInDebounce = Date.now() - loadingEditEndTimestamp
      if (loadingEditEndTimestamp > 0 && timeSinceLoadingEndInDebounce < COOLDOWN_PERIOD) {
        return
      }

      calculateCommissionsFromAPI()
    }, 300) // Debounce de 300ms
  })

  const resetCommissions = () => {
    commissions.value = null
    commissionRates.value = null
    correctoraCommissionDisplay.value = ''
    cevamaCommissionDisplay.value = ''
    bodivaCommissionDisplay.value = ''
    totalCommissionDisplay.value = ''
    ivaDisplay.value = ''
    totalWithIvaDisplay.value = ''
    operationTotal.value = null
    operationTotalDisplay.value = ''
  }

  // Limpar timeout ao destruir o composable
  onUnmounted(() => {
    cancelDebounce()
  })

  return {
    commissions,
    commissionRates,
    correctoraCommissionDisplay,
    cevamaCommissionDisplay,
    bodivaCommissionDisplay,
    totalCommissionDisplay,
    ivaDisplay,
    totalWithIvaDisplay,
    operationTotal,
    operationTotalDisplay,
    handleCorrectoraCommissionInput,
    handleCevamaCommissionInput,
    handleBodivaCommissionInput,
    isCalculating // Novo: estado de loading para a UI
  }
}
