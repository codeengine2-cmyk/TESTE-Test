<script setup lang="ts">
definePageMeta({
  layout: 'base-layout'
})
</script>

<template>
  <UContainer class="flex flex-col items-center justify-center min-h-[60vh] gap-6">
    <div class="text-center space-y-2">
      <UIcon
        name="i-heroicons-wrench-screwdriver"
        class="w-16 h-16 text-gray-400 mx-auto"
      />
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">
        Em Construção
      </h1>
      <p class="text-gray-500 dark:text-gray-400">
        Esta página está sendo desenvolvida.
      </p>
    </div>

    <UButton
      to="/portfolio"
      color="primary"
      size="lg"
      icon="i-heroicons-arrow-right"
      trailing
    >
      Ir para Portfolio
    </UButton>
  </UContainer>
</template>
