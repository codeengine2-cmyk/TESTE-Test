<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useUserProfileStore } from '~/stores/userProfile'
import DeleteAccountModal from '~/components/settings/DeleteAccountModal.vue'
import ViewTabs from '~/components/common/ViewTabs.vue'
import SimplePagination from '~/components/common/SimplePagination.vue'
import { useCustodyAccounts } from '~/composables/settings/useCustodyAccounts'
import type { CustodyAccount } from '~/types/shared/CustodyAccount'

const emit = defineEmits<{
  edit: [account: CustodyAccount]
  delete: [accountId: number]
}>()

const userProfileStore = useUserProfileStore()
const { fetchAccounts, loading } = useCustodyAccounts()

const accounts = ref<CustodyAccount[]>([])
const showDeleteModal = ref(false)
const accountToDelete = ref<CustodyAccount | null>(null)
const selectedView = ref('own') // 'own' ou 'clients'

// Paginação
const currentPage = ref(1)
const itemsPerPage = ref(10)

// Verificar se é gestor
const isGestor = computed(() => userProfileStore.isGestor)

// Tabs para gestores
const viewTabs = [
  { value: 'own', label: 'Minhas Contas', icon: 'i-lucide-user' },
  { value: 'clients', label: 'Clientes', icon: 'i-lucide-users' }
]

// Filtrar contas baseado na view selecionada
const filteredAccounts = computed(() => {
  if (!isGestor.value) return accounts.value

  if (selectedView.value === 'own') {
    // Mostrar apenas contas sem cliente_id (contas próprias)
    return accounts.value.filter((acc: CustodyAccount) => !acc.cliente_id)
  } else {
    // Mostrar apenas contas com cliente_id (contas de clientes)
    return accounts.value.filter((acc: CustodyAccount) => acc.cliente_id)
  }
})

// Contas paginadas
const paginatedAccounts = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredAccounts.value.slice(start, end)
})

// Reset página ao mudar de view
watch(selectedView, () => {
  currentPage.value = 1
})

onMounted(async () => {
  // Usar cache - não força refresh ao montar
  accounts.value = await fetchAccounts()
})

// Função para recarregar lista (força refresh do cache)
async function refreshAccounts() {
  accounts.value = await fetchAccounts(true)
}

function openDeleteModal(account: CustodyAccount) {
  accountToDelete.value = account
  showDeleteModal.value = true
}

function handleDeleteConfirm() {
  if (accountToDelete.value) {
    emit('delete', accountToDelete.value.id)
    accountToDelete.value = null
  }
}

// Expor para componente pai
defineExpose({ refreshAccounts })
</script>

