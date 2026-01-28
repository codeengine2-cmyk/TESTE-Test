<script setup lang="ts">
import { ref, computed } from 'vue'
import type { AuthFormField, FormSubmitEvent } from '@nuxt/ui'
import { useAuth } from '~/composables/common/useAuth'

const { login, signup, loading, error: authError } = useAuth()

const activeTab = ref('login')

const loginFields: AuthFormField[] = [
  {
    name: 'email',
    type: 'email',
    label: 'Email',
    placeholder: 'seu@email.com',
    icon: 'i-lucide-mail',
    required: true,
    size: 'lg' as const
  },
  {
    name: 'password',
    type: 'password',
    label: 'Senha',
    placeholder: '••••••••',
    icon: 'i-lucide-lock',
    required: true,
    size: 'lg' as const
  }
]

const signupFields: AuthFormField[] = [
  {
    name: 'name',
    type: 'text',
    label: 'Nome',
    placeholder: 'Seu nome completo',
    icon: 'i-lucide-user',
    required: true,
    size: 'lg' as const
  },
  {
    name: 'email',
    type: 'email',
    label: 'Email',
    placeholder: 'seu@email.com',
    icon: 'i-lucide-mail',
    required: true,
    size: 'lg' as const
  },
  {
    name: 'password',
    type: 'password',
    label: 'Senha',
    placeholder: '••••••••',
    icon: 'i-lucide-lock',
    required: true,
    size: 'lg' as const
  }
]

const fields = computed(() => {
  return activeTab.value === 'login' ? loginFields : signupFields
})

const submitButton = computed(() => {
  return {
    label: activeTab.value === 'login' ? 'Entrar' : 'Criar conta',
    block: true,
    size: 'lg' as const
  }
})

const handleSubmit = async (event: FormSubmitEvent<Record<string, unknown>>) => {
  if (activeTab.value === 'login') {
    const { email, password } = event.data as { email: string, password: string }
    await login(email, password)
  } else {
    const { name, email, password } = event.data as { name: string, email: string, password: string }
    await signup(name, email, password)
  }
}

const tabs = [
  {
    label: 'Login',
    value: 'login'
  },
  {
    label: 'Criar conta',
    value: 'signup'
  }
]
</script>

<template>
  <div class="w-full max-w-sm mx-auto">
    <UTabs
      v-model="activeTab"
      :items="tabs"
      class="mb-6"
      :ui="{
        list: 'w-full',
        trigger: 'grow'
      }"
    />

    <UAuthForm
      :key="activeTab"
      :fields="fields"
      :submit="submitButton"
      :loading="loading"
      :ui="{
        root: 'w-full space-y-8',
        form: 'space-y-6',
        input: 'w-full h-12',
        password: 'w-full h-12'
      }"
      @submit="handleSubmit"
    >
      <template #validation>
        <UAlert
          v-if="authError"
          color="error"
          icon="i-lucide-alert-circle"
          :title="authError"
        />
      </template>

      <template #submit>
        <UButton
          type="submit"
          :label="submitButton.label"
          :loading="loading"
          block
          size="lg"
          class="h-8"
        />
      </template>
    </UAuthForm>
  </div>
</template>
