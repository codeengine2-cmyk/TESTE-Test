import type { Ref } from 'vue'
import type { TransactionWithRelations, TransactionDetail } from '~/types/shared/Transaction'
import type { AssetSelectOption } from '~/types/shared/Asset'

// Interface para opções do loader
interface LoaderOptions {
  isLoadingEdit: Ref<boolean>
}

// Interface para estado de comissões
interface CommissionsState {
  commissions: Ref<{
    correctora: number
    cevama: number
    bodiva: number
    total: number
  } | null>
  correctoraCommissionDisplay: Ref<string>
  cevamaCommissionDisplay: Ref<string>
  bodivaCommissionDisplay: Ref<string>
  totalCommissionDisplay: Ref<string>
  ivaDisplay: Ref<string>
  totalWithIvaDisplay: Ref<string>
  operationTotal: Ref<number | null>
  operationTotalDisplay: Ref<string>
}

// Interface para estado de moeda - evita chamadas adicionais ao Supabase
interface CurrencyState {
  assetCurrencyCode: Ref<string>
  exchangeRate: Ref<number | null>
}

// Tipo união para suportar ambos os formatos de transação
type TransactionInput = TransactionWithRelations | TransactionDetail

// Helper para verificar se a transação tem dados completos do ativo (TransactionDetail)
// Isto permite carregamento instantâneo sem chamadas ao Supabase
function hasCompleteAssetData(transaction: TransactionInput): transaction is TransactionDetail {
  return 'codigo_negociacao' in transaction
    && 'tipo_ativo' in transaction
    && transaction.codigo_negociacao !== undefined
}

// Helper para verificar se a transação tem conta_custodia_id diretamente
function hasDirectCustodyAccountId(transaction: TransactionInput): boolean {
  return 'conta_custodia_id' in transaction && transaction.conta_custodia_id !== null
}

// Helper para obter cliente_id da transação
function getClientId(transaction: TransactionInput): number | null {
  if ('cliente_id' in transaction) {
    return transaction.cliente_id ?? null
  }
  return null
}

