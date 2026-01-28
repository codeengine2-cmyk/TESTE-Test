export const useFormatters = () => {
  const formatCurrency = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return '0'

    // Formatação manual para garantir espaço como separador de milhares
    const absoluteValue = Math.abs(value)
    const parts = absoluteValue.toFixed(2).split('.')
    const integerPart = parts[0] || '0'
    const decimalPart = parts[1] || '00'

    // Adicionar espaço a cada 3 dígitos da direita para a esquerda
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

    const sign = value < 0 ? '-' : ''
    return `${sign}${formattedInteger},${decimalPart}`
  }

  const formatNumber = (value: number | null | undefined, minimumFractionDigits: number = 0, maximumFractionDigits: number = 2): string => {
    if (value === null || value === undefined) return '0'

    const absoluteValue = Math.abs(value)
    const fixed = absoluteValue.toFixed(maximumFractionDigits)
    const parts = fixed.split('.')
    const integerPart = parts[0] || '0'
    const decimalPart = parts[1] || '0'.repeat(maximumFractionDigits)

    // Adicionar espaço a cada 3 dígitos da direita para a esquerda
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

    // Ajustar casas decimais conforme minimumFractionDigits
    if (minimumFractionDigits === 0 && parseFloat(`0.${decimalPart}`) === 0) {
      // Sem decimais se for 0 e minimum for 0
      const sign = value < 0 ? '-' : ''
      return `${sign}${formattedInteger}`
    }

    const sign = value < 0 ? '-' : ''
    return `${sign}${formattedInteger},${decimalPart}`
  }

  const formatPercent = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return '0%'

    return new Intl.NumberFormat('pt-PT', {
      style: 'percent',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value / 100)
  }

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return '—'
    return new Date(dateString).toLocaleDateString('pt-PT')
  }

  const getValueColor = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return ''
    if (value > 0) return 'text-green-600 dark:text-green-400'
    if (value < 0) return 'text-red-600 dark:text-red-400'
    return ''
  }

  /**
   * Formata string de input numérico para exibição (usado em inputs)
   * Remove caracteres não numéricos e adiciona separadores de milhares
   *
   * @param value - String do input
   * @param allowDecimals - Se permite casas decimais (padrão: false)
   * @returns String formatada com espaços como separadores de milhares
   *
   * @example
   * formatInputNumber('1234567', false) // '1 234 567'
   * formatInputNumber('1234,56', true)  // '1 234,56'
   */
  const formatInputNumber = (value: string, allowDecimals = false): string => {
    let cleaned = value.replace(/[^\d,]/g, '')

    if (allowDecimals) {
      const parts = cleaned.split(',')
      if (parts.length > 2) {
        cleaned = parts[0] + ',' + parts.slice(1).join('')
      }
      if (parts[0]) {
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
      }
      return parts.join(',')
    } else {
      cleaned = cleaned.replace(/,/g, '')
      return cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
    }
  }

  /**
   * Formata valor numérico para string de moeda com 2 casas decimais
   * Usado para exibir valores monetários em inputs
   *
   * @param value - Número a ser formatado
   * @returns String formatada no padrão português (espaço para milhares, vírgula para decimais)
   *
   * @example
   * formatInputCurrency(1234.56) // '1 234,56'
   * formatInputCurrency(null)    // '0,00'
   */
  const formatInputCurrency = (value: number | null): string => {
    if (value === null || value === undefined) return '0,00'

    // Formata com 2 casas decimais
    const formatted = value.toFixed(2)

    // Separa parte inteira e decimal
    const parts = formatted.split('.')
    const integerPart = parts[0] || '0'
    const decimalPart = parts[1] || '00'

    // Adiciona separadores de milhares
    const integerFormatted = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

    // Retorna com vírgula como separador decimal
    return `${integerFormatted},${decimalPart}`
  }

  /**
   * Cria um handler de input para formatação numérica
   *
   * @param valueRef - Ref que armazena o valor formatado
   * @param allowDecimals - Se permite casas decimais
   * @returns Function handler para eventos de input
   *
   * @example
   * const quantity = ref('')
   * const handleInput = createNumberInputHandler(quantity, false)
   * // No template: @input="handleInput"
   */
  const createNumberInputHandler = (
    valueRef: Ref<string>,
    allowDecimals = false
  ) => {
    return (event: Event) => {
      const input = event.target as HTMLInputElement
      const formatted = formatInputNumber(input.value, allowDecimals)
      valueRef.value = formatted
      input.value = formatted
    }
  }

  /**
   * Cria um handler de input para valores monetários com callback de atualização
   * Permite passar um callback que recebe o valor numérico convertido
   *
   * @param displayRef - Ref que armazena o valor formatado para exibição
   * @param onValueChange - Callback opcional que recebe o valor numérico parseado
   * @returns Function handler para eventos de input
   *
   * @example
   * const priceDisplay = ref('')
   * const price = ref(0)
   * const handleInput = createCurrencyInputHandler(
   *   priceDisplay,
   *   (numValue) => { price.value = numValue }
   * )
   */
  const createCurrencyInputHandler = (
    displayRef: Ref<string>,
    onValueChange?: (value: number) => void
  ) => {
    return (event: Event) => {
      const input = event.target as HTMLInputElement
      const formatted = formatInputNumber(input.value, true)
      displayRef.value = formatted
      input.value = formatted

      // Se houver callback, converte para número e chama
      if (onValueChange) {
        const numericValue = parseFloat(formatted.replace(/\s/g, '').replace(',', '.'))
        if (!isNaN(numericValue)) {
          onValueChange(numericValue)
        }
      }
    }
  }

  return {
    // Funções existentes (para compatibilidade)
    formatCurrency,
    formatNumber,
    formatPercent,
    formatDate,
    getValueColor,

    // Novas funções para inputs
    formatInputNumber,
    formatInputCurrency,
    createNumberInputHandler,
    createCurrencyInputHandler
  }
}
