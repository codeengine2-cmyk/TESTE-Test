<script setup lang="ts">
import { ref, computed } from 'vue'
import CategoryNavigation from '~/components/common/CategoryNavigation.vue'
import CustodyAccountForm from '~/components/settings/CustodyAccountForm.vue'
import CustodyAccountsList from '~/components/settings/CustodyAccountsList.vue'
import ClientForm from '~/components/settings/ClientForm.vue'
import ClientsList from '~/components/settings/ClientsList.vue'
import ProfileSettings from '~/components/settings/ProfileSettings.vue'
import { useCustodyAccounts } from '~/composables/settings/useCustodyAccounts'
import { useClientsStore } from '~/stores/clients'
import { useUserProfileStore } from '~/stores/userProfile'
import type { Client } from '~/types/shared/Client'
import type { CustodyAccount } from '~/types/shared/CustodyAccount'

definePageMeta({
  layout: 'base-layout'
})

const activeSection = ref('custody-accounts')
const accountsListRef = ref()
const formRef = ref()
const clientFormRef = ref()
const clientsListRef = ref()

// Estado dos drawers
const isAccountDrawerOpen = ref(false)
const isClientDrawerOpen = ref(false)

const { deleteAccount, fetchAccounts } = useCustodyAccounts()
const clientsStore = useClientsStore()
const userProfileStore = useUserProfileStore()
const toast = useToast()

// Verificar se o utilizador é gestor
const isGestor = computed(() => userProfileStore.isGestor)

// Opções base de navegação
const baseNavigationOptions = [
  { value: 'custody-accounts', label: 'Contas de Custódia' },
  { value: 'profile-settings', label: 'Configurações de Perfil' },
  { value: 'subscription-management', label: 'Gestão da Assinatura' }
]

// Opções de navegação dinâmicas (inclui Gestão de Clientes para gestores)
const navigationOptions = computed(() => {
  if (isGestor.value) {
    return [...baseNavigationOptions, { value: 'client-management', label: 'Gestão de Clientes' }]
  }
  return baseNavigationOptions
})

// Abrir drawer para adicionar nova conta
function openAddAccountDrawer() {
  // Remove o foco do botão antes de abrir o drawer
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
  isAccountDrawerOpen.value = true
}

// Abrir drawer para adicionar novo cliente
function openAddClientDrawer() {
  // Remove o foco do botão antes de abrir o drawer
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
  isClientDrawerOpen.value = true
}

async function onAccountCreated() {
  accountsListRef.value?.refreshAccounts()
  isAccountDrawerOpen.value = false

  // Verificar se é a primeira conta criada
  const accounts = await fetchAccounts()
  if (accounts.length === 1) {
    // É a primeira conta!
    toast.add({
      title: 'Conta criada com sucesso!',
      description: 'Agora registe a sua primeira transação para começar a gerir o seu portfólio.',
      color: 'success'
    })

    // Redirecionar para página de transações após 1 segundo
    setTimeout(() => {
      navigateTo('/transactions')
    }, 1500)
  }
}

function onAccountUpdated() {
  accountsListRef.value?.refreshAccounts()
  isAccountDrawerOpen.value = false
}

function onEditAccount(account: CustodyAccount) {
  formRef.value?.setEditMode(account)
  isAccountDrawerOpen.value = true
}

async function onDeleteAccount(accountId: number) {
  const result = await deleteAccount(accountId)

  if (result) {
    toast.add({
      title: 'Conta excluída!',
      description: 'Conta de custódia removida com sucesso',
      color: 'success'
    })
    accountsListRef.value?.refreshAccounts()
  } else {
    toast.add({
      title: 'Erro ao excluir',
      description: 'Não foi possível excluir a conta',
      color: 'error'
    })
  }
}

function onClientCreated() {
  isClientDrawerOpen.value = false
  // Store atualiza automaticamente via reatividade
}

function onClientUpdated() {
  isClientDrawerOpen.value = false
  // Store atualiza automaticamente via reatividade
}

