<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '#ui/types'

const emit = defineEmits<{
  (e: 'success' | 'cancel'): void
}>()

const options = [
  { label: 'Ativo', value: 'ativo' },
  { label: 'Passivo', value: 'passivo' }
]

const selectedType = ref(options[0])
const isLoading = ref(false)

const schema = z.object({
  description: z.string({ message: 'Campo obrigatório' }).min(3, 'A descrição deve ter pelo menos 3 caracteres'),
  amount: z.number({ message: 'Campo obrigatório' }).min(0.01, 'O valor deve ser maior que 0')
})

type Schema = z.infer<typeof schema>

const state = reactive<{
  description: string | undefined
  amount: number | undefined
}>({
  description: undefined,
  amount: undefined
})

const toast = useToast()
const { registerAssetLiability } = usePortfolioActions()
const { createCurrencyInputHandler } = useFormatters()

const amountDisplay = ref('')

const handleAmountInput = createCurrencyInputHandler(amountDisplay, (val) => {
  state.amount = val
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  isLoading.value = true
  try {
    const response = await registerAssetLiability({
      type: selectedType.value?.value || 'ativo',
      description: event.data.description,
      amount: event.data.amount
    })

    if (response?.success) {
      toast.add({
        title: 'Sucesso',
        description: response.msg || 'Registo efetuado com sucesso.',
        color: 'success'
      })
      emit('success')

      // Reset form
      state.description = undefined
      state.amount = undefined
      amountDisplay.value = ''
      // Opcional: manter o tipo selecionado ou resetar
    } else {
      toast.add({
        title: 'Erro',
        description: response?.msg || 'Não foi possível efetuar o registo.',
        color: 'error'
      })
    }
  } catch (error) {
    console.error(error)
    toast.add({
      title: 'Erro',
      description: 'Ocorreu um erro inesperado.',
      color: 'error'
    })
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="flex flex-col h-full">
    <UForm
      :schema="schema"
      :state="state"
      class="flex flex-col gap-4 flex-1"
      @submit="onSubmit"
    >
      <UFormField
        label="Tipo"
        name="type"
      >
        <USelectMenu
          v-model="selectedType"
          :items="options"
          option-attribute="label"
          :search-input="false"
          class="w-64"
        />
      </UFormField>

      <UFormField
        label="Descrição"
        name="description"
        required
      >
        <UInput
          v-model="state.description"
          placeholder="Ex: Apartamento..."
          autofocus
          class="w-64"
        />
      </UFormField>

      <UFormField
        label="Valor"
        name="amount"
        required
      >
        <UInput
          :model-value="amountDisplay"
          placeholder="0,00"
          class="w-64"
          @input="handleAmountInput"
        />
      </UFormField>

      <div class="pt-4">
        <UButton
          type="submit"
          :loading="isLoading"
          color="primary"
          variant="solid"
          label="Registar"
          class="w-fit"
        />
      </div>
    </UForm>
  </div>
</template>
