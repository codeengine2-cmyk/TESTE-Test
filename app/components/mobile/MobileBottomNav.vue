<script setup lang="ts">
const route = useRoute()

// Itens de navegação com ícones
const navItems = [
  {
    label: 'Portfolio',
    to: '/portfolio',
    icon: 'i-lucide-briefcase'
  },
  {
    label: 'Transações',
    to: '/transactions',
    icon: 'i-lucide-arrow-left-right'
  },
  {
    label: 'Insights',
    to: '/insights',
    icon: 'i-lucide-chart-line'
  },
  {
    label: 'Configurações',
    to: '/settings',
    icon: 'i-lucide-settings'
  }
]

// Verificar se a rota está ativa
function isActive(to: string): boolean {
  return route.path === to || route.path.startsWith(to + '/')
}
</script>

<template>
  <nav class="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800 lg:hidden">
    <div class="flex items-center justify-around h-16">
      <NuxtLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="flex flex-col items-center justify-center flex-1 h-full transition-colors"
        :class="[
          isActive(item.to)
            ? 'text-primary'
            : 'text-neutral-500 dark:text-neutral-400 hover:text-primary'
        ]"
      >
        <UIcon
          :name="item.icon"
          class="size-5 mb-1"
        />
        <span class="text-xs font-medium">{{ item.label }}</span>
      </NuxtLink>
    </div>
  </nav>
</template>
