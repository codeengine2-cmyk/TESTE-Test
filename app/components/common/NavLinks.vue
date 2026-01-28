<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const items: NavigationMenuItem[] = [
  {
    label: 'Portfolio',
    to: '/portfolio'
  },
  {
    label: 'Transações',
    to: '/transactions'
  },
  {
    label: 'Insights',
    to: '/insights'
  },
  {
    label: 'Configurações',
    to: '/settings'
  }
]
</script>

<template>
  <UNavigationMenu
    :items="items"
    variant="link"
    class="hidden lg:flex"
  />
</template>