function onEditClient(client: Client) {
  clientFormRef.value?.setEditMode(client)
  isClientDrawerOpen.value = true
}

async function onDeleteClient(clientId: number) {
  const result = await clientsStore.deleteClient(clientId)

  if (result) {
    toast.add({
      title: 'Cliente excluído!',
      description: 'Cliente removido com sucesso',
      color: 'success'
    })
    // Lista atualiza automaticamente via reatividade da store
  } else {
    toast.add({
      title: 'Erro ao excluir',
      description: 'Não foi possível excluir o cliente',
      color: 'error'
    })
  }
}
</script>

<template>
  <div class="bg-default space-y-8">
    <!-- Cabeçalho -->
    <div>
      <h1 class="text-2xl font-bold text-default">
        Configurações
      </h1>
      <p class="text-sm text-muted mt-1">
        Gerencie as suas contas, perfil e preferências.
      </p>
    </div>

    <!-- Navegação por Categorias -->
    <ClientOnly>
      <CategoryNavigation
        v-model="activeSection"
        :options="navigationOptions"
        color="primary"
      />
    </ClientOnly>

    <!-- Conteúdo -->
    <div>
      <!-- Contas de Custódia -->
      <template v-if="activeSection === 'custody-accounts'">
        <!-- Botão para adicionar conta -->
        <div class="flex justify-end mb-6">
          <UButton
            icon="i-lucide-plus"
            label="Adicionar Conta"
            color="primary"
            @click="openAddAccountDrawer"
          />
        </div>

        <!-- Lista de Contas -->
        <CustodyAccountsList
          ref="accountsListRef"
          @edit="onEditAccount"
          @delete="onDeleteAccount"
        />
      </template>

      <!-- Configurações de Perfil -->
      <template v-if="activeSection === 'profile-settings'">
        <ProfileSettings />
      </template>

      <!-- Gestão da Assinatura -->
      <template v-if="activeSection === 'subscription-management'">
        <UCard>
          <div class="text-center py-12">
            <UIcon
              name="i-lucide-credit-card"
              class="size-12 mx-auto mb-4 text-muted opacity-50"
            />
            <h3 class="text-lg font-semibold text-default mb-2">
              Gestão da Assinatura
            </h3>
            <p class="text-sm text-muted">
              Em breve poderá gerir a sua assinatura e pagamentos aqui.
            </p>
          </div>
        </UCard>
      </template>

      <!-- Gestão de Clientes (apenas para gestores) -->
      <template v-if="activeSection === 'client-management'">
        <!-- Botão para adicionar cliente -->
        <div class="flex justify-end mb-6">
          <UButton
            icon="i-lucide-plus"
            label="Adicionar Cliente"
            color="primary"
            @click="openAddClientDrawer"
          />
        </div>

        <!-- Lista de Clientes -->
        <ClientsList
          ref="clientsListRef"
          @edit="onEditClient"
          @delete="onDeleteClient"
        />
      </template>
    </div>

    <!-- Drawer para Formulário de Conta de Custódia -->
    <ClientOnly>
      <Teleport to="body">
        <UDrawer
          v-model:open="isAccountDrawerOpen"
          direction="right"
          :handle="false"
        >
          <template #content>
            <div class="p-6">
              <CustodyAccountForm
                ref="formRef"
                @account-created="onAccountCreated"
                @account-updated="onAccountUpdated"
              />
            </div>
          </template>
        </UDrawer>
      </Teleport>
    </ClientOnly>

    <!-- Drawer para Formulário de Cliente -->
    <ClientOnly>
      <Teleport to="body">
        <UDrawer
          v-model:open="isClientDrawerOpen"
          direction="right"
          :handle="false"
        >
          <template #content>
            <div class="p-6">
              <ClientForm
                ref="clientFormRef"
                @client-created="onClientCreated"
                @client-updated="onClientUpdated"
              />
            </div>
          </template>
        </UDrawer>
      </Teleport>
    </ClientOnly>
  </div>
</template>
