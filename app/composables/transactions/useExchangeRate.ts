import type { Database } from '~/types/database.types'
import type { ExchangeRateResponse } from '~/types/api/CalculationsApi'

export const useExchangeRate = () => {
  const supabase = useSupabaseClient<Database>()

  /**
     * Busca a taxa de conversão mais recente para uma moeda em uma data específica
     * @param moedaId ID da moeda
     * @param date Data da transação (string ISO ou Date object)
     * @returns Taxa de conversão ou null se não encontrada
     */
  const getExchangeRate = async (moedaId: number, date: string | Date): Promise<number | null> => {
    try {
      // Converter data para string ISO se necessário
      // Formatar data sem conversão para UTC (evita problema de fuso horário)
      const dateStr = date instanceof Date
        ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
        : date

      // Chamar API do servidor em vez de acesso direto ao Supabase
      const response = await $fetch<ExchangeRateResponse>('/api/exchange-rate', {
        query: {
          moedaId,
          date: dateStr
        }
      })

      return response.rate
    } catch (error) {
      console.error('Erro ao buscar taxa de câmbio:', error)
      return null
    }
  }

  /**
   * Busca informações da moeda de um ativo
   * @param assetId ID do ativo
   * @returns Dados da moeda (id, código, nome) ou null se não encontrada
   */
  const getAssetCurrency = async (assetId: number) => {
    try {
      const { data, error } = await supabase
        .from('v_ti_ativos_resumo')
        .select('moeda_id, moeda_codigo, moeda_nome')
        .eq('ativo_id', assetId)
        .single()

      if (error) {
        console.error('Erro ao buscar moeda do ativo:', error)
        return null
      }

      return data
        ? {
            id: data.moeda_id,
            codigo: data.moeda_codigo,
            nome: data.moeda_nome
          }
        : null
    } catch (error) {
      console.error('Erro ao buscar moeda do ativo:', error)
      return null
    }
  }

  /**
   * Busca o ID de uma moeda pelo código
   * @param currencyCode Código da moeda (ex: 'USD', 'EUR')
   * @returns ID da moeda ou null se não encontrada
   */
  const getCurrencyId = async (currencyCode: string): Promise<number | null> => {
    try {
      const { data, error } = await supabase
        .from('ti_moedas')
        .select('id')
        .eq('codigo', currencyCode.toUpperCase())
        .single()

      if (error) {
        console.error('Erro ao buscar ID da moeda:', error)
        return null
      }

      return data?.id || null
    } catch (error) {
      console.error('Erro ao buscar ID da moeda:', error)
      return null
    }
  }

  return {
    getExchangeRate,
    getAssetCurrency,
    getCurrencyId
  }
}
