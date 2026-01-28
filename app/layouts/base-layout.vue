<script setup lang="ts">
import AppHeader from '~/components/common/AppHeader.vue'
import MobileBottomNav from '~/components/mobile/MobileBottomNav.vue'
</script>

<template>
  <UApp>
    <AppHeader />

    <UMain>
      <UContainer
        size="xl"
        class="py-4 pb-20 lg:pb-4"
      >
        <slot />
      </UContainer>
    </UMain>

    <!-- Navegação mobile (bottom bar) -->
    <MobileBottomNav />
  </UApp>
</template>
