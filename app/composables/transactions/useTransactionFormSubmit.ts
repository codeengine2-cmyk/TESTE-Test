import type { Ref } from 'vue'
import type { TransactionWithRelations } from '~/types/shared/Transaction'
import type { AssetSelectOption } from '~/types/shared/Asset'

export const useTransactionFormSubmit = (
  formState: {
    custodyAccount: Ref<number | undefined>
    asset: Ref<AssetSelectOption | undefined>
    settlementDate: Ref<Date | undefined>
    quantity: Ref<string>
    price: Ref<string>
    transactionType: Ref<string>
    market: Ref<string>
    accruedInterest: Ref<number | null>
    iac: Ref<number | null>
    netAccruedInterest: Ref<number | null>
    commissions: Ref<{ correctora: number, cevama: number, bodiva: number, total: number } | null>
    operationTotal: Ref<number | null>
  },
  context: {
    isEditing: Ref<boolean>
    transaction: Ref<TransactionWithRelations | undefined>
  },
  callbacks: {
    onSaved: () => void
  }
) => {
  const supabase = useSupabaseClient()
  const toast = useToast()
  const { createTransaction, updateTransaction, loading: savingTransaction, error: transactionsError } = useTransactions()

  const handleSubmit = async () => {
    // Validação básica
    if (!formState.custodyAccount.value || !formState.asset.value || !formState.settlementDate.value || !formState.quantity.value || !formState.price.value) {
      toast.add({
        title: 'Campos obrigatórios',
        description: 'Por favor, preencha todos os campos obrigatórios',
        color: 'error'
      })
      return
    }

    const quantityNumber = parseFloat(formState.quantity.value.replace(/\s/g, '').replace(',', '.'))

    // Busca o ID do tipo de transação
    const { data: tipoTransacao } = await supabase
      .from('ti_tipo_transacoes')
      .select('id')
      .ilike('nome', formState.transactionType.value)
      .single()

    if (!tipoTransacao) {
      toast.add({
        title: 'Erro',
        description: 'Tipo de transação não encontrado',
        color: 'error'
      })
      return
    }

    // Prepara os dados da transação
    const priceNumber = parseFloat(formState.price.value.replace(/\s/g, '').replace(',', '.'))
    const tipoTransacaoData = tipoTransacao as { id: number }

    const transactionData = {
      conta_custodia_id: formState.custodyAccount.value,
      ativo_id: formState.asset.value?.id || formState.asset.value?.value,
      tipo_transacao_id: tipoTransacaoData.id,
      mercado: formState.market.value as 'primário' | 'secundário',
      data_liquidacao: formState.settlementDate.value.toISOString(),
      quantidade: quantityNumber,
      preco: priceNumber,
      juros_corridos_brutos: formState.accruedInterest.value || 0,
      iac: formState.iac.value || 0,
      juros_corridos_liquidos: formState.netAccruedInterest.value || 0,
      comissao_correctora: formState.commissions.value?.correctora || 0,
      comissao_cevama: formState.commissions.value?.cevama || 0,
      comissao_bodiva: formState.commissions.value?.bodiva || 0,
      iva: formState.commissions.value ? (formState.commissions.value.total * 0.14) : 0,
      total_movimentar: formState.operationTotal.value || 0
    }

    let result

    if (context.isEditing.value && context.transaction.value) {
      // Atualizar transação existente
      result = await updateTransaction(context.transaction.value.transacao_id || context.transaction.value.id, transactionData)
    } else {
      // Criar nova transação
      result = await createTransaction(transactionData)
    }

    if (result) {
      toast.add({
        title: 'Sucesso',
        description: context.isEditing.value ? 'Transação atualizada com sucesso' : 'Transação registrada com sucesso',
        color: 'success'
      })
      callbacks.onSaved()
    } else {
      // Verificar se é erro de saldo insuficiente do trigger
      const errorMessage = context.isEditing.value ? 'Erro ao atualizar transação' : 'Erro ao salvar transação'

      let description = errorMessage
      if (transactionsError.value && transactionsError.value.includes('Saldo Insuficiente')) {
        description = transactionsError.value
      }

      toast.add({
        title: 'Erro',
        description,
        color: 'error'
      })
    }
  }

  return {
    handleSubmit,
    savingTransaction
  }
}
