<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useUserProfileStore } from '~/stores/userProfile'
import { storeToRefs } from 'pinia'

const userProfileStore = useUserProfileStore()
const { profile, uploading, loading } = storeToRefs(userProfileStore)
const toast = useToast()

// Referência para o input de ficheiro
const fileInputRef = ref<HTMLInputElement | null>(null)

// Estado para controlar erro de carregamento da imagem
const imageError = ref(false)

// Estado de edição
const isEditingName = ref(false)
const isEditingPhone = ref(false)
const editName = ref('')
const editPhone = ref('')

// Dados do perfil
const userName = computed(() => profile.value?.nome || '')
const userEmail = computed(() => profile.value?.email || '')
const userPhone = computed(() => profile.value?.telefone || '')
const userPhoto = computed(() => profile.value?.foto || null)
const userRole = computed(() => profile.value?.papel || 'Utilizador')

// Reset do erro quando a foto muda
watch(userPhoto, () => {
  imageError.value = false
})

// Handler para erro de carregamento da imagem
function handleImageError() {
  imageError.value = true
}

// Abre o seletor de ficheiros
function openFilePicker() {
  fileInputRef.value?.click()
}

// Processa o ficheiro selecionado
async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  if (!file) return

  // Validar tipo de ficheiro
  if (!file.type.startsWith('image/')) {
    toast.add({
      title: 'Ficheiro inválido',
      description: 'Por favor selecione uma imagem (JPG, PNG, etc.)',
      color: 'error'
    })
    return
  }

  // Validar tamanho (máx 5MB)
  if (file.size > 5 * 1024 * 1024) {
    toast.add({
      title: 'Ficheiro muito grande',
      description: 'A imagem deve ter no máximo 5MB',
      color: 'error'
    })
    return
  }

  // Fazer upload
  const result = await userProfileStore.uploadPhoto(file)

  if (result) {
    toast.add({
      title: 'Foto atualizada!',
      description: 'A sua foto de perfil foi atualizada com sucesso',
      color: 'success'
    })
  } else {
    toast.add({
      title: 'Erro ao atualizar',
      description: 'Não foi possível atualizar a foto de perfil',
      color: 'error'
    })
  }

  // Limpar input para permitir selecionar o mesmo ficheiro novamente
  input.value = ''
}

// Iniciar edição do nome
function startEditName() {
  editName.value = userName.value
  isEditingName.value = true
}

// Cancelar edição do nome
function cancelEditName() {
  isEditingName.value = false
  editName.value = ''
}

// Guardar nome
async function saveName() {
  if (!editName.value.trim()) {
    toast.add({
      title: 'Nome inválido',
      description: 'O nome não pode estar vazio',
      color: 'error'
    })
    return
  }

  const success = await userProfileStore.updateProfile({ nome: editName.value.trim() })

  if (success) {
    toast.add({
      title: 'Nome atualizado!',
      description: 'O seu nome foi atualizado com sucesso',
      color: 'success'
    })
    isEditingName.value = false
  } else {
    toast.add({
      title: 'Erro ao atualizar',
      description: 'Não foi possível atualizar o nome',
      color: 'error'
    })
  }
}

// Iniciar edição do telemóvel
function startEditPhone() {
  editPhone.value = userPhone.value
  isEditingPhone.value = true
}

// Cancelar edição do telemóvel
function cancelEditPhone() {
  isEditingPhone.value = false
  editPhone.value = ''
}

// Guardar telemóvel
async function savePhone() {
  const success = await userProfileStore.updateProfile({ telefone: editPhone.value.trim() || null })

  if (success) {
    toast.add({
      title: 'Telemóvel atualizado!',
      description: 'O seu número de telemóvel foi atualizado com sucesso',
      color: 'success'
    })
    isEditingPhone.value = false
  } else {
    toast.add({
      title: 'Erro ao atualizar',
      description: 'Não foi possível atualizar o telemóvel',
      color: 'error'
    })
  }
}
</script>

