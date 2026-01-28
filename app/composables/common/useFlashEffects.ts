import { ref } from 'vue'

// Tipos para os flash effects
export type FlashType = 'positive' | 'negative' | 'neutral'

export interface FlashItem {
  id: string | number
  type: FlashType
  timestamp: number
}

// Interface para flash de célula específica
export interface CellFlash {
  rowId: string | number
  columnId: string
  type: FlashType
  timestamp: number
}

/**
 * Composable para gerir efeitos visuais de flash quando dados mudam
 * Suporta flash por linha inteira ou por célula específica (estilo Bloomberg/Stock Analysis)
 */
export function useFlashEffects() {
  // Mapa de itens com flash ativo (linha inteira)
  const flashItems = ref<Map<string | number, FlashItem>>(new Map())

  // Mapa de células com flash ativo (célula específica)
  // Chave: "rowId:columnId"
  const cellFlashes = ref<Map<string, CellFlash>>(new Map())

  /**
   * Compara dois arrays de dados célula-a-célula e identifica mudanças
   * Aplica flash apenas nas células que mudaram (estilo Bloomberg/Stock Analysis)
   * @param oldData - Dados anteriores
   * @param newData - Dados novos
   * @param keyField - Campo usado como chave única (ex: 'id', 'ISIN')
   * @param fieldsToCompare - Array de campos a comparar (ex: ['Preço_Compra', 'Preço_Venda'])
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const compareAndFlashCells = <T extends Record<string, any>>(
    oldData: T[],
    newData: T[],
    keyField: keyof T,
    fieldsToCompare: (keyof T)[]
  ) => {
    // Criar mapa dos dados antigos para comparação rápida
    const oldDataMap = new Map<string | number, T>()
    oldData.forEach((item) => {
      oldDataMap.set(item[keyField], item)
    })

    // Comparar cada item novo com o antigo, campo a campo
    newData.forEach((newItem) => {
      const rowKey = newItem[keyField]
      const oldItem = oldDataMap.get(rowKey)

      if (!oldItem) {
        return
      }

      // Comparar cada campo especificado
      fieldsToCompare.forEach((field) => {
        const oldValue = oldItem[field]
        const newValue = newItem[field]

        // Verificar se o valor mudou (comparação estrita)
        if (oldValue !== newValue && oldValue !== undefined && newValue !== undefined && oldValue !== null && newValue !== null) {
          // Converter para número para comparação numérica
          const oldNum = Number(oldValue)
          const newNum = Number(newValue)

          // Só aplicar flash se ambos forem números válidos E diferentes
          if (!isNaN(oldNum) && !isNaN(newNum) && oldNum !== newNum) {
            let flashType: FlashType = 'neutral'
            if (newNum > oldNum) {
              flashType = 'positive'
            } else if (newNum < oldNum) {
              flashType = 'negative'
            }

            // Adicionar flash à célula específica
            addCellFlash(rowKey, String(field), flashType)
          }
        }
      })
    })
  }

  /**
   * Compara dois arrays de dados e identifica mudanças para aplicar flash (linha inteira)
   * @param oldData - Dados anteriores
   * @param newData - Dados novos
   * @param keyField - Campo usado como chave única (ex: 'id', 'ISIN')
   * @param valueField - Campo a comparar para mudanças (ex: 'cotacao', 'Preço_Compra')
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const compareAndFlash = <T extends Record<string, any>>(
    oldData: T[],
    newData: T[],
    keyField: keyof T,
    valueField: keyof T
  ) => {
    // Criar mapa dos dados antigos para comparação rápida
    const oldDataMap = new Map<string | number, T>()
    oldData.forEach((item) => {
      oldDataMap.set(item[keyField], item)
    })

    // Comparar cada item novo com o antigo
    newData.forEach((newItem) => {
      const key = newItem[keyField]
      const oldItem = oldDataMap.get(key)

      if (oldItem && oldItem[valueField] !== newItem[valueField]) {
        // Determinar tipo de flash baseado na mudança
        const oldValue = Number(oldItem[valueField]) || 0
        const newValue = Number(newItem[valueField]) || 0

        let flashType: FlashType = 'neutral'
        if (newValue > oldValue) {
          flashType = 'positive'
        } else if (newValue < oldValue) {
          flashType = 'negative'
        }

        // Adicionar flash
        addFlash(key, flashType)
      }
    })
  }

  /**
   * Adiciona um flash effect a uma célula específica
   * @param rowId - ID único da linha
   * @param columnId - ID da coluna
   * @param type - Tipo de flash (positive, negative, neutral)
   * @param duration - Duração em ms (padrão: 2000ms)
   */
  const addCellFlash = (rowId: string | number, columnId: string, type: FlashType, duration = 2000) => {
    const cellKey = `${rowId}:${columnId}`
    const cellFlash: CellFlash = {
      rowId,
      columnId,
      type,
      timestamp: Date.now()
    }

    cellFlashes.value.set(cellKey, cellFlash)

    // Remover flash após duração especificada
    setTimeout(() => {
      cellFlashes.value.delete(cellKey)
    }, duration)
  }

  /**
   * Adiciona um flash effect a um item específico (linha inteira)
   * @param itemId - ID único do item
   * @param type - Tipo de flash (positive, negative, neutral)
   * @param duration - Duração em ms (padrão: 2000ms)
   */
  const addFlash = (itemId: string | number, type: FlashType, duration = 2000) => {
    const flashItem: FlashItem = {
      id: itemId,
      type,
      timestamp: Date.now()
    }

    flashItems.value.set(itemId, flashItem)

    // Remover flash após duração especificada
    setTimeout(() => {
      flashItems.value.delete(itemId)
    }, duration)
  }

  /**
   * Verifica se uma célula tem flash ativo
   * @param rowId - ID da linha
   * @param columnId - ID da coluna
   * @returns CellFlash se ativo, undefined caso contrário
   */
  const getCellFlash = (rowId: string | number, columnId: string): CellFlash | undefined => {
    const cellKey = `${rowId}:${columnId}`
    return cellFlashes.value.get(cellKey)
  }

  /**
   * Verifica se um item tem flash ativo (linha inteira)
   * @param itemId - ID do item
   * @returns FlashItem se ativo, undefined caso contrário
   */
  const getFlash = (itemId: string | number): FlashItem | undefined => {
    return flashItems.value.get(itemId)
  }

  /**
   * Obtém classes CSS Tailwind para uma célula baseado no seu flash
   * Estilo discreto e elegante com pulse suave (inspirado em Bloomberg/Stock Analysis)
   * @param rowId - ID da linha
   * @param columnId - ID da coluna
   * @returns String com classes CSS Tailwind
   */
  const getCellFlashClasses = (rowId: string | number, columnId: string): string => {
    const flash = getCellFlash(rowId, columnId)
    if (!flash) return ''

    // Classes base para transição suave e pulse elegante
    const baseClasses = 'transition-colors duration-1000 ease-out animate-pulse'

    // Classes específicas por tipo - cores discretas mas visíveis
    let typeClasses = ''
    switch (flash.type) {
      case 'positive':
        // Verde suave para valores que subiram
        typeClasses = 'bg-green-300/80 dark:bg-green-500/15'
        break
      case 'negative':
        // Vermelho suave para valores que desceram
        typeClasses = 'bg-red-300/80 dark:bg-red-500/15'
        break
      case 'neutral':
        // Azul suave para mudanças neutras
        typeClasses = 'bg-blue-300/80 dark:bg-blue-500/15'
        break
    }

    return `${baseClasses} ${typeClasses}`
  }

  /**
   * Obtém classes CSS Tailwind para um item baseado no seu flash (linha inteira)
   * @param itemId - ID do item
   * @returns String com classes CSS Tailwind
   */
  const getFlashClasses = (itemId: string | number): string => {
    const flash = getFlash(itemId)
    if (!flash) return ''

    // Classes base para transição suave
    const baseClasses = 'transition-all duration-500 ease-out'

    // Classes específicas por tipo usando cores Tailwind padrão
    let typeClasses = ''
    switch (flash.type) {
      case 'positive':
        // Verde para valores que subiram
        typeClasses = 'bg-green-300 dark:bg-green-900/20 animate-pulse'
        break
      case 'negative':
        // Vermelho para valores que desceram
        typeClasses = 'bg-red-300 dark:bg-red-900/20 animate-pulse'
        break
      case 'neutral':
        // Azul para mudanças neutras
        typeClasses = 'bg-blue-300 dark:bg-blue-900/20 animate-pulse'
        break
    }

    return `${baseClasses} ${typeClasses}`
  }

  /**
   * Remove flash de uma célula específica
   * @param rowId - ID da linha
   * @param columnId - ID da coluna
   */
  const removeCellFlash = (rowId: string | number, columnId: string) => {
    const cellKey = `${rowId}:${columnId}`
    cellFlashes.value.delete(cellKey)
  }

  /**
   * Remove flash de um item específico (linha inteira)
   * @param itemId - ID do item
   */
  const removeFlash = (itemId: string | number) => {
    flashItems.value.delete(itemId)
  }

  /**
   * Remove todos os flashes ativos (linhas e células)
   */
  const clearAllFlashes = () => {
    flashItems.value.clear()
    cellFlashes.value.clear()
  }

  /**
   * Aplica flash effects baseado em mudanças de preço
   * Função específica para dados de mercado
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const applyPriceFlash = <T extends Record<string, any>>(
    oldData: T[],
    newData: T[],
    options: {
      keyField: keyof T
      priceField: keyof T
      variationField?: keyof T // Campo de variação para determinar tipo de flash
    }
  ) => {
    const { keyField, priceField, variationField } = options

    // Criar mapa dos dados antigos
    const oldDataMap = new Map<string | number, T>()
    oldData.forEach((item) => {
      oldDataMap.set(item[keyField], item)
    })

    // Comparar preços
    newData.forEach((newItem) => {
      const key = newItem[keyField]
      const oldItem = oldDataMap.get(key)

      if (oldItem && oldItem[priceField] !== newItem[priceField]) {
        let flashType: FlashType = 'neutral'

        if (variationField && newItem[variationField] !== undefined) {
          // Usar campo de variação se disponível
          const variation = Number(newItem[variationField]) || 0
          flashType = variation > 0 ? 'positive' : variation < 0 ? 'negative' : 'neutral'
        } else {
          // Comparar preços diretamente
          const oldPrice = Number(oldItem[priceField]) || 0
          const newPrice = Number(newItem[priceField]) || 0
          flashType = newPrice > oldPrice ? 'positive' : newPrice < oldPrice ? 'negative' : 'neutral'
        }

        addFlash(key, flashType)
      }
    })
  }

  return {
    // Estado
    flashItems,
    cellFlashes,

    // Funções de comparação
    compareAndFlash,
    compareAndFlashCells,
    applyPriceFlash,

    // Funções de flash por célula
    addCellFlash,
    getCellFlash,
    getCellFlashClasses,
    removeCellFlash,

    // Funções de flash por linha
    addFlash,
    getFlash,
    getFlashClasses,
    removeFlash,

    // Limpeza
    clearAllFlashes
  }
}
