import type { CustodyAccount, CreateCustodyAccountDTO, UpdateCustodyAccountDTO, CreateCustodyAccountResponse } from '~/types/shared/CustodyAccount'
import type { Database } from '~/types/database.types'

export const useCustodyAccounts = () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = useSupabaseClient<Database>() as any
  const { getCachedAccounts, invalidateAccountsCache } = useDataCache()

  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * Função interna para buscar contas do Supabase
   */
  async function fetchAccountsFromDb(): Promise<CustodyAccount[]> {
    const { data: { session } } = await supabase.auth.getSession()

    if (!session?.user) {
      throw new Error('Usuário não autenticado')
    }

    // Buscar IDs das contas que o usuário tem acesso
    const { data: accessData, error: accessError } = await supabase
      .from('ti_conta_custodia_acessos')
      .select('conta_custodia_id')
      .eq('user_id', session.user.id)

    if (accessError) throw accessError

    const accountIds = (accessData as Array<{ conta_custodia_id: number }> | null)?.map(a => a.conta_custodia_id) || []

    // Buscar contas próprias OU contas com acesso
    const { data, error: fetchError } = await supabase
      .from('ti_conta_custodia')
      .select(`
        *,
        ti_correctoras (
          nome
        ),
        ti_clientes (
          nome
        )
      `)
      .or(`user_id.eq.${session.user.id},id.in.(${accountIds.join(',')})`)
      .order('created_at', { ascending: false })

    if (fetchError) throw fetchError

    return data as CustodyAccount[]
  }

  /**
   * Buscar todas as contas de custódia do usuário (com cache)
   * Busca contas próprias + contas que tem acesso (como gestor)
   * @param forceRefresh - Se true, ignora o cache e busca dados frescos
   */
  async function fetchAccounts(forceRefresh = false) {
    loading.value = true
    error.value = null

    try {
      const accounts = await getCachedAccounts<CustodyAccount[]>(
        fetchAccountsFromDb,
        { forceRefresh }
      )
      return accounts
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao buscar contas:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * Criar nova conta de custódia usando RPC do backend
   */
  async function createAccount(account: CreateCustodyAccountDTO) {
    loading.value = true
    error.value = null

    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session?.user) {
        error.value = 'Usuário não autenticado'
        return null
      }

      const { data, error: rpcError } = await supabase.rpc('f_criar_conta_custodia', {
        p_cliente_id: account.cliente_id || null,
        p_conta: account.conta,
        p_correctora_id: account.correctora_id,
        p_descricao: account.descricao || null,
        p_user_id: session.user.id
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any)

      if (rpcError) {
        console.error('Erro ao criar conta:', rpcError)
        throw rpcError
      }

      const response = data as CreateCustodyAccountResponse

      if (!response.success) {
        error.value = response.message
        return null
      }

      // Invalidar cache após criar conta (Requisito 3.2)
      invalidateAccountsCache()

      return response.conta
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao criar conta:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * Atualizar conta de custódia
   */
  async function updateAccount(id: number, updates: UpdateCustodyAccountDTO) {
    loading.value = true
    error.value = null

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const updateData: any = {
        correctora_id: updates.correctora_id,
        conta: updates.conta,
        descricao: updates.descricao
      }

      const { data, error: updateError } = await supabase
        .from('ti_conta_custodia')
        .update(updateData)
        .eq('id', id)
        .select()
        .single()

      if (updateError) throw updateError

      // Invalidar cache após atualizar conta (Requisito 3.2)
      invalidateAccountsCache()

      return data as CustodyAccount
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao atualizar conta:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * Deletar conta de custódia
   */
  async function deleteAccount(id: number) {
    loading.value = true
    error.value = null

    try {
      const { error: deleteError } = await supabase
        .from('ti_conta_custodia')
        .delete()
        .eq('id', id)

      if (deleteError) throw deleteError

      // Invalidar cache após deletar conta (Requisito 3.2)
      invalidateAccountsCache()

      return true
    } catch (e: unknown) {
      error.value = (e as Error).message
      console.error('Erro ao deletar conta:', e)
      return false
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    fetchAccounts,
    createAccount,
    updateAccount,
    deleteAccount
  }
}
