export default defineNuxtPlugin(async () => {
  const user = useSupabaseUser()
  const userProfileStore = useUserProfileStore()

  // Carregar perfil quando o usuário estiver autenticado
  watch(user, async (newUser) => {
    if (newUser) {
      await userProfileStore.fetchProfile()
    } else {
      userProfileStore.clearProfile()
    }
  }, { immediate: true })
})
