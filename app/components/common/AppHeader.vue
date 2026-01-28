<script setup lang="ts">
import { computed } from 'vue'
import NavLinks from '~/components/common/NavLinks.vue'
import { useAuth } from '~/composables/common/useAuth'
import { useUserProfileStore } from '~/stores/userProfile'

const { user, logout } = useAuth()
const userProfileStore = useUserProfileStore()

// Foto de perfil da store
const userPhoto = computed(() => userProfileStore.userPhoto)

const userInitials = computed(() => {
  // Usar nome da store se disponível, senão usar metadata do auth
  const name = userProfileStore.userName || user.value?.user_metadata?.name
  if (!name) return 'U'

  const names = name.split(' ')
  if (names.length === 1) return names[0].charAt(0).toUpperCase()

  return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase()
})

// Handler para logout
const handleLogout = async () => {
  await logout()
}
</script>

<template>
  <UHeader :toggle="false">
    <template #left>
      <NuxtLink
        to="/"
        class="flex items-center"
      >
        <UColorModeImage
          light="/logomarca_twalla.png"
          dark="/logomarca_twalla_dark.png"
          alt="Twalla Logo"
          class="h-10 w-auto"
        />
      </NuxtLink>
    </template>

    <template #default>
      <NavLinks />
    </template>

    <template #right>
      <!-- Botão de Logout -->
      <UTooltip text="Terminar sessão">
        <UButton
          icon="i-lucide-log-out"
          color="neutral"
          variant="ghost"
          @click="handleLogout"
        />
      </UTooltip>

      <UColorModeButton />

      <!-- Avatar do utilizador com foto de perfil -->
      <UAvatar
        :src="userPhoto || undefined"
        :text="userInitials"
        :alt="userProfileStore.userName || user?.user_metadata?.name || 'User'"
        size="md"
      />
    </template>
  </UHeader>
</template>
