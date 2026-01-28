import type { Database } from '~/types/database.types'
import type { Transaction, TransactionInsert, TransactionUpdate, TransactionWithRelations, TransactionDetail } from '~/types/shared/Transaction'

export const useTransactions = () => {
  const supabase = useSupabaseClient<Database>()
  const user = useSupabaseUser()
  const { invalidateTransactionsCache } = useDataCache()

  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * Criar nova transação
   */
  async function createTransaction(transaction: TransactionInsert): Promise<Transaction | null> {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return null
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: insertError } = await supabase
        .from('ti_transacoes')
        .insert(transaction as never)
        .select()
        .single()

      if (insertError) throw insertError

      // Invalidar cache após criar transação (Requisito 3.2)
      invalidateTransactionsCache()

      return data as Transaction
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao criar transação:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * Buscar transação por ID
   */
  async function getTransactionById(id: number): Promise<TransactionWithRelations | null> {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return null
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .from('ti_transacoes')
        .select(`
          *,
          ti_conta_custodia (
            conta,
            ti_correctoras (nome)
          ),
          ti_ativos (
            codigo_negociacao
          ),
          ti_tipo_transacoes (nome)
        `)
        .eq('id', id)
        .single()

      if (fetchError) throw fetchError

      return data as TransactionWithRelations
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar transação:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * Buscar transações por conta de custódia
   */
  async function getTransactionsByAccount(contaCustodiaId: number): Promise<TransactionWithRelations[]> {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return []
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .from('ti_transacoes')
        .select(`
          *,
          ti_conta_custodia (
            conta,
            ti_correctoras (nome)
          ),
          ti_ativos (
            codigo_negociacao
          ),
          ti_tipo_transacoes (nome)
        `)
        .eq('conta_custodia_id', contaCustodiaId)
        .order('data_liquidacao', { ascending: false })

      if (fetchError) throw fetchError

      return data as TransactionWithRelations[]
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar transações:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * Buscar todas as transações do usuário
   */
  async function getAllTransactions(): Promise<TransactionWithRelations[]> {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return []
    }

    loading.value = true
    error.value = null

    try {
      // Nota: Filtro de user_id removido - as políticas RLS da tabela ti_transacoes
      // já garantem que apenas transações de contas com acesso sejam retornadas
      const { data, error: fetchError } = await supabase
        .from('ti_transacoes')
        .select(`
          *,
          ti_conta_custodia!inner (
            conta,
            ti_correctoras (nome)
          ),
          ti_ativos (
            codigo_negociacao
          ),
          ti_tipo_transacoes (nome)
        `)
        .order('data_liquidacao', { ascending: false })

      if (fetchError) throw fetchError

      return data as TransactionWithRelations[]
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar transações:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * Atualizar transação
   */
  async function updateTransaction(id: number, updates: TransactionUpdate): Promise<Transaction | null> {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return null
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: updateError } = await supabase
        .from('ti_transacoes')
        .update(updates as never)
        .eq('id', id)
        .select()
        .single()

      if (updateError) throw updateError

      // Invalidar cache após atualizar transação (Requisito 3.2)
      invalidateTransactionsCache()

      return data as Transaction
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao atualizar transação:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * Deletar transação
   */
  async function deleteTransaction(id: number): Promise<boolean> {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return false
    }

    loading.value = true
    error.value = null

    try {
      const { error: deleteError } = await supabase
        .from('ti_transacoes')
        .delete()
        .eq('id', id)

      if (deleteError) throw deleteError

      // Invalidar cache após deletar transação (Requisito 3.2)
      invalidateTransactionsCache()

      return true
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao deletar transação:', e)
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Buscar transações detalhadas da view
   * @param force - Forçar atualização ignorando cache
   */
  async function getAllTransactionsDetail(force = false): Promise<TransactionDetail[]> {
    if (!user.value) {
      error.value = 'Usuário não autenticado'
      return []
    }

    loading.value = true
    error.value = null

    try {
      const { getCachedTransactions } = useDataCache()

      // Usar cache com TTL de 24 horas (86400000 ms)
      // Cache só será invalidado quando criar/atualizar/deletar transações
      const data = await getCachedTransactions<TransactionDetail[]>(
        async () => {
          // Nota: A view v_ti_transacoes_detalhe já aplica RLS
          // para retornar apenas transações de contas que o usuário tem acesso

          // Implementar paginação automática para superar limite de 1000 linhas do Supabase
          const BATCH_SIZE = 1000
          let allTransactions: TransactionDetail[] = []
          let start = 0
          let hasMore = true

          while (hasMore) {
            const { data, error: fetchError } = await supabase
              .from('v_ti_transacoes_detalhe')
              .select('*', { count: 'exact' })
              .order('data_liquidacao', { ascending: false })
              .range(start, start + BATCH_SIZE - 1)

            if (fetchError) throw fetchError

            const batch = (data || []) as TransactionDetail[]
            allTransactions = [...allTransactions, ...batch]

            // Continuar se o lote retornou exatamente BATCH_SIZE itens
            hasMore = batch.length === BATCH_SIZE
            start += BATCH_SIZE
          }

          // Ajustar taxa de cupão (vem em decimal do banco, converter para %)
          return allTransactions.map(t => ({
            ...t,
            taxa_cupao: t.taxa_cupao ? t.taxa_cupao * 100 : t.taxa_cupao
          }))
        },
        {
          ttl: 24 * 60 * 60 * 1000, // 24 horas
          forceRefresh: force
        }
      )

      return data
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar transações detalhadas:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    createTransaction,
    getTransactionById,
    getTransactionsByAccount,
    getAllTransactions,
    getAllTransactionsDetail,
    updateTransaction,
    deleteTransaction
  }
}
