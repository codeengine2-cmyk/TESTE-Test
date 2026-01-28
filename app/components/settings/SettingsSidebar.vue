<script setup lang="ts">
import { useUserProfileStore } from '~/stores/userProfile'

const activeSection = defineModel<string>('activeSection', { default: 'custody-accounts' })
const userProfileStore = useUserProfileStore()

// Verificar se o usuário é gestor
const isGestor = computed(() => userProfileStore.isGestor)

// Menu items base
const baseMenuItems = [
  {
    id: 'custody-accounts',
    label: 'Contas de Custódia',
    icon: 'i-lucide-building-2'
  },
  {
    id: 'profile-settings',
    label: 'Configurações de perfil',
    icon: 'i-lucide-user-cog'
  },
  {
    id: 'subscription-management',
    label: 'Gestão da Assinatura',
    icon: 'i-lucide-credit-card'
  }
]

// Menu item para gestores
const gestorMenuItem = {
  id: 'client-management',
  label: 'Gestão de Clientes',
  icon: 'i-lucide-users'
}

// Menu items dinâmico baseado no perfil
const menuItems = computed(() => {
  if (isGestor.value) {
    return [...baseMenuItems, gestorMenuItem]
  }
  return baseMenuItems
})
</script>

<template>
  <aside class="w-1/5 bg-white dark:bg-neutral-900 relative">
    <nav class="pt-2 px-4 space-y-1">
      <button
        v-for="item in menuItems"
        :key="item.id"
        :class="[
          'w-full flex items-center gap-3 px-4 py-3 text-xs font-medium transition-colors cursor-pointer rounded-lg text-left',
          activeSection === item.id
            ? 'text-primary bg-primary/10'
            : 'text-muted hover:text-primary hover:bg-primary/5'
        ]"
        @click="activeSection = item.id"
      >
        <UIcon
          :name="item.icon"
          class="size-5 flex-shrink-0"
        />
        <span>{{ item.label }}</span>
      </button>
    </nav>

    <USeparator
      orientation="vertical"
      class="absolute right-0 top-0 h-full"
    />
  </aside>
</template>
