import { ref } from 'vue'
import { useSupabaseClient, useSupabaseUser } from '#imports'
import { navigateTo } from '#app'
import { useClientsStore } from '~/stores/clients'
import { useUserProfileStore } from '~/stores/userProfile'

export const useAuth = () => {
  const supabase = useSupabaseClient()
  const user = useSupabaseUser()
  const loading = ref(false)
  const error = ref<string | null>(null)

  const login = async (email: string, password: string) => {
    loading.value = true
    error.value = null

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (authError) {
        error.value = authError.message
        return { success: false, error: authError.message }
      }

      await navigateTo('/')
      return { success: true, error: null }
    } catch (err: unknown) {
      error.value = 'Erro ao fazer login. Tente novamente.'
      console.error('Login error:', err)
      return { success: false, error: error.value }
    } finally {
      loading.value = false
    }
  }

  const logout = async () => {
    loading.value = true
    error.value = null

    try {
      // Limpar stores antes do logout
      const clientsStore = useClientsStore()
      const userProfileStore = useUserProfileStore()

      clientsStore.reset()
      userProfileStore.clearProfile()

      const { error: authError } = await supabase.auth.signOut()

      if (authError) {
        error.value = authError.message
        return { success: false, error: authError.message }
      }

      await navigateTo('/login')
      return { success: true, error: null }
    } catch (err: unknown) {
      error.value = 'Erro ao fazer logout. Tente novamente.'
      console.error('Logout error:', err)
      return { success: false, error: error.value }
    } finally {
      loading.value = false
    }
  }

  const signup = async (name: string, email: string, password: string) => {
    loading.value = true
    error.value = null

    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name
          }
        }
      })

      if (authError) {
        error.value = authError.message
        return { success: false, error: authError.message }
      }

      // Se o Supabase estiver configurado para confirmar email, mostrar mensagem
      if (data.user && !data.session) {
        error.value = 'Verifique seu email para confirmar a conta.'
        return { success: true, error: null, needsConfirmation: true }
      }

      // Se a conta foi criada e já está autenticada, redirecionar
      await navigateTo('/')
      return { success: true, error: null, needsConfirmation: false }
    } catch (err: unknown) {
      error.value = 'Erro ao criar conta. Tente novamente.'
      console.error('Signup error:', err)
      return { success: false, error: error.value }
    } finally {
      loading.value = false
    }
  }

  return {
    user,
    loading,
    error,
    login,
    logout,
    signup
  }
}