export const useTransactionFormLoader = (
  formState: {
    transactionType: Ref<string>
    transactionTypeId: Ref<number | null> // ID do tipo de transação original (para edição)
    market: Ref<string>
    custodyAccount: Ref<number | undefined>
    selectedTransactionView: Ref<string>
    selectedClient: Ref<number | undefined>
    asset: Ref<AssetSelectOption | undefined>
    settlementDate: Ref<Date | undefined>
    quantity: Ref<string>
    price: Ref<string>
    accruedInterest: Ref<number | null>
    accruedInterestDisplay: Ref<string>
    iac: Ref<number | null>
    iacDisplay: Ref<string>
    netAccruedInterest: Ref<number | null>
    netAccruedInterestDisplay: Ref<string>
  },
  context: {
    isGestor: Ref<boolean>
  },
  options: LoaderOptions,
  commissionsState?: CommissionsState,
  currencyState?: CurrencyState
) => {
  const { formatInputNumber, formatInputCurrency: formatCurrencyValue } = useFormatters()

  const loadTransactionData = (transaction: TransactionInput) => {
    if (!transaction) return

    // Ativar flag de supressão ANTES de carregar - evita recálculos automáticos
    options.isLoadingEdit.value = true

    try {
      // Preencher ID do tipo de transação original (para edição)
      // IMPORTANTE: Fazer isto PRIMEIRO para que os composables saibam o tipo antes de recalcular
      if ('tipo_transacao_id' in transaction && transaction.tipo_transacao_id !== undefined) {
        formState.transactionTypeId.value = transaction.tipo_transacao_id
      }

      // Tipos básicos - suporta ambos os formatos
      const tipoTransacao = 'tipo_transacao' in transaction
        ? transaction.tipo_transacao
        : null
      formState.transactionType.value = tipoTransacao?.toLowerCase() || 'compra'
      formState.market.value = transaction.mercado || 'secundário'

      // FASE 3: Usar dados diretamente da transação - ZERO chamadas ao Supabase
      // A view v_ti_transacoes_detalhe já inclui todos os dados necessários

      // 1. Conta de custódia - usar ID diretamente (Requirements 5.2, 6.4)
      if (hasDirectCustodyAccountId(transaction)) {
        formState.custodyAccount.value = transaction.conta_custodia_id!

        // Detectar se é transação de cliente usando cliente_id da transação
        const clientId = getClientId(transaction)
        if (clientId && context.isGestor.value) {
          formState.selectedTransactionView.value = 'clients'
          formState.selectedClient.value = clientId
        }
      }

      // 2. Ativo - construir AssetSelectOption diretamente dos dados da transação (Requirements 5.3, 6.4)
      if (hasCompleteAssetData(transaction)) {
        // TransactionDetail tem todos os campos do ativo
        const assetObject: AssetSelectOption = {
          id: transaction.ativo_id,
          value: transaction.ativo_id,
          label: transaction.codigo_negociacao,
          codigo: transaction.codigo_negociacao,
          description: transaction.nome_ativo || undefined,
          tipo_nome: transaction.tipo_ativo,
          valor_nominal: transaction.valor_nominal,
          taxa_cupao: transaction.taxa_cupao,
          periodicidade_cupao: transaction.periodicidade_cupao,
          data_maturidade: transaction.data_maturidade,
          maturidade_em_anos: transaction.maturidade_anos
        }

        formState.asset.value = assetObject

        // 3. Moeda - usar diretamente da transação (Requirements 5.3, 6.4)
        if (currencyState && transaction.moeda_codigo) {
          currencyState.assetCurrencyCode.value = transaction.moeda_codigo
        }
      }

      // Data de liquidação
      const dataLiquidacao = 'data_liquidacao' in transaction ? transaction.data_liquidacao : null
      if (dataLiquidacao) {
        formState.settlementDate.value = new Date(dataLiquidacao)
      }

      // Valores
      formState.quantity.value = formatInputNumber(transaction.quantidade?.toString() || '0', false)

      // Para o preço, usar o valor direto sem formatação adicional
      // O preço já está armazenado no formato correto (ex: 98.5 para OT)
      if (transaction.preco !== null && transaction.preco !== undefined) {
        // Converter para string e trocar ponto por vírgula
        const priceStr = transaction.preco.toString().replace('.', ',')
        formState.price.value = priceStr
      }

      // Juros corridos - usar valores ARMAZENADOS da transação
      // IMPORTANTE: Verificar !== null para permitir valores 0 (zero é válido)
      // Os displays DEVEM ser preenchidos ANTES de isLoadingEdit = false
      // para evitar "piscar" de valores vazios (Requirements 8.1)
      if (transaction.juros_corridos_brutos !== null && transaction.juros_corridos_brutos !== undefined) {
        formState.accruedInterest.value = transaction.juros_corridos_brutos
        formState.accruedInterestDisplay.value = formatCurrencyValue(transaction.juros_corridos_brutos)
      }

      if (transaction.iac !== null && transaction.iac !== undefined) {
        formState.iac.value = transaction.iac
        formState.iacDisplay.value = formatCurrencyValue(transaction.iac)
      }

      if (transaction.juros_corridos_liquidos !== null && transaction.juros_corridos_liquidos !== undefined) {
        formState.netAccruedInterest.value = transaction.juros_corridos_liquidos
        formState.netAccruedInterestDisplay.value = formatCurrencyValue(transaction.juros_corridos_liquidos)
      }

      // Comissões - usar valores ARMAZENADOS da transação (evita chamada à API)
      if (commissionsState && transaction.comissao_correctora !== null) {
        const correctora = transaction.comissao_correctora || 0
        const cevama = transaction.comissao_cevama || 0
        const bodiva = transaction.comissao_bodiva || 0
        const total = correctora + cevama + bodiva
        const iva = transaction.iva || 0
        const totalWithIva = total + iva
        const operationTotal = transaction.total_movimentar || 0

        // Preencher objeto de comissões
        commissionsState.commissions.value = {
          correctora,
          cevama,
          bodiva,
          total
        }

        // Preencher displays formatados
        commissionsState.correctoraCommissionDisplay.value = formatCurrencyValue(correctora)
        commissionsState.cevamaCommissionDisplay.value = formatCurrencyValue(cevama)
        commissionsState.bodivaCommissionDisplay.value = formatCurrencyValue(bodiva)
        commissionsState.totalCommissionDisplay.value = formatCurrencyValue(total)
        commissionsState.ivaDisplay.value = formatCurrencyValue(iva)
        commissionsState.totalWithIvaDisplay.value = formatCurrencyValue(totalWithIva)
        commissionsState.operationTotal.value = operationTotal
        commissionsState.operationTotalDisplay.value = formatCurrencyValue(operationTotal)
      }
    } finally {
      // Desativar flag de supressão APÓS carregar - reativa watchers
      options.isLoadingEdit.value = false
    }
  }

  return {
    loadTransactionData
  }
}
