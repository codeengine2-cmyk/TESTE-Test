<script setup lang="ts">
import { watch } from 'vue'
import { useSupabaseUser } from '#imports'
import { navigateTo } from '#app'

const user = useSupabaseUser()

watch(user, () => {
  if (user.value) {
    navigateTo('/')
  }
}, { immediate: true })
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4 bg-elevated">
    <UCard class="max-w-md w-full">
      <template #header>
        <div class="flex flex-col items-center gap-4">
          <img
            src="/logo_twalla.png"
            alt="Twalla Logo"
            class="h-16 w-auto"
          >
          <h2 class="text-2xl font-semibold text-highlighted">
            Confirmando login...
          </h2>
        </div>
      </template>

      <div class="flex flex-col items-center gap-4 py-8">
        <UIcon
          name="i-lucide-loader-circle"
          class="size-12 text-primary animate-spin"
        />
        <p class="text-sm text-muted text-center">
          Aguarde enquanto confirmamos seu acesso
        </p>
      </div>
    </UCard>
  </div>
</template>