<template>
  <div class="w-full flex flex-col">
    <!-- Cabeçalho com Tabs (apenas para gestores) -->
    <!-- Envolvido em ClientOnly para evitar mismatch de hidratação -->
    <ClientOnly>
      <ViewTabs
        v-if="isGestor"
        v-model="selectedView"
        :items="viewTabs"
      />
    </ClientOnly>

    <!-- Estado de Loading -->
    <div
      v-if="loading"
      class="flex items-center justify-center py-8"
    >
      <UIcon
        name="i-lucide-loader-circle"
        class="size-6 animate-spin text-primary"
      />
    </div>

    <!-- Estado Vazio -->
    <div
      v-else-if="filteredAccounts.length === 0"
      class="text-center py-12"
    >
      <UIcon
        name="i-lucide-building-2"
        class="size-12 mx-auto mb-4 opacity-50 text-muted"
      />
      <p class="text-sm text-muted">
        {{ selectedView === 'own' ? 'Crie a sua primeira conta de custódia' : 'Nenhuma conta de cliente encontrada' }}
      </p>
    </div>

    <!-- Tabela de Contas -->
    <div
      v-else
      class="w-full"
    >
      <!-- Cabeçalho da Tabela - Desktop -->
      <div
        :class="selectedView === 'clients'
          ? 'hidden lg:grid lg:grid-cols-[1fr_1fr_1fr_1fr_auto]'
          : 'hidden md:grid md:grid-cols-[1fr_1fr_1fr_auto]'"
        class="gap-4 px-4 py-3 text-xs font-medium text-muted uppercase tracking-wider"
      >
        <div v-if="selectedView === 'clients'">
          Cliente
        </div>
        <div>Conta</div>
        <div>Corretora</div>
        <div>Descrição</div>
        <div class="w-20 text-right">
          Ações
        </div>
      </div>

      <!-- Cabeçalho da Tabela - Mobile/Tablet -->
      <div
        :class="selectedView === 'clients'
          ? 'grid grid-cols-[1fr_1fr_auto] lg:hidden'
          : 'grid grid-cols-[1fr_1fr_auto] md:hidden'"
        class="gap-4 px-4 py-3 text-xs font-medium text-muted uppercase tracking-wider"
      >
        <div>{{ selectedView === 'clients' ? 'Cliente' : 'Conta' }}</div>
        <div>Corretora</div>
        <div class="w-16 text-right">
          Ações
        </div>
      </div>

      <!-- Separador -->
      <USeparator />

      <!-- Linhas da Tabela - Desktop -->
      <div
        :class="selectedView === 'clients' ? 'hidden lg:block' : 'hidden md:block'"
      >
        <div
          v-for="account in paginatedAccounts"
          :key="account.id"
          :class="selectedView === 'clients' ? 'grid grid-cols-[1fr_1fr_1fr_1fr_auto]' : 'grid grid-cols-[1fr_1fr_1fr_auto]'"
          class="gap-4 px-4 py-4 items-center hover:bg-muted/5 transition-colors"
        >
          <!-- Cliente (apenas na aba Clientes) -->
          <div
            v-if="selectedView === 'clients'"
            class="min-w-0"
          >
            <p class="text-sm font-medium text-default truncate">
              {{ account.ti_clientes?.nome || '—' }}
            </p>
            <p
              v-if="account.ti_clientes?.email"
              class="text-xs text-muted truncate"
            >
              {{ account.ti_clientes.email }}
            </p>
          </div>

          <!-- Número da Conta -->
          <div class="min-w-0">
            <p class="text-sm font-semibold text-default truncate">
              {{ account.conta }}
            </p>
          </div>

          <!-- Corretora -->
          <div class="min-w-0">
            <p class="text-sm text-default truncate">
              {{ account.ti_correctoras?.nome || '—' }}
            </p>
          </div>

          <!-- Descrição -->
          <div class="min-w-0">
            <p class="text-sm text-muted truncate">
              {{ account.descricao || '—' }}
            </p>
          </div>

          <!-- Botões de Ação - Dropdown Menu -->
          <div class="flex justify-end w-20">
            <UDropdownMenu
              :content="{ align: 'end' }"
              :items="[
                [{
                  label: 'Editar',
                  icon: 'i-lucide-pencil',
                  onSelect: () => $emit('edit', account)
                }],
                [{
                  label: 'Eliminar',
                  icon: 'i-lucide-trash-2',
                  onSelect: () => openDeleteModal(account)
                }]
              ]"
            >
              <UButton
                icon="i-lucide-ellipsis-vertical"
                size="xs"
                color="neutral"
                variant="ghost"
                class="cursor-pointer"
              />
            </UDropdownMenu>
          </div>
        </div>
      </div>

      <!-- Linhas da Tabela - Mobile/Tablet -->
      <div
        :class="selectedView === 'clients' ? 'lg:hidden' : 'md:hidden'"
      >
        <div
          v-for="account in paginatedAccounts"
          :key="account.id"
          class="grid grid-cols-[1fr_1fr_auto] gap-4 px-4 py-4 items-center hover:bg-muted/5 transition-colors"
        >
          <!-- Coluna 1: Cliente/Conta + Número da Conta -->
          <div class="min-w-0">
            <!-- View Clientes: Nome do cliente + conta por baixo -->
            <template v-if="selectedView === 'clients'">
              <p class="text-sm font-medium text-default truncate">
                {{ account.ti_clientes?.nome || '—' }}
              </p>
              <p class="text-xs text-muted truncate">
                {{ account.conta }}
              </p>
            </template>
            <!-- View Próprias: Número da conta -->
            <template v-else>
              <p class="text-sm font-semibold text-default truncate">
                {{ account.conta }}
              </p>
            </template>
          </div>

          <!-- Coluna 2: Corretora + Descrição por baixo -->
          <div class="min-w-0">
            <p class="text-sm text-default truncate">
              {{ account.ti_correctoras?.nome || '—' }}
            </p>
            <p
              v-if="account.descricao"
              class="text-xs text-muted truncate"
            >
              {{ account.descricao }}
            </p>
          </div>

          <!-- Coluna 3: Botões de Ação - Dropdown Menu -->
          <div class="flex justify-end w-16">
            <UDropdownMenu
              :content="{ align: 'end' }"
              :items="[
                [{
                  label: 'Editar',
                  icon: 'i-lucide-pencil',
                  onSelect: () => $emit('edit', account)
                }],
                [{
                  label: 'Eliminar',
                  icon: 'i-lucide-trash-2',
                  onSelect: () => openDeleteModal(account)
                }]
              ]"
            >
              <UButton
                icon="i-lucide-ellipsis-vertical"
                size="xs"
                color="neutral"
                variant="ghost"
                class="cursor-pointer"
              />
            </UDropdownMenu>
          </div>
        </div>
      </div>

      <!-- Paginação (apenas se houver mais de 5 itens) -->
      <SimplePagination
        v-if="filteredAccounts.length > 5"
        v-model:current-page="currentPage"
        v-model:items-per-page="itemsPerPage"
        :total-items="filteredAccounts.length"
        :page-size-options="[5, 10, 20]"
      />
    </div>

    <!-- Modal de Confirmação -->
    <DeleteAccountModal
      v-model:open="showDeleteModal"
      :account="accountToDelete"
      @confirm="handleDeleteConfirm"
    />
  </div>
</template>
