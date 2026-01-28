import { storeToRefs } from 'pinia'
import { useUserProfileStore } from '~/stores/userProfile'
import type { CustodyAccount } from '~/types/shared/CustodyAccount'
import type { TransactionWithRelations, TransactionDetail } from '~/types/shared/Transaction'

// Interface para item temporário do dropdown de contas
interface TemporaryCustodyAccountItem {
  id: number
  label: string
  value: number
}

export const useTransactionFormAccounts = () => {
  // Gestão de perfil e permissões
  const userProfileStore = useUserProfileStore()
  const { isGestor } = storeToRefs(userProfileStore)

  // Estados de seleção
  const custodyAccount = ref<number>()
  const selectedClient = ref<number | undefined>(undefined)
  const selectedTransactionView = ref('own') // 'own' ou 'clients'

  // Dados das contas
  const custodyAccountsData = ref<CustodyAccount[]>([])

  // Item temporário para exibição durante carregamento de edição
  // Usado quando custodyAccount tem valor mas custodyAccountsData ainda está vazio
  const temporaryCustodyAccountItem = ref<TemporaryCustodyAccountItem | null>(null)

  // Flag para indicar que estamos em modo de carregamento de edição
  // Evita que o watch de view/cliente limpe a conta durante o carregamento
  const isLoadingEditMode = ref(false)

  // Composable de busca de contas
  const { fetchAccounts } = useCustodyAccounts()

  // Filtrar contas baseado no modo (gestor) e cliente selecionado
  const filteredCustodyAccountsData = computed(() => {
    // Se não for gestor, retorna todas as contas do usuário (já filtradas pelo fetchAccounts)
    if (!isGestor.value) {
      return custodyAccountsData.value
    }

    // Se for gestor
    if (selectedTransactionView.value === 'own') {
      // Minhas transações: apenas contas sem cliente_id
      return custodyAccountsData.value.filter(acc => !acc.cliente_id)
    } else {
      // Transações de clientes: filtrar por cliente selecionado
      if (selectedClient.value) {
        return custodyAccountsData.value.filter(acc => acc.cliente_id === selectedClient.value)
      }
      return []
    }
  })

  // Opções para o select de contas
  // Inclui item temporário quando contas ainda não foram carregadas mas temos uma seleção
  const custodyAccounts = computed(() => {
    const accountItems = filteredCustodyAccountsData.value.map(account => ({
      id: account.id,
      label: `${account.ti_correctoras?.nome || 'Corretora'} - ${account.conta}`,
      value: account.id
    }))

    // Se temos um item temporário e as contas ainda não foram carregadas,
    // ou se o item temporário não existe na lista carregada, adicionar
    if (temporaryCustodyAccountItem.value && custodyAccount.value) {
      const existsInList = accountItems.some(item => item.id === temporaryCustodyAccountItem.value!.id)
      if (!existsInList) {
        // Adicionar item temporário no início da lista
        return [temporaryCustodyAccountItem.value, ...accountItems]
      }
    }

    return accountItems
  })

  // Função para definir item temporário a partir de uma transação
  // Usado durante carregamento de edição para exibir a conta correta imediatamente
  const setTemporaryCustodyAccountFromTransaction = (transaction: TransactionWithRelations | TransactionDetail) => {
    // Ativar flag de carregamento de edição para evitar que o watch limpe a conta
    isLoadingEditMode.value = true

    // Obter dados da conta a partir da transação
    let accountNumber: string | undefined
    let brokerName: string | undefined
    let accountId: number | undefined

    // TransactionDetail tem campos diretos
    if ('correctora' in transaction && 'conta_custodia' in transaction) {
      accountNumber = transaction.conta_custodia as string
      brokerName = transaction.correctora as string
      accountId = transaction.conta_custodia_id ?? undefined
    } else if (transaction.ti_conta_custodia) {
      // TransactionWithRelations pode ter dados aninhados
      accountNumber = transaction.ti_conta_custodia.conta
      brokerName = transaction.ti_conta_custodia.ti_correctoras?.nome
      accountId = transaction.conta_custodia_id
    }

    if (accountId && accountNumber) {
      temporaryCustodyAccountItem.value = {
        id: accountId,
        label: `${brokerName || 'Corretora'} - ${accountNumber}`,
        value: accountId
      }
    }

    // Desativar flag após um tick para permitir que o loader defina os valores
    nextTick(() => {
      isLoadingEditMode.value = false
    })
  }

  // Limpar item temporário quando as contas são carregadas e contêm a conta selecionada
  const clearTemporaryItemIfLoaded = () => {
    if (temporaryCustodyAccountItem.value && custodyAccountsData.value.length > 0) {
      const existsInData = custodyAccountsData.value.some(
        acc => acc.id === temporaryCustodyAccountItem.value!.id
      )
      if (existsInData) {
        temporaryCustodyAccountItem.value = null
      }
    }
  }

  // Watch para limpar item temporário quando contas são carregadas
  watch(custodyAccountsData, () => {
    clearTemporaryItemIfLoaded()
  })

  // Determinar se o campo de conta deve estar desabilitado
  const isCustodyAccountDisabled = computed(() => {
    return isGestor.value && selectedTransactionView.value === 'clients' && !selectedClient.value
  })

  // Mostrar ClientSelect apenas para gestores na view de clientes
  const showClientSelect = computed(() => {
    return isGestor.value && selectedTransactionView.value === 'clients'
  })

  // Nome da corretora selecionada
  const selectedBrokerName = computed(() => {
    const selectedAccount = filteredCustodyAccountsData.value.find(acc => acc.id === custodyAccount.value)
    return selectedAccount?.ti_correctoras?.nome || ''
  })

  // Watch para limpar conta quando mudar de view ou cliente
  // Não limpa durante carregamento de edição para preservar a seleção
  watch([selectedTransactionView, selectedClient], () => {
    // Ignorar durante carregamento de edição - a conta será definida pelo loader
    if (isLoadingEditMode.value) return

    custodyAccount.value = undefined
  })

  // Função para carregar contas
  const loadAccounts = async () => {
    custodyAccountsData.value = await fetchAccounts()
  }

  return {
    // Refs
    custodyAccount,
    selectedClient,
    selectedTransactionView,
    custodyAccountsData,
    isGestor, // Expondo isGestor se necessário no componente
    temporaryCustodyAccountItem, // Item temporário para exibição durante carregamento

    // Computeds
    custodyAccounts,
    isCustodyAccountDisabled,
    showClientSelect,
    selectedBrokerName,
    filteredCustodyAccountsData,

    // Actions
    loadAccounts,
    setTemporaryCustodyAccountFromTransaction // Definir item temporário a partir de transação
  }
}
