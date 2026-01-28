<script setup lang="ts">
import type { WatchlistWithItems } from '~/types/shared/Watchlist'

const props = defineProps<{
  watchlists: WatchlistWithItems[]
  selectedWatchlistId: number | null
  loading: boolean
}>()

const emit = defineEmits<{
  'select-watchlist': [id: number]
  'create-watchlist': [name: string]
  'edit-watchlist': [id: number, name: string]
  'delete-watchlist': [id: number]
}>()

const isCreating = ref(false)
const isEditing = ref<number | null>(null)
const newWatchlistName = ref('')
const editWatchlistName = ref('')
const isOpen = ref(false)
const deleteConfirmOpen = ref(false)
const watchlistToDelete = ref<number | null>(null)
const showActionsFor = ref<number | null>(null) // Controla qual watchlist mostra as ações

// Watchlist selecionada
const selectedWatchlist = computed(() => {
  if (!props.selectedWatchlistId) return null
  return props.watchlists.find(w => w.id === props.selectedWatchlistId) || null
})

// Texto do botão principal
const buttonText = computed(() => {
  if (selectedWatchlist.value) {
    return selectedWatchlist.value.nome
  }
  return 'Minha Watchlist'
})

// Items do dropdown menu
const dropdownItems = computed(() => {
  const items = []

  // Adicionar watchlists existentes
  if (props.watchlists.length > 0) {
    const watchlistItems = props.watchlists.map(watchlist => ({
      label: watchlist.nome,
      icon: 'i-lucide-list',
      slot: `watchlist-${watchlist.id}`,
      onSelect: (e: Event) => {
        // Se estiver em modo de edição, não fazer nada
        if (isEditing.value === watchlist.id) {
          e.preventDefault()
          return
        }
        emit('select-watchlist', watchlist.id)
      }
    }))

    items.push(watchlistItems)
  }

  // Adicionar separador e opção de criar nova watchlist
  items.push([
    {
      label: 'Adicionar nova watchlist',
      icon: 'i-lucide-plus',
      slot: 'add-new',
      onSelect: (e: Event) => {
        if (!isCreating.value) {
          e.preventDefault()
          showCreateForm()
        }
      }
    }
  ])

  return items
})

// Criar nova watchlist
const handleCreateWatchlist = () => {
  if (newWatchlistName.value.trim()) {
    emit('create-watchlist', newWatchlistName.value.trim())
    newWatchlistName.value = ''
    isCreating.value = false
    isOpen.value = false
  }
}

// Mostrar formulário de criação
const showCreateForm = () => {
  isCreating.value = true
  newWatchlistName.value = ''
  isOpen.value = true
  // Focar no input após o próximo tick
  nextTick(() => {
    const input = document.querySelector<HTMLInputElement>('input[placeholder="Nome da watchlist"]')
    input?.focus()
  })
}

// Cancelar criação
const cancelCreate = () => {
  isCreating.value = false
  newWatchlistName.value = ''
  isOpen.value = false
}

// Iniciar edição
const startEdit = (watchlist: WatchlistWithItems, e: Event) => {
  e.stopPropagation()
  e.preventDefault()
  isEditing.value = watchlist.id
  editWatchlistName.value = watchlist.nome
  isOpen.value = true

  // Focar no input após o próximo tick
  nextTick(() => {
    const inputs = document.querySelectorAll<HTMLInputElement>('input[placeholder="Nome da watchlist"]')
    // Pegar o último input (o de edição)
    const input = inputs[inputs.length - 1]
    if (input) {
      input.focus()
      // Mover cursor para o final
      setTimeout(() => {
        input.setSelectionRange(input.value.length, input.value.length)
      }, 0)
    }
  })
}

// Salvar edição
const saveEdit = (id: number) => {
  if (editWatchlistName.value.trim()) {
    emit('edit-watchlist', id, editWatchlistName.value.trim())
    isEditing.value = null
    editWatchlistName.value = ''
    isOpen.value = false
  }
}

// Cancelar edição
const cancelEdit = () => {
  isEditing.value = null
  editWatchlistName.value = ''
}

// Mostrar confirmação de deleção
const showDeleteConfirm = (id: number, e: Event) => {
  e.stopPropagation()
  watchlistToDelete.value = id
  deleteConfirmOpen.value = true
}

// Confirmar deleção
const confirmDelete = () => {
  if (watchlistToDelete.value !== null) {
    emit('delete-watchlist', watchlistToDelete.value)
    watchlistToDelete.value = null
    deleteConfirmOpen.value = false
  }
}

// Cancelar deleção
const cancelDelete = () => {
  watchlistToDelete.value = null
  deleteConfirmOpen.value = false
}

