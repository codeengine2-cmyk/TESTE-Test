<script setup lang="ts">
import { usePortfolioActions } from '~/composables/portfolio/usePortfolioActions'
import { useFormatters } from '~/composables/useFormatters'
import DeleteConfirmationModal from '~/components/common/DeleteConfirmationModal.vue'

interface FinancialPosition {
  id: number
  classe: string
  descricao: string
  valor: number
}

const props = defineProps<{
  refreshKey?: number
}>()

const emit = defineEmits<{
  updated: []
}>()

const { fetchFinancialPositions, editFinancialPosition, deleteFinancialPosition } = usePortfolioActions()
const { formatCurrency, createCurrencyInputHandler } = useFormatters()

// Toast para feedback
const toast = useToast()

// Estado
const positions = ref<FinancialPosition[]>([])
const loading = ref(false)
const editingId = ref<number | null>(null)

// Estado de edição temporário
const editState = reactive<{
  descricao: string
  valor: number
  valorDisplay: string
  classe: string
}>({
  descricao: '',
  valor: 0,
  valorDisplay: '',
  classe: ''
})

// Estado de salvamento e deleção
const saving = ref(false)
const deleting = ref<number | null>(null)

// Estado do modal de confirmação de deleção
const deleteModalOpen = ref(false)
const itemToDelete = ref<FinancialPosition | null>(null)

// Carregar dados
const loadData = async () => {
  loading.value = true
  const data = await fetchFinancialPositions()
  positions.value = data as FinancialPosition[]
  loading.value = false
}

// Carregar ao montar
onMounted(() => {
  loadData()
})

// Watch para recarregar quando o pai solicitar
watch(() => props.refreshKey, () => {
  loadData()
})

// Filtrar por tipo
const ativos = computed(() => positions.value.filter(p => p.classe === 'ativo'))
const passivos = computed(() => positions.value.filter(p => p.classe === 'passivo'))

// Items do Accordion
const accordionItems = computed(() => [
  {
    label: `Ativos (${ativos.value.length})`,
    value: 'ativos',
    slot: 'ativos' as const
  },
  {
    label: `Passivos (${passivos.value.length})`,
    value: 'passivos',
    slot: 'passivos' as const
  }
])

// Iniciar edição
const startEdit = (item: FinancialPosition) => {
  editingId.value = item.id
  editState.descricao = item.descricao
  editState.valor = item.valor
  editState.valorDisplay = formatCurrency(item.valor)
  editState.classe = item.classe
}

// Cancelar edição
const cancelEdit = () => {
  editingId.value = null
  editState.descricao = ''
  editState.valor = 0
  editState.valorDisplay = ''
  editState.classe = ''
}

// Salvar edição
const saveEdit = async () => {
  if (editingId.value === null) return

  saving.value = true
  const result = await editFinancialPosition({
    id: editingId.value,
    classe: editState.classe,
    descricao: editState.descricao,
    valor: editState.valor
  })
  saving.value = false

  // Sempre volta ao estado normal após salvar
  cancelEdit()

  if (result && result.success) {
    emit('updated')
    await loadData()
  } else {
    console.error('Erro ao salvar:', result?.msg)
  }
}

// Handler para input de valor
const handleValorInput = createCurrencyInputHandler(
  toRef(editState, 'valorDisplay'),
  (val) => {
    editState.valor = val
  }
)

// Abrir modal de confirmação de deleção
const openDeleteModal = (item: FinancialPosition) => {
  itemToDelete.value = item
  deleteModalOpen.value = true
}

// Confirmar e executar deleção
const confirmDelete = async () => {
  if (!itemToDelete.value) return

  deleting.value = itemToDelete.value.id
  const result = await deleteFinancialPosition(itemToDelete.value.id)
  deleting.value = null
  itemToDelete.value = null

  if (result && result.success) {
    toast.add({
      title: 'Sucesso',
      description: 'Posição financeira deletada com sucesso.',
      color: 'success'
    })
    emit('updated')
    await loadData()
  } else {
    toast.add({
      title: 'Erro',
      description: result?.msg || 'Erro ao deletar posição financeira.',
      color: 'error'
    })
  }
}
</script>

