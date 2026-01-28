/**
 * Composable para gerenciar cache de dados
 * Usa useState do Nuxt para cache compartilhado e reativo
 *
 * Requisito 3.2: Cache para reduzir tempo de carregamento
 */

interface CacheEntry<T> {
  data: T
  timestamp: number
  userId: string
}

interface CacheOptions {
  ttl?: number // Time to live em milissegundos (padrão: 5 minutos)
  forceRefresh?: boolean // Forçar atualização ignorando cache
}

export const useDataCache = () => {
  // Cache compartilhado usando useState do Nuxt
  const accountsCache = useState<CacheEntry<unknown[]> | null>('cache:accounts', () => null)
  const transactionsCache = useState<CacheEntry<unknown[]> | null>('cache:transactions', () => null)

  const user = useSupabaseUser()

  // Limpar cache quando o usuário fizer logout
  watch(user, (newUser, oldUser) => {
    // Se havia um usuário e agora não há mais (logout)
    if (oldUser && !newUser) {
      accountsCache.value = null
      transactionsCache.value = null
    }
  })

  /**
   * Verifica se o cache é válido
   */
  const isCacheValid = <T>(
    cache: CacheEntry<T> | null,
    ttl: number = 5 * 60 * 1000 // 5 minutos padrão
  ): boolean => {
    if (!cache || !user.value) return false

    // Verificar se é do mesmo usuário
    if (cache.userId !== user.value.id) return false

    // Verificar se não expirou
    const now = Date.now()
    return (now - cache.timestamp) < ttl
  }

  /**
   * Buscar contas com cache
   */
  const getCachedAccounts = async <T>(
    fetchFn: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<T> => {
    const { ttl = 5 * 60 * 1000, forceRefresh = false } = options

    // Se forceRefresh ou cache inválido, buscar dados
    if (forceRefresh || !isCacheValid(accountsCache.value, ttl)) {
      const data = await fetchFn()

      // Atualizar cache
      if (user.value) {
        accountsCache.value = {
          data: data as unknown[],
          timestamp: Date.now(),
          userId: user.value.id
        }
      }

      return data
    }

    // Retornar dados do cache
    return accountsCache.value!.data as T
  }

  /**
   * Buscar transações com cache
   */
  const getCachedTransactions = async <T>(
    fetchFn: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<T> => {
    const { ttl = 5 * 60 * 1000, forceRefresh = false } = options

    // Se forceRefresh ou cache inválido, buscar dados
    if (forceRefresh || !isCacheValid(transactionsCache.value, ttl)) {
      const data = await fetchFn()

      // Atualizar cache
      if (user.value) {
        transactionsCache.value = {
          data: data as unknown[],
          timestamp: Date.now(),
          userId: user.value.id
        }
      }

      return data
    }

    // Retornar dados do cache
    return transactionsCache.value!.data as T
  }

  /**
   * Invalidar cache de contas
   */
  const invalidateAccountsCache = () => {
    accountsCache.value = null
  }

  /**
   * Invalidar cache de transações
   */
  const invalidateTransactionsCache = () => {
    transactionsCache.value = null
  }

  /**
   * Invalidar todo o cache
   */
  const invalidateAllCache = () => {
    accountsCache.value = null
    transactionsCache.value = null
  }

  /**
   * Verificar se há cache válido para contas
   */
  const hasValidAccountsCache = (ttl?: number): boolean => {
    return isCacheValid(accountsCache.value, ttl)
  }

  /**
   * Verificar se há cache válido para transações
   */
  const hasValidTransactionsCache = (ttl?: number): boolean => {
    return isCacheValid(transactionsCache.value, ttl)
  }

  return {
    getCachedAccounts,
    getCachedTransactions,
    invalidateAccountsCache,
    invalidateTransactionsCache,
    invalidateAllCache,
    hasValidAccountsCache,
    hasValidTransactionsCache
  }
}
