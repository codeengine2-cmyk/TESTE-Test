import { ref, computed, watch } from 'vue'
import type { Ref } from 'vue'
import type { AssetSelectOption } from '~/types/shared/Asset'

/**
 * Tipos de ativos que são obrigações (usam PM em percentagem)
 * Fórmula: Custo = Quantidade × (PM / 100) × Valor Nominal
 */
const BOND_TYPES = ['OT-NR', 'OT-TX', 'OT-TV', 'OT-ME', 'Obrigações Corporativas', 'BT']

/**
 * Composable para cálculo de lucros realizados em vendas
 * Busca o preço médio dirty (com juros acumulados) e calcula custo/lucro estimado
 */
export function useTransactionFormProfitCalculation(
  transactionType: Ref<string>,
  custodyAccount: Ref<number | undefined>,
  asset: Ref<AssetSelectOption | undefined>,
  quantity: Ref<string>,
  operationTotal: Ref<number | null>,
  isLoadingEdit: Ref<boolean>
) {
  const supabase = useSupabaseClient()

  // Estados
  const precoMedio = ref<number | null>(null)
  const quantidadeDisponivel = ref<number | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * Verifica se é uma venda
   */
  const isVenda = computed(() => transactionType.value === 'venda')

  /**
   * Verifica se o ativo selecionado é uma obrigação
   */
  const isBond = computed(() => {
    if (!asset.value?.tipo_nome) return false
    return BOND_TYPES.includes(asset.value.tipo_nome)
  })

  /**
   * Quantidade numérica parseada
   */
  const quantityNumber = computed(() => {
    if (!quantity.value) return 0
    // Remove espaços e converte vírgula para ponto
    const cleaned = quantity.value.replace(/\s/g, '').replace(',', '.')
    return parseFloat(cleaned) || 0
  })

  /**
   * Custo de compra estimado (usando preço médio dirty)
   * - Obrigações: Qtd × (PM Dirty / 100) × Valor Nominal
   * - Ações/Outros: Qtd × PM Dirty
   * - Se PM Dirty é NULL: assume 0
   */
  const custoCompra = computed(() => {
    if (!isVenda.value) return null
    if (quantityNumber.value <= 0) return null

    const pm = precoMedio.value ?? 0 // Se NULL, assume 0

    // DEBUG: Log dos valores usados no cálculo
    console.log('=== CÁLCULO CUSTO COMPRA ===')
    console.log('Tipo Ativo:', asset.value?.tipo_nome)
    console.log('É Obrigação:', isBond.value)
    console.log('Preço Médio (PM):', precoMedio.value, '→ usado:', pm)
    console.log('Quantidade:', quantityNumber.value)
    console.log('Valor Nominal:', asset.value?.valor_nominal)

    if (isBond.value) {
      const valorNominal = asset.value?.valor_nominal ?? 0
      const custo = quantityNumber.value * (pm / 100) * valorNominal
      console.log('Fórmula: Qtd × (PM / 100) × VN')
      console.log(`Cálculo: ${quantityNumber.value} × (${pm} / 100) × ${valorNominal} = ${custo}`)
      console.log('============================')
      return custo
    } else {
      const custo = quantityNumber.value * pm
      console.log('Fórmula: Qtd × PM')
      console.log(`Cálculo: ${quantityNumber.value} × ${pm} = ${custo}`)
      console.log('============================')
      return custo
    }
  })

  /**
   * Validação de saldo suficiente para venda
   */
  const saldoSuficiente = computed(() => {
    if (!isVenda.value) return true // Não é venda, sempre válido
    if (quantidadeDisponivel.value === null) return true // Ainda não carregou, assume válido
    if (quantityNumber.value <= 0) return true // Quantidade inválida, deixa outras validações tratarem

    return quantidadeDisponivel.value >= quantityNumber.value
  })

  /**
   * Mensagem de erro para saldo insuficiente
   */
  const mensagemSaldoInsuficiente = computed(() => {
    if (saldoSuficiente.value) return null

    const disponivel = quantidadeDisponivel.value ?? 0
    const tentandoVender = quantityNumber.value

    return `Saldo insuficiente. Tem ${disponivel} unidades disponíveis, mas está a tentar vender ${tentandoVender}.`
  })

  /**
   * Lucro/Prejuízo estimado
   * Fórmula: Total a Receber - Custo de Compra
   */
  const lucroEstimado = computed(() => {
    if (!isVenda.value) return null
    if (operationTotal.value === null || custoCompra.value === null) return null

    const lucro = operationTotal.value - custoCompra.value

    // DEBUG: Log do cálculo de lucro
    console.log('=== CÁLCULO LUCRO ESTIMADO ===')
    console.log('Total a Receber:', operationTotal.value)
    console.log('Custo de Compra:', custoCompra.value)
    console.log(`Lucro: ${operationTotal.value} - ${custoCompra.value} = ${lucro}`)
    console.log('==============================')

    return lucro
  })

  /**
   * Formatador de valores monetários
   */
  const formatCurrency = (value: number | null): string => {
    if (value === null) return '—'
    return new Intl.NumberFormat('pt-AO', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value)
  }

  // Valores formatados para display
  const custoCompraDisplay = computed(() => formatCurrency(custoCompra.value))
  const lucroEstimadoDisplay = computed(() => formatCurrency(lucroEstimado.value))

  /**
   * Busca o preço médio histórico do ativo na carteira
   */
  async function fetchPrecoMedio() {
    if (!custodyAccount.value || !asset.value?.id) {
      precoMedio.value = null
      return
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: rpcError } = await supabase
        .rpc('f_carteira_saldos')
        .eq('out_conta_custodia_id', custodyAccount.value)
        .eq('out_ativo_id', asset.value.id)
        .single()

      if (rpcError) {
        // PGRST116 = nenhum resultado encontrado (ativo não existe na carteira)
        if (rpcError.code === 'PGRST116') {
          precoMedio.value = null // Será tratado como 0 no cálculo
        } else {
          console.error('Erro ao buscar preço médio:', rpcError)
          error.value = 'Erro ao buscar preço médio'
        }
        return
      }

      precoMedio.value = data?.out_preco_medio_dirty ?? null
      quantidadeDisponivel.value = data?.out_quantidade ?? null

      // DEBUG: Log do preço médio obtido
      console.log('=== PREÇO MÉDIO DIRTY OBTIDO ===')
      console.log('Conta Custódia ID:', custodyAccount.value)
      console.log('Ativo ID:', asset.value?.id)
      console.log('Ativo Nome:', asset.value?.label)
      console.log('Preço Médio Dirty:', data?.out_preco_medio_dirty)
      console.log('Preço Médio Clean:', data?.out_preco_medio)
      console.log('Quantidade Disponível:', data?.out_quantidade)
      console.log('=================================')
    } catch (err) {
      console.error('Erro ao buscar preço médio:', err)
      error.value = 'Erro ao buscar preço médio'
    } finally {
      loading.value = false
    }
  }

  /**
   * Watch para buscar PM quando mudar conta/ativo (apenas em vendas)
   * Ignora durante carregamento de edição
   */
  watch(
    [transactionType, custodyAccount, asset],
    async ([tipo, conta, ativo]) => {
      // Ignorar durante carregamento de edição
      if (isLoadingEdit.value) return

      // Só buscar se for venda e tiver conta + ativo
      if (tipo === 'venda' && conta && ativo?.id) {
        await fetchPrecoMedio()
      } else {
        precoMedio.value = null
        quantidadeDisponivel.value = null
      }
    },
    { immediate: true }
  )

  return {
    // Estados
    precoMedio,
    quantidadeDisponivel,
    loading,
    error,

    // Computed
    isVenda,
    isBond,
    custoCompra,
    lucroEstimado,

    // Validações
    saldoSuficiente,
    mensagemSaldoInsuficiente,

    // Display
    custoCompraDisplay,
    lucroEstimadoDisplay,

    // Métodos
    fetchPrecoMedio
  }
}