<template>
  <div class="w-full">
    <USkeleton
      v-if="loading"
      class="h-32 w-full"
    />

    <UAccordion
      v-else
      :items="accordionItems"
      type="multiple"
      :default-value="['ativos', 'passivos']"
    >
      <!-- Slot Ativos -->
      <template #ativos>
        <div
          v-if="ativos.length === 0"
          class="py-2 text-sm text-muted"
        >
          Nenhum ativo registado
        </div>
        <div
          v-else
          class="space-y-2"
        >
          <div
            v-for="item in ativos"
            :key="item.id"
            class="flex items-center gap-3 py-2 border-b border-neutral-100 dark:border-neutral-800 last:border-0"
          >
            <!-- Modo visualização -->
            <template v-if="editingId !== item.id">
              <span class="flex-1 text-sm text-default">{{ item.descricao }}</span>
              <span class="text-sm font-medium text-success">{{ formatCurrency(item.valor) }}</span>
              <UButton
                color="neutral"
                variant="ghost"
                icon="i-lucide-pencil"
                size="xs"
                @click="startEdit(item)"
              />
              <UButton
                color="error"
                variant="ghost"
                icon="i-lucide-trash-2"
                size="xs"
                :loading="deleting === item.id"
                @click="openDeleteModal(item)"
              />
            </template>

            <!-- Modo edição -->
            <template v-else>
              <UInput
                v-model="editState.descricao"
                placeholder="Descrição"
                size="sm"
                class="flex-1"
              />
              <UInput
                :model-value="editState.valorDisplay"
                placeholder="Valor"
                size="sm"
                class="w-32"
                @input="handleValorInput"
              />
              <UButton
                color="primary"
                variant="ghost"
                icon="i-lucide-check"
                size="xs"
                :loading="saving"
                @click="saveEdit"
              />
              <UButton
                color="neutral"
                variant="ghost"
                icon="i-lucide-x"
                size="xs"
                :disabled="saving"
                @click="cancelEdit"
              />
            </template>
          </div>
        </div>
      </template>

      <!-- Slot Passivos -->
      <template #passivos>
        <div
          v-if="passivos.length === 0"
          class="py-2 text-sm text-muted"
        >
          Nenhum passivo registado
        </div>
        <div
          v-else
          class="space-y-2"
        >
          <div
            v-for="item in passivos"
            :key="item.id"
            class="flex items-center gap-3 py-2 border-b border-neutral-100 dark:border-neutral-800 last:border-0"
          >
            <!-- Modo visualização -->
            <template v-if="editingId !== item.id">
              <span class="flex-1 text-sm text-default">{{ item.descricao }}</span>
              <span class="text-sm font-medium text-error">{{ formatCurrency(item.valor) }}</span>
              <UButton
                color="neutral"
                variant="ghost"
                icon="i-lucide-pencil"
                size="xs"
                @click="startEdit(item)"
              />
              <UButton
                color="error"
                variant="ghost"
                icon="i-lucide-trash-2"
                size="xs"
                :loading="deleting === item.id"
                @click="openDeleteModal(item)"
              />
            </template>

            <!-- Modo edição -->
            <template v-else>
              <UInput
                v-model="editState.descricao"
                placeholder="Descrição"
                size="sm"
                class="flex-1"
              />
              <UInput
                :model-value="editState.valorDisplay"
                placeholder="Valor"
                size="sm"
                class="w-32"
                @input="handleValorInput"
              />
              <UButton
                color="primary"
                variant="ghost"
                icon="i-lucide-check"
                size="xs"
                :loading="saving"
                @click="saveEdit"
              />
              <UButton
                color="neutral"
                variant="ghost"
                icon="i-lucide-x"
                size="xs"
                :disabled="saving"
                @click="cancelEdit"
              />
            </template>
          </div>
        </div>
      </template>
    </UAccordion>

    <!-- Modal de Confirmação de Deleção -->
    <DeleteConfirmationModal
      v-model:open="deleteModalOpen"
      title="Excluir Posição Financeira"
      message="Tem certeza que deseja excluir esta posição financeira?"
      item-label="Item"
      :item-value="itemToDelete?.descricao"
      @confirm="confirmDelete"
    />
  </div>
</template>
