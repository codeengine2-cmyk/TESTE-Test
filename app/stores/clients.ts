import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Client, ClientInsert, ClientUpdate } from '~/types/shared/Client'
import type { Database } from '~/types/database.types'

export const useClientsStore = defineStore('clients', () => {
  const supabase = useSupabaseClient<Database>()

  // State
  const clients = ref<Client[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const initialized = ref(false)

  // Getters
  const sortedClients = computed(() =>
    [...clients.value].sort((a, b) => a.nome.localeCompare(b.nome))
  )

  const getClientById = computed(() => (id: number) =>
    clients.value.find(client => client.id === id)
  )

  const hasClients = computed(() => clients.value.length > 0)

  // Actions
  async function fetchClients(force = false) {
    // Cache inteligente: não busca se já inicializado, a menos que force seja true
    if (initialized.value && !force) {
      return
    }

    loading.value = true
    error.value = null

    try {
      // Buscar usuário autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser()

      if (authError || !user) {
        error.value = 'Usuário não autenticado'
        console.error('Erro de autenticação:', authError)
        return
      }

      const { data, error: fetchError } = await supabase
        .from('ti_clientes')
        .select('*')
        .eq('gestor_id', user.id)
        .order('nome', { ascending: true })

      if (fetchError) {
        console.error('Erro ao buscar clientes:', fetchError)
        error.value = 'Não foi possível carregar os clientes'
        return
      }

      clients.value = data || []
      initialized.value = true
    } catch (err: unknown) {
      console.error('Erro ao buscar clientes:', err)
      error.value = (err as Error).message || 'Erro desconhecido ao buscar clientes'
    } finally {
      loading.value = false
    }
  }

  async function createClient(clientData: Omit<ClientInsert, 'gestor_id'>) {
    loading.value = true
    error.value = null

    try {
      // Buscar usuário autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser()

      if (authError || !user) {
        error.value = 'Usuário não autenticado'
        console.error('Erro de autenticação:', authError)
        return null
      }

      const insertData: ClientInsert = {
        ...clientData,
        gestor_id: user.id
      }

      const { data, error: insertError } = await supabase
        .from('ti_clientes')
        .insert(insertData as never)
        .select()
        .single()

      if (insertError) {
        console.error('Erro ao criar cliente:', insertError)
        error.value = 'Não foi possível criar o cliente'
        return null
      }

      // Atualização local: adiciona ao array sem refetch
      if (data) {
        clients.value.push(data as Client)
      }

      return data as Client
    } catch (err: unknown) {
      console.error('Erro ao criar cliente:', err)
      error.value = (err as Error).message || 'Erro desconhecido ao criar cliente'
      return null
    } finally {
      loading.value = false
    }
  }

  async function updateClient(id: number, updates: ClientUpdate) {
    loading.value = true
    error.value = null

    try {
      const updateData: ClientUpdate = updates

      const { data, error: updateError } = await supabase
        .from('ti_clientes')
        .update(updateData as never)
        .eq('id', id)
        .select()
        .single()

      if (updateError) {
        console.error('Erro ao atualizar cliente:', updateError)
        error.value = 'Não foi possível atualizar o cliente'
        return null
      }

      // Atualização local: modifica item existente sem refetch
      if (data) {
        const index = clients.value.findIndex(c => c.id === id)
        if (index !== -1) {
          clients.value[index] = data as Client
        }
      }

      return data as Client
    } catch (err: unknown) {
      console.error('Erro ao atualizar cliente:', err)
      error.value = (err as Error).message || 'Erro desconhecido ao atualizar cliente'
      return null
    } finally {
      loading.value = false
    }
  }

  async function deleteClient(id: number) {
    loading.value = true
    error.value = null

    try {
      const { error: deleteError } = await supabase
        .from('ti_clientes')
        .delete()
        .eq('id', id)

      if (deleteError) {
        console.error('Erro ao excluir cliente:', deleteError)
        error.value = 'Não foi possível excluir o cliente'
        return false
      }

      // Atualização local: remove do array sem refetch
      clients.value = clients.value.filter(c => c.id !== id)

      return true
    } catch (err: unknown) {
      console.error('Erro ao excluir cliente:', err)
      error.value = (err as Error).message || 'Erro desconhecido ao excluir cliente'
      return false
    } finally {
      loading.value = false
    }
  }

  function reset() {
    clients.value = []
    loading.value = false
    error.value = null
    initialized.value = false
  }

  return {
    // State
    clients,
    loading,
    error,
    initialized,

    // Getters
    sortedClients,
    getClientById,
    hasClients,

    // Actions
    fetchClients,
    createClient,
    updateClient,
    deleteClient,
    reset
  }
})
