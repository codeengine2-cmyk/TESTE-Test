import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UserProfile } from '~/types/shared/UserProfile'

export const useUserProfileStore = defineStore('userProfile', () => {
  const supabase = useSupabaseClient()

  // State
  const profile = ref<UserProfile | null>(null)
  const loading = ref(false)
  const uploading = ref(false)
  const error = ref<string | null>(null)

  // Getters
  const isGestor = computed(() => profile.value?.papel === 'gestor')
  const isAdmin = computed(() => profile.value?.papel === 'admin')
  const isInvestidor = computed(() => profile.value?.papel === 'investidor')
  const userName = computed(() => profile.value?.nome || '')
  const userEmail = computed(() => profile.value?.email || '')
  const userPhoto = computed(() => profile.value?.foto || null)

  // Actions
  async function fetchProfile() {
    loading.value = true
    error.value = null

    try {
      // Buscar usuário autenticado diretamente do Supabase
      const { data: { user: currentUser }, error: authError } = await supabase.auth.getUser()

      if (authError || !currentUser) {
        profile.value = null
        loading.value = false
        return
      }

      const { data, error: fetchError } = await supabase
        .from('ti_perfis')
        .select('*')
        .eq('id', currentUser.id)
        .single()

      if (fetchError) {
        console.error('[UserProfile] Erro ao buscar perfil:', fetchError)
        error.value = fetchError.message
        profile.value = null
        return
      }

      profile.value = data as UserProfile
    } catch (err: unknown) {
      console.error('[UserProfile] Erro ao buscar perfil:', err)
      error.value = (err as Error).message || 'Erro desconhecido'
      profile.value = null
    } finally {
      loading.value = false
    }
  }

  /**
   * Extrai o caminho do ficheiro a partir da URL pública do Supabase Storage
   * @param url - URL pública da imagem
   * @returns Caminho do ficheiro ou null se não for válido
   */
  function extractFilePathFromUrl(url: string): string | null {
    try {
      // URL formato: https://xxx.supabase.co/storage/v1/object/public/perfilphoto/userId/filename.ext
      const match = url.match(/\/perfilphoto\/(.+)$/)
      return match && match[1] ? match[1] : null
    } catch {
      return null
    }
  }

  /**
   * Faz upload da foto de perfil e atualiza na base de dados
   * Elimina a foto antiga se existir antes de carregar a nova
   * @param file - Ficheiro de imagem a carregar
   * @returns URL pública da imagem ou null em caso de erro
   */
  async function uploadPhoto(file: File): Promise<string | null> {
    if (!profile.value?.id) {
      error.value = 'Utilizador não autenticado'
      return null
    }

    uploading.value = true
    error.value = null

    try {
      // Verificar se já existe uma foto antiga e eliminar
      if (profile.value.foto) {
        const oldFilePath = extractFilePathFromUrl(profile.value.foto)
        if (oldFilePath) {
          const { error: deleteError } = await supabase.storage
            .from('perfilphoto')
            .remove([oldFilePath])

          if (deleteError) {
            console.warn('[UserProfile] Aviso ao eliminar foto antiga:', deleteError)
            // Continuar mesmo se falhar a eliminação
          }
        }
      }

      // Gerar nome único para o ficheiro (userId/timestamp.ext)
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}.${fileExt}`
      const filePath = `${profile.value.id}/${fileName}`

      // Fazer upload para o Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('perfilphoto')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        })

      if (uploadError) {
        console.error('[UserProfile] Erro ao fazer upload:', uploadError)
        error.value = uploadError.message
        return null
      }

      // Obter URL pública da imagem
      const { data: urlData } = supabase.storage
        .from('perfilphoto')
        .getPublicUrl(filePath)

      const publicUrl = urlData.publicUrl

      // Atualizar URL na tabela ti_perfis
      const { error: updateError } = await supabase
        .from('ti_perfis')
        .update({ foto: publicUrl })
        .eq('id', profile.value.id)

      if (updateError) {
        console.error('[UserProfile] Erro ao atualizar perfil:', updateError)
        error.value = updateError.message
        return null
      }

      // Atualizar estado local
      if (profile.value) {
        profile.value.foto = publicUrl
      }

      return publicUrl
    } catch (err: unknown) {
      console.error('[UserProfile] Erro ao fazer upload da foto:', err)
      error.value = (err as Error).message || 'Erro desconhecido'
      return null
    } finally {
      uploading.value = false
    }
  }

  function clearProfile() {
    profile.value = null
    error.value = null
  }

  /**
   * Atualiza os dados do perfil (nome e telemóvel)
   * @param data - Dados a atualizar
   * @returns true se sucesso, false se erro
   */
  async function updateProfile(data: { nome?: string, telefone?: string | null }): Promise<boolean> {
    if (!profile.value?.id) {
      error.value = 'Utilizador não autenticado'
      return false
    }

    loading.value = true
    error.value = null

    try {
      const { error: updateError } = await supabase
        .from('ti_perfis')
        .update(data)
        .eq('id', profile.value.id)

      if (updateError) {
        console.error('[UserProfile] Erro ao atualizar perfil:', updateError)
        error.value = updateError.message
        return false
      }

      // Atualizar estado local
      if (profile.value) {
        if (data.nome !== undefined) profile.value.nome = data.nome
        if (data.telefone !== undefined) profile.value.telefone = data.telefone
      }

      return true
    } catch (err: unknown) {
      console.error('[UserProfile] Erro ao atualizar perfil:', err)
      error.value = (err as Error).message || 'Erro desconhecido'
      return false
    } finally {
      loading.value = false
    }
  }

  return {
    // State
    profile,
    loading,
    uploading,
    error,

    // Getters
    isGestor,
    isAdmin,
    isInvestidor,
    userName,
    userEmail,
    userPhoto,

    // Actions
    fetchProfile,
    uploadPhoto,
    updateProfile,
    clearProfile
  }
})