<template>
  <UCard class="w-full">
    <!-- Input de ficheiro oculto -->
    <input
      ref="fileInputRef"
      type="file"
      accept="image/*"
      class="hidden"
      @change="handleFileChange"
    >

    <!-- Secção do Avatar e Nome -->
    <div class="flex items-start justify-between pb-8 border-b border-neutral-200 dark:border-neutral-800">
      <!-- Avatar -->
      <div class="relative inline-block shrink-0">
        <img
          v-if="userPhoto && !imageError"
          :src="userPhoto"
          :alt="userName"
          class="size-32 object-cover rounded-2xl"
          @error="handleImageError"
        >
        <div
          v-else
          class="size-32 bg-neutral-200 dark:bg-neutral-700 rounded-2xl flex items-center justify-center"
        >
          <UIcon
            name="i-lucide-user"
            class="size-12 text-neutral-400"
          />
        </div>
        <!-- Botão de editar foto -->
        <UButton
          :icon="uploading ? 'i-lucide-loader-circle' : 'i-lucide-pencil'"
          :class="{ 'animate-spin': uploading }"
          size="xs"
          color="primary"
          class="absolute -top-1 -right-1"
          :disabled="uploading"
          @click="openFilePicker"
        />
      </div>

      <!-- Nome e Papel (alinhado à direita) -->
      <div class="text-right">
        <h2 class="text-2xl font-semibold text-default">
          {{ userName || 'Sem nome' }}
        </h2>
        <p class="text-sm text-muted mt-1">
          {{ userRole }}
        </p>
      </div>
    </div>

    <!-- Campos do Perfil -->
    <div class="pt-6 space-y-6">
      <!-- Nome -->
      <div class="space-y-2">
        <label class="text-sm font-medium text-default">Nome</label>
        <div class="border-b border-neutral-200 dark:border-neutral-800 pb-4">
          <!-- Modo de visualização -->
          <div
            v-if="!isEditingName"
            class="flex items-center justify-between"
          >
            <p class="text-default">
              {{ userName || '—' }}
            </p>
            <UButton
              icon="i-lucide-pencil"
              size="xs"
              color="neutral"
              variant="ghost"
              @click="startEditName"
            />
          </div>
          <!-- Modo de edição -->
          <div
            v-else
            class="flex items-center gap-2"
          >
            <UInput
              v-model="editName"
              placeholder="O seu nome"
              size="sm"
              class="flex-1"
              @keyup.enter="saveName"
              @keyup.escape="cancelEditName"
            />
            <UButton
              icon="i-lucide-check"
              size="xs"
              color="primary"
              :loading="loading"
              @click="saveName"
            />
            <UButton
              icon="i-lucide-x"
              size="xs"
              color="neutral"
              variant="ghost"
              @click="cancelEditName"
            />
          </div>
        </div>
      </div>

      <!-- Email (não editável) -->
      <div class="space-y-2">
        <label class="text-sm font-medium text-default">Email</label>
        <div class="border-b border-neutral-200 dark:border-neutral-800 pb-4">
          <p class="text-default">
            {{ userEmail || '—' }}
          </p>
        </div>
      </div>

      <!-- Telemóvel -->
      <div class="space-y-2">
        <label class="text-sm font-medium text-default">Telemóvel</label>
        <div class="border-b border-neutral-200 dark:border-neutral-800 pb-4">
          <!-- Modo de visualização -->
          <div
            v-if="!isEditingPhone"
            class="flex items-center justify-between"
          >
            <p class="text-default">
              {{ userPhone || '—' }}
            </p>
            <UButton
              icon="i-lucide-pencil"
              size="xs"
              color="neutral"
              variant="ghost"
              @click="startEditPhone"
            />
          </div>
          <!-- Modo de edição -->
          <div
            v-else
            class="flex items-center gap-2"
          >
            <UInput
              v-model="editPhone"
              placeholder="O seu telemóvel"
              size="sm"
              class="flex-1"
              @keyup.enter="savePhone"
              @keyup.escape="cancelEditPhone"
            />
            <UButton
              icon="i-lucide-check"
              size="xs"
              color="primary"
              :loading="loading"
              @click="savePhone"
            />
            <UButton
              icon="i-lucide-x"
              size="xs"
              color="neutral"
              variant="ghost"
              @click="cancelEditPhone"
            />
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>
