import { defineStore } from 'pinia'
import { format, isToday } from 'date-fns'
import { useCarteira } from '~/composables/portfolio/useCarteira'
import { usePortfolioCalculations } from '~/composables/portfolio/usePortfolioCalculations'
import type { PortfolioItem } from '~/types/shared/PortfolioItem'

// Re-exportar o tipo para manter compatibilidade com imports existentes
export type { PortfolioItem } from '~/types/shared/PortfolioItem'

export const usePortfolioStore = defineStore('portfolio', () => {
  const supabase = useSupabaseClient()
  const { getCarteiraSaldosMercado, getContasInfo } = useCarteira()
  const { calculateRealTimeValues, calculateAllocationPercentage } = usePortfolioCalculations()
  const user = useSupabaseUser()

  const portfolio = ref<PortfolioItem[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Estado para filtro de cliente (null = todos os clientes)
  const selectedClientId = ref<number | null>(null)

  // Estado para filtro de data (default = hoje)
  const selectedDate = ref<Date>(new Date())
  const historicalPortfolio = ref<PortfolioItem[]>([])

  // Cache de taxas de câmbio: moeda_codigo -> taxa
  const exchangeRates = ref<Record<string, number>>({})
  const ratesLoading = ref(false)

  // Rendimentos históricos totais (incluindo ativos com quantidade = 0)
  const historicalRendiments = ref<{ juros_recebidos: number, dividendos_recebidos: number, lucros_liquidos: number, lucro_total: number }>({
    juros_recebidos: 0,
    dividendos_recebidos: 0,
    lucros_liquidos: 0,
    lucro_total: 0
  })

  // Computed: verifica se está em modo histórico (data diferente de hoje)
  const isHistoricalMode = computed(() => !isToday(selectedDate.value))

  // Timer para atualização em tempo real
  let timer: NodeJS.Timeout | null = null
  const lastUpdated = ref<number | null>(null) // Timestamp da última atualização bem-sucedida

  // Action para definir o cliente selecionado
  function setSelectedClient(clientId: number | null) {
    selectedClientId.value = clientId
  }

  // Action para buscar taxas de câmbio
  async function fetchExchangeRates(items: PortfolioItem[]) {
    // Identificar moedas únicas (excluindo AOA que não precisa de conversão)
    const uniqueCurrencies = [...new Set(
      items
        .map(item => item.moeda_codigo)
        .filter((code): code is string => code !== null && code !== 'AOA')
    )]

    if (uniqueCurrencies.length === 0) {
      exchangeRates.value = {}
      return
    }

    ratesLoading.value = true

    try {
      // Interface para resultado da query de moedas
      interface MoedaResult {
        id: number
        código: string | null
      }

      // Buscar IDs das moedas
      const { data: moedasData } = await supabase
        .from('ti_moedas')
        .select('id, código')
        .in('código', uniqueCurrencies)

      if (!moedasData || moedasData.length === 0) {
        exchangeRates.value = {}
        return
      }

      // Cast para o tipo correto
      const moedas = moedasData as unknown as MoedaResult[]

      // Data de referência para buscar as taxas
      const targetDate = selectedDate.value || new Date()
      const dateStr = targetDate.toISOString()

      // Para cada moeda, buscar a taxa mais recente até a data selecionada
      const rates: Record<string, number> = {}

      for (const moeda of moedas) {
        if (!moeda.código) continue

        const { data: rateData } = await supabase
          .from('ti_historico_cambio')
          .select('taxa_conversao')
          .eq('moeda_id', moeda.id)
          .lte('data_registo', dateStr)
          .order('data_registo', { ascending: false })
          .limit(1)
          .single()

        if (rateData?.taxa_conversao) {
          rates[moeda.código] = rateData.taxa_conversao
        }
      }

      exchangeRates.value = rates
    } catch (error) {
      console.error('Erro ao buscar taxas de câmbio:', error)
      exchangeRates.value = {}
    } finally {
      ratesLoading.value = false
    }
  }

  // Computed property para portfolio filtrado por cliente
  const filteredPortfolio = computed(() => {
    if (selectedClientId.value === null) {
      return portfolio.value
    }
    // ID -1 = "Minhas Contas" (sem cliente associado)
    if (selectedClientId.value === -1) {
      return portfolio.value.filter(item => item.cliente_id === null)
    }
    return portfolio.value.filter(item => item.cliente_id === selectedClientId.value)
  })

  // Computed property para portfolio histórico filtrado por cliente
  const filteredHistoricalPortfolio = computed(() => {
    if (selectedClientId.value === null) {
      return historicalPortfolio.value
    }
    if (selectedClientId.value === -1) {
      return historicalPortfolio.value.filter(item => item.cliente_id === null)
    }
    return historicalPortfolio.value.filter(item => item.cliente_id === selectedClientId.value)
  })

  // Computed: retorna o portfolio apropriado baseado no modo (real-time ou histórico)
  const displayPortfolio = computed(() => {
    return isHistoricalMode.value ? filteredHistoricalPortfolio.value : filteredPortfolio.value
  })

  // Função auxiliar para buscar apenas rendimentos históricos
  async function fetchHistoricalRendiments(dateStr?: string) {
    if (!user.value) return

    try {
      // Construir query base
      let rendimentosQuery = supabase
        .from('v_ti_transacoes_detalhe')
        .select('tipo_transacao_id, total_movimentar, moeda_codigo, lucros_realizados')
        .in('tipo_transacao_id', [2, 3, 4])

      // Aplicar filtro de data se fornecido (modo histórico)
      if (dateStr) {
        rendimentosQuery = rendimentosQuery.lte('data_liquidacao', dateStr)
      }

      // Aplicar filtro por cliente se selecionado
      if (selectedClientId.value !== null) {
        if (selectedClientId.value === -1) {
          // -1 = "Minhas Transações" (sem cliente associado)
          rendimentosQuery = rendimentosQuery.is('cliente_id', null)
        } else {
          // Filtrar por cliente específico
          rendimentosQuery = rendimentosQuery.eq('cliente_id', selectedClientId.value)
        }
      }

      const { data: rendimentosData } = await rendimentosQuery

      const allHistoricalRendiments = (rendimentosData || []).reduce((acc, tx) => {
        const rateValue = tx.moeda_codigo ? exchangeRates.value[tx.moeda_codigo] : undefined
        const rate = rateValue ?? 1

        if (tx.tipo_transacao_id === 3) {
          // Cupão
          acc.juros_recebidos += (tx.total_movimentar || 0) * rate
        } else if (tx.tipo_transacao_id === 4) {
          // Dividendo
          acc.dividendos_recebidos += (tx.total_movimentar || 0) * rate
        } else if (tx.tipo_transacao_id === 2) {
          // Venda - usar lucros_realizados apenas para lucros_liquidos (card "Lucros Realizados")
          acc.lucros_liquidos += (tx.lucros_realizados || 0) * rate
        }

        // Lucro Total - somar lucros_realizados de todos os tipos (2, 3, 4)
        acc.lucro_total += (tx.lucros_realizados || 0) * rate

        return acc
      }, { juros_recebidos: 0, dividendos_recebidos: 0, lucros_liquidos: 0, lucro_total: 0 })

      // Armazenar os rendimentos históricos totais para uso no summary
      historicalRendiments.value = allHistoricalRendiments
    } catch (error) {
      console.error('Erro ao buscar rendimentos históricos:', error)
      // Em caso de erro, zerar os rendimentos
      historicalRendiments.value = { juros_recebidos: 0, dividendos_recebidos: 0, lucros_liquidos: 0, lucro_total: 0 }
    }
  }

  // Observar mudanças na autenticação para carregar dados automaticamente
  watch(user, (newUser) => {
    if (newUser) {
      fetchPortfolio(true) // Forçar atualização ao logar
    }
  })

  // Observar mudanças no cliente selecionado para recarregar rendimentos históricos
  watch(selectedClientId, async () => {
    if (user.value) {
      // Se já temos dados do portfolio carregados, apenas recarregar rendimentos
      if (portfolio.value.length > 0 || historicalPortfolio.value.length > 0) {
        const dateStr = isHistoricalMode.value ? format(selectedDate.value, 'yyyy-MM-dd') : undefined
        await fetchHistoricalRendiments(dateStr)
      } else {
        // Se não temos dados, fazer reload completo
        if (isHistoricalMode.value) {
          await fetchHistoricalPortfolio(selectedDate.value)
        } else {
          await fetchPortfolio(true)
        }
      }
    }
  })

  function startRealTimeUpdates() {
    if (timer) clearInterval(timer)

    // Atualizar a cada segundo
    timer = setInterval(() => {
      const now = Date.now()

      portfolio.value = portfolio.value.map((item) => {
        // Se não tiver data de cálculo, usa o momento atual como base (0 segundos passados)
        const dataCalculo = item.data_calculo ? new Date(item.data_calculo).getTime() : now
        const secondsElapsed = (now - dataCalculo) / 1000

        // Obter taxa de câmbio para o ativo (default 1 para AOA)
        const rate = item.moeda_codigo && exchangeRates.value[item.moeda_codigo]
          ? exchangeRates.value[item.moeda_codigo]
          : 1

        return calculateRealTimeValues(item, secondsElapsed, rate)
      })
    }, 1000)
  }

  function stopRealTimeUpdates() {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  async function fetchPortfolio(force = false) {
    if (!user.value) return

    if (!force && lastUpdated.value && (Date.now() - lastUpdated.value < 60000)) return

    loading.value = true
    error.value = null
    stopRealTimeUpdates()

    try {
      // 1. Executar requisições em paralelo (usando v1 que já filtra quantidade > 0)
      const [saldosMercado, contasInfo] = await Promise.all([
        getCarteiraSaldosMercado(),
        getContasInfo()
      ])

      // 2. Criar mapas auxiliares
      const contasMap = new Map(contasInfo.map(c => [c.id, c]))

      // 3. Buscar metadados dos ativos
      const assetIds = [...new Set(saldosMercado.map(s => s.ativo_id))]
      let assetsMap: Map<number, unknown> = new Map()

      interface AssetInfo {
        nome_ativo?: string | null
        tipo_ativo?: string | null
        isin?: string | null
        codigo_negociacao?: string | null
        sector?: string | null
        imagem_ativo?: string | null
        moeda_codigo?: string | null
        data_emissao?: string | null
        data_maturidade?: string | null
        taxa_cupao?: number | null
        valor_nominal?: number | null
      }

      if (assetIds.length > 0) {
        const { data: assetsData } = await supabase
          .from('v_ti_ativos_resumo')
          .select('ativo_id, imagem_ativo, isin, codigo_negociacao, nome_ativo, tipo_ativo, taxa_cupao, data_emissao, data_maturidade, valor_nominal, moeda_codigo')
          .in('ativo_id', assetIds)

        const { data: sectorsData } = await supabase
          .from('ti_ativos')
          .select('id, sector')
          .in('id', assetIds)

        if (assetsData) {
          const sectorsMap = new Map((sectorsData || []).map(s => [s.id, s.sector]))
          assetsMap = new Map(assetsData.map(a => [
            a.ativo_id!,
            { ...a, sector: sectorsMap.get(a.ativo_id!) }
          ]))
        }
      }

      // 4. Mapear dados enriquecidos (PortfolioItem)
      // Primeiro passamos para um array temporário para extrair as moedas
      const rawItems = saldosMercado.map((saldo) => {
        // Obter dados complementares
        const contaInfo = contasMap.get(saldo.conta_custodia_id)
        const assetInfo = (assetsMap.get(saldo.ativo_id) as unknown as AssetInfo) || {}

        // Fallback para dados
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const nomeAtivo = (saldo as any).nome_ativo || assetInfo?.nome_ativo || (saldo as any).codigo_negociacao
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tipoAtivo = (saldo as any).tipo_ativo || assetInfo?.tipo_ativo || 'Desconhecido'

        // Construir objeto base (ainda sem cálculos finais de real-time com conversão)
        return {
          // Campos da v1 (sem prefixo out_)
          conta_custodia_id: saldo.conta_custodia_id,
          ativo_id: saldo.ativo_id,
          quantidade: Number(saldo.quantidade),
          preco_medio: Number(saldo.preco_medio),
          valor_investido: Number(saldo.valor_investido),
          data_ultimo_cupao: saldo.data_ultimo_cupao,
          data_proximo_cupao: saldo.data_proximo_cupao,
          dias_corridos: saldo.dias_corridos || 0,
          juros_corridos_brutos: Number(saldo.juros_corridos_brutos || 0),
          juros_corridos_liquidos: Number(saldo.juros_corridos_liquidos || 0),
          data_calculo: saldo.data_calculo,

          // Campos sem prefixo (mantêm-se iguais)
          vm_atual: Number(saldo.vm_atual),
          mais_menos_valias: Number(saldo.mais_menos_valias),
          variacao_vm: Number(saldo.variacao_vm),
          vm_dia_anterior: Number(saldo.vm_dia_anterior),
          ultima_cotacao: saldo.ultima_cotacao,
          cotacao_dia_anterior: saldo.cotacao_dia_anterior,
          variacao_cotacao: saldo.variacao_cotacao,
          variacao_cotacao_pct: saldo.variacao_cotacao_pct,

          // Rendimentos realizados - serão buscados da view v_ti_transacoes_detalhe
          juros_recebidos: 0,
          dividendos_recebidos: 0,

          // Dados de real-time base
          juros_corridos_brutos_seg: Number(saldo.juros_corridos_brutos_seg || 0),
          // Calcular juros líquidos por segundo usando a proporção que já vem do PostgreSQL
          // A proporção (juros_liquidos / juros_brutos) já reflete o IAC calculado por fn_get_taxa_iac
          juros_corridos_liquidos_seg: Number(saldo.juros_corridos_brutos_seg || 0)
            * (Number(saldo.juros_corridos_liquidos || 0) / Number(saldo.juros_corridos_brutos || 1)),

          // Snapshots iniciais
          initial_juros_corridos_brutos: saldo.juros_corridos_brutos,
          initial_juros_corridos_liquidos: saldo.juros_corridos_liquidos,
          initial_vm_atual: saldo.vm_atual,

          // Comissões
          correctora_base: saldo.correctora_base,
          correctora_min: saldo.correctora_min,
          correctora_max: saldo.correctora_max,
          cevama_base: saldo.cevama_base,
          cevama_min: saldo.cevama_min,
          cevama_max: saldo.cevama_max,
          bodiva_base: saldo.bodiva_base,
          bodiva_min: saldo.bodiva_min,
          bodiva_max: saldo.bodiva_max,

          // Dados cadastrais completos
          conta_custodia: contaInfo?.conta ?? null,
          cliente_id: contaInfo?.cliente_id ?? null,
          cliente_nome: contaInfo?.ti_clientes?.nome ?? null,
          correctora: contaInfo?.ti_correctoras?.nome ?? null,

          isin: assetInfo?.isin ?? null,
          codigo_negociacao: assetInfo?.codigo_negociacao ?? null,
          nome_ativo: nomeAtivo,
          tipo_ativo: tipoAtivo,
          descricao_tipologia_ativo: null,
          sector: assetInfo?.sector ?? null,
          imagem_ativo: assetInfo?.imagem_ativo ?? null,
          moeda_codigo: assetInfo?.moeda_codigo ?? null, // Importante para taxas
          data_emissao: assetInfo?.data_emissao ?? null,
          data_maturidade: assetInfo?.data_maturidade ?? null,
          taxa_cupao: assetInfo?.taxa_cupao ?? null,
          valor_nominal: assetInfo?.valor_nominal ?? null
        } as PortfolioItem
      })

      // 6. A v1 já filtra quantidade > 0, não precisa filtrar novamente
      // Buscar taxas de câmbio
      if (rawItems.length > 0) {
        await fetchExchangeRates(rawItems)
      } else {
        exchangeRates.value = {}
      }

      // 7. Atualizar estado do portfólio
      portfolio.value = rawItems.map((item) => {
        const rate = item.moeda_codigo && exchangeRates.value[item.moeda_codigo]
          ? exchangeRates.value[item.moeda_codigo]
          : 1
        return calculateRealTimeValues(item, 0, rate)
      })

      // 8. Calcular alocação percentual global
      const totalPortfolioValue = portfolio.value.reduce((sum, item) => sum + item.vm_atual, 0)
      portfolio.value.forEach((item) => {
        item.alocacao_pct = calculateAllocationPercentage(item.vm_atual, totalPortfolioValue)
      })

      // 9. Buscar rendimentos históricos usando função auxiliar
      await fetchHistoricalRendiments()

      lastUpdated.value = Date.now()
      startRealTimeUpdates()
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao carregar portfólio:', e)
    } finally {
      loading.value = false
    }
  }

  // Buscar portfolio histórico para uma data específica
  async function fetchHistoricalPortfolio(date: Date) {
    if (!user.value) return

    loading.value = true
    error.value = null
    stopRealTimeUpdates() // Parar atualizações em tempo real

    try {
      const dateStr = format(date, 'yyyy-MM-dd')

      // Usar a função V1 histórica (f_carteira_posicao_historica)
      const { data: historicalData, error: fetchError } = await supabase
        .rpc('f_carteira_posicao_historica', { p_data: dateStr })

      if (fetchError) throw fetchError

      if (!historicalData || historicalData.length === 0) {
        historicalPortfolio.value = []
        // Zerar rendimentos históricos quando não há dados
        historicalRendiments.value = { juros_recebidos: 0, dividendos_recebidos: 0, lucros_liquidos: 0, lucro_total: 0 }
        return
      }

      // Buscar info das contas para enriquecer dados
      const contasInfo = await getContasInfo()
      const contasMap = new Map(contasInfo.map(c => [c.id, c]))

      // Buscar metadados dos ativos
      const assetIds = [...new Set(historicalData.map(s => s.ativo_id))]
      let assetsMap: Map<number, unknown> = new Map()

      interface AssetInfo {
        nome_ativo?: string | null
        tipo_ativo?: string | null
        isin?: string | null
        codigo_negociacao?: string | null
        sector?: string | null
        imagem_ativo?: string | null
        moeda_codigo?: string | null
        data_emissao?: string | null
        data_maturidade?: string | null
        taxa_cupao?: number | null
        valor_nominal?: number | null
      }

      if (assetIds.length > 0) {
        const { data: assetsData } = await supabase
          .from('v_ti_ativos_resumo')
          .select('ativo_id, imagem_ativo, isin, codigo_negociacao, nome_ativo, tipo_ativo, taxa_cupao, data_emissao, data_maturidade, valor_nominal, moeda_codigo')
          .in('ativo_id', assetIds)

        const { data: sectorsData } = await supabase
          .from('ti_ativos')
          .select('id, sector')
          .in('id', assetIds)

        if (assetsData) {
          const sectorsMap = new Map((sectorsData || []).map(s => [s.id, s.sector]))
          assetsMap = new Map(assetsData.map(a => [
            a.ativo_id!,
            { ...a, sector: sectorsMap.get(a.ativo_id!) }
          ]))
        }
      }

      // 1. Criar itens brutos (Raw Items) - TODOS os dados incluindo quantidade = 0
      const rawItems = historicalData.map((saldo) => {
        const contaInfo = contasMap.get(saldo.conta_custodia_id)
        const assetInfo = (assetsMap.get(saldo.ativo_id) as unknown as AssetInfo) || {}

        // Fallback para dados
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const nomeAtivo = (saldo as any).nome_ativo || assetInfo?.nome_ativo || (saldo as any).codigo_negociacao
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tipoAtivo = (saldo as any).tipo_ativo || assetInfo?.tipo_ativo || 'Desconhecido'

        return {
          conta_custodia_id: saldo.conta_custodia_id,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          conta_custodia: (contaInfo as any)?.conta ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          cliente_id: (contaInfo as any)?.cliente_id ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          cliente_nome: (contaInfo as any)?.ti_clientes?.nome ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          correctora: (contaInfo as any)?.ti_correctoras?.nome ?? null,
          ativo_id: saldo.ativo_id,
          isin: assetInfo?.isin ?? null,
          codigo_negociacao: assetInfo?.codigo_negociacao ?? null,
          nome_ativo: nomeAtivo,
          tipo_ativo: tipoAtivo,
          descricao_tipologia_ativo: null,
          sector: assetInfo?.sector ?? null,
          imagem_ativo: assetInfo?.imagem_ativo ?? null,
          moeda_codigo: assetInfo?.moeda_codigo ?? null,
          data_emissao: assetInfo?.data_emissao ?? null,
          data_maturidade: assetInfo?.data_maturidade ?? null,
          taxa_cupao: assetInfo?.taxa_cupao ?? null,
          valor_nominal: assetInfo?.valor_nominal ?? null,
          quantidade: saldo.quantidade,
          preco_medio: saldo.preco_medio,
          valor_investido: saldo.valor_investido,
          data_ultimo_cupao: saldo.data_ultimo_cupao,
          data_proximo_cupao: saldo.data_proximo_cupao,
          dias_corridos: saldo.dias_corridos,
          juros_corridos_brutos: saldo.juros_corridos_brutos,
          juros_corridos_liquidos: saldo.juros_corridos_liquidos,
          cotacao_dia_anterior: saldo.cotacao_dia_anterior,
          ultima_cotacao: saldo.ultima_cotacao,
          variacao_cotacao: saldo.variacao_cotacao,
          variacao_cotacao_pct: saldo.variacao_cotacao_pct,
          vm_dia_anterior: saldo.vm_dia_anterior,
          vm_atual: saldo.vm_atual,
          variacao_vm: saldo.variacao_vm,
          mais_menos_valias: saldo.mais_menos_valias,

          // Rendimentos realizados - serão buscados da view v_ti_transacoes_detalhe
          juros_recebidos: 0,
          dividendos_recebidos: 0,

          // Campos essenciais para cálculo
          bodiva_base: saldo.bodiva_base,
          bodiva_min: saldo.bodiva_min,
          bodiva_max: saldo.bodiva_max,
          correctora_base: saldo.correctora_base,
          correctora_min: saldo.correctora_min,
          correctora_max: saldo.correctora_max,
          cevama_base: saldo.cevama_base,
          cevama_min: saldo.cevama_min,
          cevama_max: saldo.cevama_max,
          data_calculo: saldo.data_calculo,

          // Inicializadores para o cálculo funcionar (valores estáticos do snapshot histórico)
          initial_juros_corridos_brutos: saldo.juros_corridos_brutos,
          initial_juros_corridos_liquidos: saldo.juros_corridos_liquidos,
          initial_vm_atual: saldo.vm_atual,

          // Zera incrementos de tempo real (pois é histórico)
          juros_corridos_brutos_seg: 0,
          juros_corridos_liquidos_seg: 0
        } as PortfolioItem
      })

      // 2. Buscar taxas de câmbio necessárias
      if (rawItems.length > 0) {
        await fetchExchangeRates(rawItems)
      }

      // 3. A v1 histórica já filtra quantidade > 0
      // Processar itens usando a lógica padrão de cálculo (que aplica taxas)
      const processedItems = rawItems.map((item) => {
        const rate = item.moeda_codigo && exchangeRates.value[item.moeda_codigo]
          ? exchangeRates.value[item.moeda_codigo]
          : 1

        // Usa calculateRealTimeValues com 0 segundos decorridos
        // Isso aplica a mesma lógica de comissões (conversão de min/max) da visualização em tempo real
        return calculateRealTimeValues(item, 0, rate)
      })

      // 4. Calcular alocação percentual
      const totalValue = processedItems.reduce((sum, item) => sum + item.vm_atual, 0)
      processedItems.forEach((item) => {
        item.alocacao_pct = calculateAllocationPercentage(item.vm_atual, totalValue)
      })

      // 5. Armazenar portfolio histórico
      historicalPortfolio.value = processedItems

      // 6. Buscar rendimentos históricos usando função auxiliar
      await fetchHistoricalRendiments(dateStr)
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao carregar portfólio histórico:', (e as Error).message || e)
    } finally {
      loading.value = false
    }
  }

  // Action para definir a data selecionada
  async function setSelectedDate(date: Date) {
    selectedDate.value = date

    if (isToday(date)) {
      // Modo tempo real: usar fetchPortfolio normal
      historicalPortfolio.value = []
      await fetchPortfolio(true)
    } else {
      // Modo histórico: buscar dados da data específica
      await fetchHistoricalPortfolio(date)
    }
  }

  // Getter para portfólio agregado
  const getAggregatedPortfolio = computed(() => {
    const aggregated: Record<number, PortfolioItem> = {}

    // Usa displayPortfolio para permitir agregação correta tanto em tempo real quanto histórico
    displayPortfolio.value.forEach((item) => {
      if (!aggregated[item.ativo_id]) {
        // Clonar o item para não modificar o original
        aggregated[item.ativo_id] = {
          ...item,
          // Zerar campos específicos de conta/cliente
          conta_custodia_id: 0,
          conta_custodia: null,
          cliente_id: null,
          cliente_nome: null,
          correctora: null,
          // Inicializar acumuladores
          quantidade: 0,
          valor_investido: 0,
          juros_corridos_brutos: 0,
          juros_corridos_liquidos: 0,
          comissao_bodiva: 0,
          comissao_correctora: 0,
          comissao_cevama: 0,
          total_comissoes: 0,
          variacao_vm: 0,
          vm_atual: 0,
          vm_liquido: 0,
          valias_liquidas: 0,
          mais_menos_valias: 0,
          // Rendimentos realizados
          juros_recebidos: 0,
          dividendos_recebidos: 0
        }
      }

      const agg = aggregated[item.ativo_id]!

      // Somar valores
      agg.quantidade += item.quantidade
      agg.valor_investido += item.valor_investido
      agg.juros_corridos_brutos += item.juros_corridos_brutos
      agg.juros_corridos_liquidos += item.juros_corridos_liquidos
      if (item.comissao_bodiva) agg.comissao_bodiva = (agg.comissao_bodiva || 0) + item.comissao_bodiva
      if (item.comissao_correctora) agg.comissao_correctora = (agg.comissao_correctora || 0) + item.comissao_correctora
      if (item.comissao_cevama) agg.comissao_cevama = (agg.comissao_cevama || 0) + item.comissao_cevama
      if (item.total_comissoes) agg.total_comissoes = (agg.total_comissoes || 0) + item.total_comissoes
      agg.variacao_vm += item.variacao_vm
      agg.vm_atual += item.vm_atual
      if (item.vm_liquido) agg.vm_liquido = (agg.vm_liquido || 0) + item.vm_liquido
      if (item.valias_liquidas) agg.valias_liquidas = (agg.valias_liquidas || 0) + item.valias_liquidas
      agg.mais_menos_valias += item.mais_menos_valias
      // Somar rendimentos realizados
      agg.juros_recebidos = (agg.juros_recebidos || 0) + (item.juros_recebidos || 0)
      agg.dividendos_recebidos = (agg.dividendos_recebidos || 0) + (item.dividendos_recebidos || 0)
    })

    // Calcular médias ponderadas e retornar array
    const aggregatedArray = Object.values(aggregated).map((item) => {
      if (item.quantidade > 0) {
        const precoBasico = item.valor_investido / item.quantidade

        const tiposObrigacoes = ['OT-NR', 'OT-TX', 'OT-TV', 'OT-ME', 'Obrigações Corporativas']
        if (item.tipo_ativo && tiposObrigacoes.includes(item.tipo_ativo) && item.valor_nominal && item.valor_nominal > 0) {
          item.preco_medio = (precoBasico / item.valor_nominal) * 100
        } else {
          item.preco_medio = precoBasico
        }
      }
      return item
    })

    // Calcular alocação percentual para cada ativo agregado
    const totalAggregatedValue = aggregatedArray.reduce((sum, item) => sum + item.vm_atual, 0)
    aggregatedArray.forEach((item) => {
      item.alocacao_pct = calculateAllocationPercentage(item.vm_atual, totalAggregatedValue)
    })

    return aggregatedArray
  })

  // Getter para portfólio agregado FILTRADO por cliente (considera modo histórico)
  const filteredAggregatedPortfolio = computed(() => {
    const aggregated: Record<number, PortfolioItem> = {}

    // Usa displayPortfolio para considerar tanto o modo tempo real quanto histórico
    displayPortfolio.value.forEach((item) => {
      if (!aggregated[item.ativo_id]) {
        // Clonar o item para não modificar o original
        aggregated[item.ativo_id] = {
          ...item,
          // Zerar campos específicos de conta/cliente
          conta_custodia_id: 0,
          conta_custodia: null,
          cliente_id: null,
          cliente_nome: null,
          correctora: null,
          // Inicializar acumuladores
          quantidade: 0,
          valor_investido: 0,
          juros_corridos_brutos: 0,
          juros_corridos_liquidos: 0,
          comissao_bodiva: 0,
          comissao_correctora: 0,
          comissao_cevama: 0,
          total_comissoes: 0,
          variacao_vm: 0,
          vm_atual: 0,
          vm_liquido: 0,
          valias_liquidas: 0,
          mais_menos_valias: 0,
          // Rendimentos realizados
          juros_recebidos: 0,
          dividendos_recebidos: 0
        }
      }

      const agg = aggregated[item.ativo_id]!

      // Somar valores
      agg.quantidade += item.quantidade
      agg.valor_investido += item.valor_investido
      agg.juros_corridos_brutos += item.juros_corridos_brutos
      agg.juros_corridos_liquidos += item.juros_corridos_liquidos
      if (item.comissao_bodiva) agg.comissao_bodiva = (agg.comissao_bodiva || 0) + item.comissao_bodiva
      if (item.comissao_correctora) agg.comissao_correctora = (agg.comissao_correctora || 0) + item.comissao_correctora
      if (item.comissao_cevama) agg.comissao_cevama = (agg.comissao_cevama || 0) + item.comissao_cevama
      if (item.total_comissoes) agg.total_comissoes = (agg.total_comissoes || 0) + item.total_comissoes
      agg.variacao_vm += item.variacao_vm
      agg.vm_atual += item.vm_atual
      if (item.vm_liquido) agg.vm_liquido = (agg.vm_liquido || 0) + item.vm_liquido
      if (item.valias_liquidas) agg.valias_liquidas = (agg.valias_liquidas || 0) + item.valias_liquidas
      agg.mais_menos_valias += item.mais_menos_valias
      // Somar rendimentos realizados
      agg.juros_recebidos = (agg.juros_recebidos || 0) + (item.juros_recebidos || 0)
      agg.dividendos_recebidos = (agg.dividendos_recebidos || 0) + (item.dividendos_recebidos || 0)
    })

    // Calcular médias ponderadas e retornar array
    const aggregatedArray = Object.values(aggregated).map((item) => {
      if (item.quantidade > 0) {
        const precoBasico = item.valor_investido / item.quantidade

        const tiposObrigacoes = ['OT-NR', 'OT-TX', 'OT-TV', 'OT-ME', 'Obrigações Corporativas']
        if (item.tipo_ativo && tiposObrigacoes.includes(item.tipo_ativo) && item.valor_nominal && item.valor_nominal > 0) {
          item.preco_medio = (precoBasico / item.valor_nominal) * 100
        } else {
          item.preco_medio = precoBasico
        }
      }
      return item
    })

    // Calcular alocação percentual para cada ativo agregado
    const totalAggregatedValue = aggregatedArray.reduce((sum, item) => sum + item.vm_atual, 0)
    aggregatedArray.forEach((item) => {
      item.alocacao_pct = calculateAllocationPercentage(item.vm_atual, totalAggregatedValue)
    })

    return aggregatedArray
  })

  return {
    portfolio,
    filteredPortfolio,
    displayPortfolio,
    historicalPortfolio,
    loading,
    error,
    selectedClientId,
    selectedDate,
    isHistoricalMode,
    exchangeRates,
    ratesLoading,
    historicalRendiments,
    fetchPortfolio,
    fetchHistoricalPortfolio,
    fetchHistoricalRendiments,
    setSelectedClient,
    setSelectedDate,
    startRealTimeUpdates,
    stopRealTimeUpdates,
    getAggregatedPortfolio,
    filteredAggregatedPortfolio
  }
})