// Eliminar watchlist
const handleDelete = (id: number, e: Event) => {
  e.stopPropagation()
  showDeleteConfirm(id, e)
}

// Toggle das ações de uma watchlist
const toggleActions = (id: number, e: Event) => {
  e.stopPropagation()
  showActionsFor.value = showActionsFor.value === id ? null : id
}
</script>

<template>
  <UDropdownMenu
    v-model:open="isOpen"
    :items="dropdownItems"
    :ui="{
      content: 'min-w-[280px]',
      itemLabel: 'text-start'
    }"
    :content="{ align: 'start' }"
  >
    <UButton
      :label="buttonText"
      trailing-icon="i-lucide-chevron-down"
      color="neutral"
      variant="outline"
      class="min-w-[140px] justify-between"
      :loading="loading"
    />

    <!-- Slot para cada watchlist -->
    <template
      v-for="watchlist in watchlists"
      :key="watchlist.id"
      #[`watchlist-${watchlist.id}`]
    >
      <!-- Modo Edição -->
      <div
        v-if="isEditing === watchlist.id"
        class="flex items-center gap-2 w-full p-2"
        @click.stop
        @mousedown.stop
      >
        <UInput
          v-model="editWatchlistName"
          placeholder="Nome da watchlist"
          size="sm"
          class="flex-1"
          autofocus
          @keyup.enter.stop="saveEdit(watchlist.id)"
          @keyup.escape.stop="cancelEdit"
          @click.stop
          @mousedown.stop
        />
        <UButton
          icon="i-lucide-check"
          color="primary"
          variant="ghost"
          size="xs"
          :disabled="!editWatchlistName.trim()"
          @click.stop="saveEdit(watchlist.id)"
          @mousedown.stop
        />
        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          size="xs"
          @click.stop="cancelEdit"
          @mousedown.stop
        />
      </div>

      <!-- Modo Normal -->
      <div
        v-else
        class="flex items-center justify-between w-full gap-2"
      >
        <span class="flex-1 text-sm font-medium truncate text-left">
          {{ watchlist.nome }}
        </span>

        <!-- Botões de Ação -->
        <div class="flex items-center gap-1">
          <!-- Mostrar ícone de três pontos se as ações não estiverem visíveis -->
          <UButton
            v-if="showActionsFor !== watchlist.id"
            icon="i-lucide-ellipsis-vertical"
            color="neutral"
            variant="ghost"
            size="xs"
            @click="(e) => toggleActions(watchlist.id, e)"
          />

          <!-- Mostrar botões de editar e deletar quando clicado -->
          <template v-else>
            <UButton
              icon="i-lucide-pencil"
              color="neutral"
              variant="ghost"
              size="xs"
              @click="(e) => startEdit(watchlist, e)"
            />
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              size="xs"
              @click="(e) => handleDelete(watchlist.id, e)"
            />
          </template>
        </div>
      </div>
    </template>

    <!-- Slot para adicionar nova watchlist -->
    <template #add-new>
      <!-- Modo Normal -->
      <div
        v-if="!isCreating"
        class="flex items-center w-full gap-2"
      >
        <UIcon
          name="i-lucide-plus"
          class="w-4 h-4"
        />
        <span class="text-sm">
          Adicionar nova watchlist
        </span>
      </div>

      <!-- Modo Criação -->
      <div
        v-else
        class="w-full p-2"
      >
        <div
          class="flex items-center gap-2"
          @click.stop
          @keydown.stop
        >
          <UInput
            v-model="newWatchlistName"
            placeholder="Nome da watchlist"
            size="sm"
            class="flex-1"
            autofocus
            @keyup.enter.stop="handleCreateWatchlist"
            @keyup.escape.stop="cancelCreate"
            @click.stop
            @mousedown.stop
            @focus.stop
          />
          <UButton
            icon="i-lucide-check"
            color="primary"
            variant="ghost"
            size="xs"
            :disabled="!newWatchlistName.trim()"
            @click.stop="handleCreateWatchlist"
          />
          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="xs"
            @click.stop="cancelCreate"
          />
        </div>
      </div>
    </template>
  </UDropdownMenu>

  <!-- Modal de Confirmação de Deleção -->
  <UModal
    v-model:open="deleteConfirmOpen"
    title="Eliminar watchlist"
    description="Tem certeza que deseja eliminar esta watchlist? Esta ação não pode ser desfeita."
    :ui="{ footer: 'justify-end' }"
  >
    <template #footer>
      <UButton
        label="Cancelar"
        color="neutral"
        variant="outline"
        @click="cancelDelete"
      />
      <UButton
        label="Eliminar"
        color="error"
        @click="confirmDelete"
      />
    </template>
  </UModal>
</template>
