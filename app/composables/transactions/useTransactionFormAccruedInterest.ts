import { ref, watch, onUnmounted, computed } from 'vue'
import type { Ref } from 'vue'
import type { AssetSelectOption } from '~/types/shared/Asset'
import type { AccruedInterestRequest, AccruedInterestResponse } from '~/types/api/CalculationsApi'

export const useTransactionFormAccruedInterest = (
  asset: Ref<AssetSelectOption | undefined>,
  settlementDate: Ref<Date | undefined>,
  quantity: Ref<string>,
  price: Ref<string>, // Necessário para cálculo de IAC em dividendos
  transactionTypeId: Ref<number | null>, // ID do tipo de transação (para detectar tipos especiais)
  isLoadingEdit?: Ref<boolean> // Flag para suprimir recálculos durante carregamento de edição
) => {
  // IDs de tipos de transação especiais
  // 3 = pgto juros, 4 = pgto dividendos

  const TRANSACTION_TYPE_PGTO_DIVIDENDOS = 4

  // Verificar se é tipo pgto dividendos
  const isDividendTransaction = computed(() =>
    transactionTypeId.value === TRANSACTION_TYPE_PGTO_DIVIDENDOS
  )

  // Função auxiliar para cálculo de juros líquidos (fallback)
  // Nota: O cálculo do IAC é feito pela função PostgreSQL fn_get_taxa_iac
  const calculateNetAccruedInterest = (gross: number | null, iac: number | null): number | null => {
    if (!gross || !iac) return null
    return gross - iac
  }

  // Função para calcular IAC de dividendos usando a função PostgreSQL fn_get_taxa_iac
  const calculateDividendIAC = async (): Promise<number | null> => {
    const qtd = parseFloat(quantity.value.replace(/\s/g, '').replace(',', '.'))
    const prc = parseFloat(price.value.replace(/\s/g, '').replace(',', '.'))
    if (isNaN(qtd) || isNaN(prc) || qtd <= 0 || prc <= 0) return null

    const supabase = useSupabaseClient()

    // Garantir que a data está no formato correto (YYYY-MM-DD)
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const dataEvento = `${year}-${month}-${day}`

    // Dividendos não têm data de emissão/maturidade (são ações)
    const { data: taxaIAC, error } = await supabase.rpc('fn_get_taxa_iac', {
      p_data_evento: dataEvento,
      p_data_emissao: null,
      p_data_maturidade: null
    })

    if (error) {
      console.error('Erro ao calcular taxa IAC para dividendos:', error)
      return null
    }

    return qtd * prc * (taxaIAC || 0)
  }

  // Formatadores
  const { formatInputCurrency, createCurrencyInputHandler } = useFormatters()

  // Estado das datas de cupão
  const couponDates = ref<{ previousCoupon: Date | null, nextCoupon: Date | null }>({
    previousCoupon: null,
    nextCoupon: null
  })

  // Estado dos juros
  const accruedInterest = ref<number | null>(null)
  const iac = ref<number | null>(null)
  const netAccruedInterest = ref<number | null>(null)

  // Valores formatados para exibição
  const accruedInterestDisplay = ref('')
  const iacDisplay = ref('')
  const netAccruedInterestDisplay = ref('')

  // Estado de loading para chamadas à API
  const isCalculating = ref(false)

  // Timestamp de quando o carregamento de edição terminou
  // Usado para ignorar disparos do watch que ocorrem logo após o carregamento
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

  // Watch para cancelar debounce quando isLoadingEdit muda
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

  // Função para chamar a API de cálculo de juros corridos
  const calculateAccruedInterestFromAPI = async (
    assetId: number,
    settlementDateValue: Date,
    quantityValue: number
  ) => {
    try {
      isCalculating.value = true

      // Formatar data sem conversão para UTC (evita problema de fuso horário)
      const year = settlementDateValue.getFullYear()
      const month = String(settlementDateValue.getMonth() + 1).padStart(2, '0')
      const day = String(settlementDateValue.getDate()).padStart(2, '0')
      const formattedDate = `${year}-${month}-${day}`

      const request: AccruedInterestRequest = {
        assetId,
        settlementDate: formattedDate, // YYYY-MM-DD sem conversão UTC
        quantity: quantityValue
      }

      const response = await $fetch<AccruedInterestResponse>('/api/calculations/accrued-interest', {
        method: 'POST',
        body: request
      })

      // Atualizar estado com resposta da API
      accruedInterest.value = response.accruedInterest
      iac.value = response.iac
      netAccruedInterest.value = response.netAccruedInterest

      // Atualizar datas de cupão
      couponDates.value = {
        previousCoupon: response.couponDates.previousCoupon ? new Date(response.couponDates.previousCoupon) : null,
        nextCoupon: response.couponDates.nextCoupon ? new Date(response.couponDates.nextCoupon) : null
      }

      // Atualizar valores formatados
      accruedInterestDisplay.value = formatInputCurrency(accruedInterest.value)
      iacDisplay.value = formatInputCurrency(iac.value)
      netAccruedInterestDisplay.value = formatInputCurrency(netAccruedInterest.value)
    } catch (error) {
      console.error('Erro ao calcular juros corridos via API:', error)

      // Em caso de erro, resetar valores
      resetInterestValues()

      // Opcional: mostrar notificação de erro ao usuário
      // useToast().add({
      //   title: 'Erro no cálculo',
      //   description: 'Não foi possível calcular os juros corridos. Tente novamente.',
      //   color: 'red'
      // })
    } finally {
      isCalculating.value = false
    }
  }

  // Handlers para inputs manuais (permite override dos cálculos)
  const handleAccruedInterestInput = createCurrencyInputHandler(
    accruedInterestDisplay,
    (numericValue) => {
      accruedInterest.value = numericValue
      // Quando o utilizador edita manualmente o bruto, recalcula o líquido
      // mantendo o IAC que veio da API (que usa fn_get_taxa_iac)
      netAccruedInterest.value = calculateNetAccruedInterest(accruedInterest.value, iac.value)
      netAccruedInterestDisplay.value = formatInputCurrency(netAccruedInterest.value)
    }
  )

  const handleIACInput = createCurrencyInputHandler(
    iacDisplay,
    (numericValue) => {
      iac.value = numericValue
      // Recalcula líquido baseado no novo IAC
      netAccruedInterest.value = calculateNetAccruedInterest(accruedInterest.value, iac.value)
      netAccruedInterestDisplay.value = formatInputCurrency(netAccruedInterest.value)
    }
  )

  const handleNetAccruedInterestInput = createCurrencyInputHandler(
    netAccruedInterestDisplay,
    (numericValue) => {
      netAccruedInterest.value = numericValue
    }
  )

  // Watch principal para recalcular automaticamente usando a API
  watch([asset, settlementDate, quantity, price, transactionTypeId], () => {
    // Ignorar durante carregamento de edição - evita chamadas desnecessárias à API
    if (isLoadingEdit?.value) return

    // Ignorar disparos que ocorrem logo após o carregamento de edição terminar
    // Isto evita que os valores carregados sejam sobrescritos por múltiplos disparos do watch
    const timeSinceLoadingEnd = Date.now() - loadingEditEndTimestamp
    if (loadingEditEndTimestamp > 0 && timeSinceLoadingEnd < COOLDOWN_PERIOD) {
      return
    }

    // Usar debounce para evitar muitas chamadas à API
    debounce(async () => {
      // Verificação dupla: garante que não recalcula se isLoadingEdit mudou durante o debounce
      if (isLoadingEdit?.value) return

      // Verificação dupla do cooldown dentro do debounce
      const timeSinceLoadingEndInDebounce = Date.now() - loadingEditEndTimestamp
      if (loadingEditEndTimestamp > 0 && timeSinceLoadingEndInDebounce < COOLDOWN_PERIOD) {
        return
      }

      // Para transações de dividendos: usar função PostgreSQL fn_get_taxa_iac
      // Dividendos não têm juros corridos brutos, apenas IAC sobre o valor
      if (isDividendTransaction.value) {
        const iacValue = await calculateDividendIAC()
        if (iacValue !== null) {
          // Valor bruto é o preço * quantidade (que é o dividendo recebido)
          const qtd = parseFloat(quantity.value.replace(/\s/g, '').replace(',', '.'))
          const prc = parseFloat(price.value.replace(/\s/g, '').replace(',', '.'))
          const valorBruto = qtd * prc

          accruedInterest.value = valorBruto // Valor bruto do dividendo
          iac.value = iacValue // IAC calculado via fn_get_taxa_iac
          netAccruedInterest.value = valorBruto - iacValue // Líquido após IAC

          accruedInterestDisplay.value = formatInputCurrency(accruedInterest.value)
          iacDisplay.value = formatInputCurrency(iac.value)
          netAccruedInterestDisplay.value = formatInputCurrency(netAccruedInterest.value)
        } else {
          resetInterestValues()
        }
        return // Não chamar API para dividendos
      }

      // Para outros tipos (incluindo pgto juros ID=3): usar API normalmente
      if (asset.value && settlementDate.value && quantity.value) {
        const assetData = asset.value

        // Verificar se tem ID do ativo (necessário para API)
        if (!assetData.id) {
          resetAll()
          return
        }

        // Parsear quantidade
        const quantityNumber = parseFloat(quantity.value.replace(/\s/g, '').replace(',', '.'))

        if (isNaN(quantityNumber) || quantityNumber <= 0) {
          resetInterestValues()
          return
        }

        // Chamar API para calcular juros corridos
        await calculateAccruedInterestFromAPI(
          assetData.id,
          settlementDate.value,
          quantityNumber
        )
      } else {
        resetAll()
      }
    }, 300) // Debounce de 300ms
  })

  const resetInterestValues = () => {
    accruedInterest.value = null
    iac.value = null
    netAccruedInterest.value = null
    accruedInterestDisplay.value = ''
    iacDisplay.value = ''
    netAccruedInterestDisplay.value = ''
  }

  const resetAll = () => {
    couponDates.value = { previousCoupon: null, nextCoupon: null }
    resetInterestValues()
  }

  // Limpar timeout ao destruir o composable
  onUnmounted(() => {
    cancelDebounce()
  })

  return {
    couponDates,
    accruedInterest,
    iac,
    netAccruedInterest,
    accruedInterestDisplay,
    iacDisplay,
    netAccruedInterestDisplay,
    handleAccruedInterestInput,
    handleIACInput,
    handleNetAccruedInterestInput,
    isCalculating // Novo: estado de loading para a UI
  }
}
