<script setup lang="ts">
import AssetSelect from '~/components/common/AssetSelect.vue'
import DatePicker from '~/components/common/DatePicker.vue'
import ViewTabs from '~/components/common/ViewTabs.vue'
import ClientSelect from '~/components/settings/ClientSelect.vue'
import { useTransactionFormAccounts } from '~/composables/transactions/useTransactionFormAccounts'
import { useTransactionFormCommissions } from '~/composables/transactions/useTransactionFormCommissions'
import { useTransactionFormAccruedInterest } from '~/composables/transactions/useTransactionFormAccruedInterest'
import { useTransactionFormLoader } from '~/composables/transactions/useTransactionFormLoader'
import { useTransactionFormSubmit } from '~/composables/transactions/useTransactionFormSubmit'
import { useTransactionFormProfitCalculation } from '~/composables/transactions/useTransactionFormProfitCalculation'
import { useExchangeRate } from '~/composables/transactions/useExchangeRate'

import type { TransactionWithRelations } from '~/types/shared/Transaction'
import type { AssetSelectOption } from '~/types/shared/Asset'

// Props
const props = defineProps<{
  transaction?: TransactionWithRelations // Transação para edição
}>()

// Emits
const emit = defineEmits<{
  saved: []
  cancel: []
}>()

// Modo de edição
const isEditing = computed(() => !!props.transaction)

// Flag de supressão para edição - evita recálculos durante carregamento
const isLoadingEdit = ref(false)

// Gestão de contas e permissões
const {
  custodyAccount,
  selectedClient,
  selectedTransactionView,
  custodyAccountsData,
  custodyAccounts,
  isCustodyAccountDisabled,
  showClientSelect,
  selectedBrokerName,
  isGestor,
  loadAccounts,
  setTemporaryCustodyAccountFromTransaction
} = useTransactionFormAccounts()

// View tabs para gestores
const transactionViewTabs = [
  { value: 'own', label: 'Minhas Trans.', icon: 'i-lucide-user' },
  { value: 'clients', label: 'Trans. de Clientes', icon: 'i-lucide-users' }
]

const transactionType = ref('compra')
const transactionTypeId = ref<number | null>(null) // ID do tipo de transação original (para edição)
const market = ref<string>('secundário')
const asset = ref<AssetSelectOption | undefined>(undefined)
const settlementDate = ref<Date>()
const quantity = ref('')
const price = ref('')

// IDs de tipos de transação especiais que NÃO devem mostrar tabs Compra/Venda
// 3 = pgto juros, 4 = pgto dividendos
const SPECIAL_TRANSACTION_TYPE_IDS = [3, 4]

// Verificar se é tipo especial (não editável tabs)
const isSpecialTransactionType = computed(() =>
  transactionTypeId.value !== null
  && SPECIAL_TRANSACTION_TYPE_IDS.includes(transactionTypeId.value)
)

// Label para tipos especiais (ex: "Pgto Juros", "Pgto Dividendos")
const specialTransactionLabel = computed(() => {
  if (!isSpecialTransactionType.value) return ''
  // Capitalizar primeira letra de cada palavra
  return transactionType.value
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
})

// Cor dinâmica baseada no tipo de transação
const formColor = computed(() => transactionType.value === 'venda' ? 'secondary' : 'primary')

// Classes de borda colorida leve para inputs
const borderClass = computed(() =>
  transactionType.value === 'venda'
    ? 'border-secondary-200/30 dark:border-secondary-800/30'
    : 'border-primary-200/30 dark:border-primary-800/30'
)

// Carregar contas ao montar o componente
// Nota: Este carregamento é para popular o dropdown de contas de custódia
// Para edição, o formulário carrega imediatamente sem esperar por estas contas
// pois os dados da conta já estão incluídos na transação
onMounted(() => {
  // Carrega contas em paralelo (não bloqueante) - não usa await
  // para não bloquear outras operações do componente
  loadAccounts()
})

// Gestão de Moeda
const { getAssetCurrency, getExchangeRate } = useExchangeRate()
const assetCurrencyCode = ref<string>('')
const exchangeRate = ref<number | null>(null)

watch([asset, settlementDate], async ([newAsset, newDate]) => {
  // Ignorar durante carregamento de edição - dados já preenchidos pelo loader
  if (isLoadingEdit.value) return

  // Se já temos o código da moeda (preenchido pelo loader em modo edição),
  // não buscar novamente - evita chamada redundante ao Supabase
  if (assetCurrencyCode.value && newAsset) {
    // Apenas buscar taxa de câmbio se necessário e ainda não temos
    if (assetCurrencyCode.value !== 'AOA' && newDate && exchangeRate.value === null) {
      const currencyData = await getAssetCurrency(newAsset.id)
      if (currencyData?.id) {
        exchangeRate.value = await getExchangeRate(currencyData.id, newDate)
      }
    }
    return
  }

  if (newAsset) {
    const currencyData = await getAssetCurrency(newAsset.id)
    assetCurrencyCode.value = currencyData?.codigo || ''

    // Se a moeda não for AOA e tivermos uma data, buscar taxa de câmbio
    if (currencyData?.id && assetCurrencyCode.value !== 'AOA' && newDate) {
      exchangeRate.value = await getExchangeRate(currencyData.id, newDate)
    } else {
      exchangeRate.value = null
    }
  } else {
    assetCurrencyCode.value = ''
    exchangeRate.value = null
  }
})

// Total estimado em AOA
const totalInAoa = computed(() => {
  if (!operationTotal.value || !exchangeRate.value || assetCurrencyCode.value === 'AOA') return null
  return operationTotal.value * exchangeRate.value
})

const totalInAoaDisplay = computed(() => {
  if (totalInAoa.value === null) return ''
  return new Intl.NumberFormat('pt-AO', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(totalInAoa.value)
})

const markets = [
  { label: 'Primário', value: 'primário' },
  { label: 'Secundário', value: 'secundário' }
]

const typeOptions = [
  { label: 'Compra', value: 'compra' },
  { label: 'Venda', value: 'venda' }
]

// Cálculo de cupões e juros corridos
const {
  accruedInterest,
  iac,
  netAccruedInterest,
  accruedInterestDisplay,
  iacDisplay,
  netAccruedInterestDisplay,
  handleAccruedInterestInput,
  handleIACInput,
  handleNetAccruedInterestInput
} = useTransactionFormAccruedInterest(asset, settlementDate, quantity, price, transactionTypeId, isLoadingEdit)

// Cálculo de comissões e totais
const {
  commissions,
  commissionRates,
  correctoraCommissionDisplay,
  cevamaCommissionDisplay,
  bodivaCommissionDisplay,
  totalCommissionDisplay,
  ivaDisplay,
  totalWithIvaDisplay,
  operationTotal,
  operationTotalDisplay,
  handleCorrectoraCommissionInput,
  handleCevamaCommissionInput,
  handleBodivaCommissionInput
} = useTransactionFormCommissions(
  custodyAccount,
  transactionType,
  transactionTypeId, // Novo: para detectar tipos especiais
  asset,
  market,
  quantity,
  price,
  netAccruedInterest,
  settlementDate,
  custodyAccountsData,
  isLoadingEdit // Flag para suprimir recálculos durante carregamento de edição
)

// Carregamento de dados para edição
const { loadTransactionData } = useTransactionFormLoader(
  {
    transactionType,
    transactionTypeId, // ID do tipo original para detectar tipos especiais
    market,
    custodyAccount,
    selectedTransactionView,
    selectedClient,
    asset,
    settlementDate,
    quantity,
    price,
    accruedInterest,
    accruedInterestDisplay,
    iac,
    iacDisplay,
    netAccruedInterest,
    netAccruedInterestDisplay
  },
  {
    isGestor
  },
  {
    isLoadingEdit // Flag para controlar supressão de watchers
  },
  {
    // Estado de comissões para preenchimento direto dos valores armazenados
    commissions,
    correctoraCommissionDisplay,
    cevamaCommissionDisplay,
    bodivaCommissionDisplay,
    totalCommissionDisplay,
    ivaDisplay,
    totalWithIvaDisplay,
    operationTotal,
    operationTotalDisplay
  },
  {
    // Estado de moeda para preenchimento direto - evita chamada adicional ao Supabase
    assetCurrencyCode,
    exchangeRate
  }
)

// Watch para carregar dados quando a transação mudar
// Para edição: carrega imediatamente sem esperar por contas (dados vêm da transação)
// Para criação: contas são carregadas em paralelo via loadAccounts() no onMounted
// NOTA: Usando flush: 'sync' para garantir que os valores são preenchidos ANTES da renderização
watch(() => props.transaction, (transaction) => {
  if (isEditing.value && transaction) {
    // Definir item temporário para exibição imediata no dropdown
    // Isto garante que o nome da conta aparece mesmo antes das contas serem carregadas
    setTemporaryCustodyAccountFromTransaction(transaction)

    // Carrega dados da transação imediatamente - SÍNCRONO (dados já disponíveis)
    // Os dados de conta e ativo já estão incluídos na transação (Fase 3)
    loadTransactionData(transaction)
  }
}, { immediate: true, flush: 'sync' })

// Formatadores e handlers de input
const { createNumberInputHandler } = useFormatters()

// Handlers básicos de quantidade e preço
const handleQuantityInput = createNumberInputHandler(quantity, false)
const handlePriceInput = createNumberInputHandler(price, true)

// Submissão do formulário
const { handleSubmit, savingTransaction } = useTransactionFormSubmit(
  {
    custodyAccount,
    asset,
    settlementDate,
    quantity,
    price,
    transactionType,
    market,
    accruedInterest,
    iac,
    netAccruedInterest,
    commissions,
    operationTotal
  },
  {
    isEditing,
    transaction: computed(() => props.transaction)
  },
  {
    onSaved: () => emit('saved')
  }
)

// Cálculo de lucros realizados (apenas para vendas)
const {
  isVenda,
  custoCompraDisplay,
  lucroEstimado,
  lucroEstimadoDisplay,
  saldoSuficiente,
  mensagemSaldoInsuficiente,
  quantidadeDisponivel,
  loading: loadingPrecoMedio
} = useTransactionFormProfitCalculation(
  transactionType,
  custodyAccount,
  asset,
  quantity,
  operationTotal,
  isLoadingEdit
)
</script>

<template>
  <form
    class="space-y-6 max-w-80"
    @submit.prevent="handleSubmit"
  >
    <!-- View Tabs para Gestores -->
    <!-- Envolvido em ClientOnly para evitar mismatch de hidratação -->
    <ClientOnly>
      <ViewTabs
        v-if="isGestor"
        v-model="selectedTransactionView"
        :items="transactionViewTabs"
        :color="formColor"
        centered
      />
    </ClientOnly>

    <!-- Tipo de Transação -->
    <!-- Para tipos especiais (pgto juros, pgto dividendos): mostrar badge não-editável -->
    <!-- Para tipos normais (compra, venda): mostrar tabs editáveis -->
    <div>
      <!-- Badge para tipos especiais -->
      <div
        v-if="isSpecialTransactionType"
        class="flex items-center justify-center py-2"
      >
        <UBadge
          color="info"
          variant="subtle"
          size="lg"
          class="px-4 py-2"
        >
          {{ specialTransactionLabel }}
        </UBadge>
      </div>

      <!-- Tabs para tipos normais -->
      <UTabs
        v-else
        v-model="transactionType"
        :items="typeOptions"
        :color="formColor"
        class="w-full"
      />
    </div>

    <!-- Seletor de Cliente (apenas para gestores na view de clientes) -->
    <UFormField
      v-if="showClientSelect"
      label="Cliente"
      required
      class="w-full"
    >
      <ClientSelect
        v-model="selectedClient"
        placeholder="Selecione o cliente..."
        :color="formColor"
        :class="borderClass"
      />
    </UFormField>

    <!-- Conta de Custódia -->
    <UFormField
      label="Conta de Custódia"
      required
      class="w-full"
    >
      <UInputMenu
        v-model="custodyAccount"
        :items="custodyAccounts"
        :placeholder="isCustodyAccountDisabled ? 'Selecione primeiro o cliente' : 'Selecione a conta'"
        :disabled="isCustodyAccountDisabled"
        value-key="value"
        open-on-focus
        :color="formColor"
        :class="['w-full', borderClass]"
      />
    </UFormField>

    <!-- Mercado -->
    <UFormField
      label="Mercado"
      required
      class="w-full"
    >
      <USelect
        v-model="market"
        :items="markets"
        placeholder="Selecione o mercado"
        value-key="value"
        :color="formColor"
        :class="['w-full', borderClass]"
      />
    </UFormField>

    <!-- Ativo -->
    <UFormField
      label="Ativo"
      required
      class="w-full"
    >
      <AssetSelect
        v-model="asset"
        :color="formColor"
      />
    </UFormField>

    <!-- Data de Liquidação -->
    <UFormField
      label="Data de Liquidação"
      required
      class="w-full"
    >
      <DatePicker
        v-model="settlementDate"
        placeholder="Selecione a data"
        :color="formColor"
      />
    </UFormField>

    <!-- Quantidade -->
    <UFormField
      label="Quantidade"
      required
      class="w-full"
      :error="isVenda && !saldoSuficiente ? (mensagemSaldoInsuficiente || true) : undefined"
    >
      <UInput
        :model-value="quantity"
        placeholder="0"
        :color="isVenda && !saldoSuficiente ? 'error' : formColor"
        :class="['w-full', borderClass]"
        @input="handleQuantityInput"
      />
      <!-- Mostrar quantidade disponível para vendas -->
      <template
        v-if="isVenda && quantidadeDisponivel !== null"
        #hint
      >
        <span class="text-xs text-gray-500">
          Disponível: {{ quantidadeDisponivel }} unidades
        </span>
      </template>
    </UFormField>

    <!-- Preço -->
    <UFormField
      label="Preço"
      required
      class="w-full"
    >
      <UInput
        :model-value="price"
        placeholder="0,00"
        :color="formColor"
        :class="['w-full', borderClass]"
        @input="handlePriceInput"
      />
    </UFormField>

    <!-- Seção de Juros Corridos -->
    <div
      v-if="accruedInterest !== null"
      class="border-t border-gray-200 dark:border-gray-800 pt-6 mt-6"
    >
      <h3 class="flex justify-between items-center text-sm font-semibold text-gray-900 dark:text-white mb-4">
        <span>Juros Corridos</span>
        <span
          v-if="assetCurrencyCode"
          class="text-xs font-normal text-gray-500"
        >{{ assetCurrencyCode }}</span>
      </h3>

      <div class="space-y-4">
        <!-- Juros Corridos Brutos -->
        <UFormField
          label="Juros Corridos Brutos"
          class="w-full"
        >
          <UInput
            :model-value="accruedInterestDisplay"
            placeholder="0,00"
            :color="formColor"
            :class="['w-full', borderClass]"
            @input="handleAccruedInterestInput"
          />
        </UFormField>

        <!-- IAC -->
        <UFormField
          label="IAC"
          class="w-full"
        >
          <UInput
            :model-value="iacDisplay"
            placeholder="0,00"
            :color="formColor"
            :class="['w-full', borderClass]"
            @input="handleIACInput"
          />
        </UFormField>

        <!-- Juros Corridos Líquidos -->
        <UFormField
          label="Juros Corridos Líquidos"
          class="w-full"
        >
          <UInput
            :model-value="netAccruedInterestDisplay"
            placeholder="0,00"
            :color="formColor"
            :class="['w-full bg-gray-50 dark:bg-gray-900', borderClass]"
            @input="handleNetAccruedInterestInput"
          />
        </UFormField>
      </div>
    </div>

    <!-- Seção de Comissões -->
    <div
      v-if="commissions !== null"
      class="border-t border-gray-200 dark:border-gray-800 pt-6 mt-6"
    >
      <h3 class="flex justify-between items-center text-sm font-semibold text-gray-900 dark:text-white mb-4">
        <span>
          Comissões e Taxas
          <span
            v-if="selectedBrokerName"
            class="text-gray-500 font-normal"
          > - {{ selectedBrokerName }}</span>
        </span>
        <span
          v-if="assetCurrencyCode"
          class="text-xs font-normal text-gray-500"
        >{{ assetCurrencyCode }}</span>
      </h3>

      <div class="space-y-4">
        <!-- Comissão Corretora -->
        <UFormField
          label="Comissão Corretora"
          class="w-full"
        >
          <UInput
            :model-value="correctoraCommissionDisplay"
            placeholder="0,00"
            :color="formColor"
            class="w-full text-right"
            @input="handleCorrectoraCommissionInput"
          >
            <template #trailing>
              <span class="text-xs text-gray-500">{{ ((commissionRates?.correctora || 0) * 100).toFixed(2) }}%</span>
            </template>
          </UInput>
        </UFormField>

        <!-- Comissão CEVAMA -->
        <UFormField
          v-if="commissions.cevama > 0"
          label="Comissão CEVAMA"
          class="w-full"
        >
          <UInput
            :model-value="cevamaCommissionDisplay"
            placeholder="0,00"
            :color="formColor"
            class="w-full text-right"
            @input="handleCevamaCommissionInput"
          >
            <template #trailing>
              <span class="text-xs text-gray-500">{{ ((commissionRates?.cevama || 0) * 100).toFixed(2) }}%</span>
            </template>
          </UInput>
        </UFormField>

        <!-- Comissão BODIVA -->
        <UFormField
          v-if="commissions.bodiva > 0"
          label="Comissão BODIVA"
          class="w-full"
        >
          <UInput
            :model-value="bodivaCommissionDisplay"
            placeholder="0,00"
            :color="formColor"
            class="w-full text-right"
            @input="handleBodivaCommissionInput"
          >
            <template #trailing>
              <span class="text-xs text-gray-500">{{ ((commissionRates?.bodiva || 0) * 100).toFixed(2) }}%</span>
            </template>
          </UInput>
        </UFormField>

        <!-- Total de Comissões (sem IVA) -->
        <UFormField
          label="Total de Comissões"
          class="w-full"
        >
          <UInput
            :model-value="totalCommissionDisplay"
            readonly
            class="w-full text-right bg-gray-50 dark:bg-gray-900"
          />
        </UFormField>

        <!-- IVA -->
        <UFormField
          label="IVA"
          class="w-full"
        >
          <UInput
            :model-value="ivaDisplay"
            readonly
            class="w-full text-right bg-gray-50 dark:bg-gray-900"
          >
            <template #trailing>
              <span class="text-xs text-gray-500">14.00%</span>
            </template>
          </UInput>
        </UFormField>

        <!-- Total com IVA -->
        <UFormField
          label="Total de Comissões e Taxas"
          class="w-full"
        >
          <UInput
            :model-value="totalWithIvaDisplay"
            readonly
            class="w-full text-right bg-gray-100 dark:bg-gray-800 font-semibold"
          />
        </UFormField>
      </div>
    </div>

    <!-- Seção de Total da Operação -->
    <div
      v-if="operationTotal !== null"
      class="border-t border-gray-200 dark:border-gray-800 pt-6 mt-6"
    >
      <div class="flex justify-between items-center">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">
          {{ transactionType === 'compra' ? 'Total a Pagar' : 'Total a Receber' }}
        </span>
        <div class="flex flex-col items-end">
          <div class="flex items-baseline gap-1">
            <span class="text-xl font-semibold text-gray-900 dark:text-white">
              {{ operationTotalDisplay }}
            </span>
            <span
              v-if="assetCurrencyCode"
              class="text-sm text-gray-400 font-normal"
            >
              {{ assetCurrencyCode }}
            </span>
          </div>

          <!-- Valor convertido em AOA se moeda != AOA -->
          <div
            v-if="totalInAoaDisplay && assetCurrencyCode !== 'AOA'"
            class="flex items-baseline gap-1 mt-1"
          >
            <span class="text-xs text-gray-500 font-medium">
              ≈ {{ totalInAoaDisplay }}
            </span>
            <span class="text-[10px] text-gray-400">
              AOA
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Seção de Lucros Realizados (apenas para vendas) -->
    <div
      v-if="isVenda"
      class="border border-secondary-500/30 dark:border-secondary-600/30 rounded-lg p-4 mt-6"
    >
      <!-- Header com moeda -->
      <div class="flex justify-end mb-3">
        <span
          v-if="assetCurrencyCode"
          class="text-xs text-gray-500"
        >{{ assetCurrencyCode }}</span>
      </div>

      <!-- Linhas de valores -->
      <div class="space-y-2">
        <!-- Total a Receber -->
        <div class="flex justify-between items-center">
          <span class="text-sm text-gray-600 dark:text-gray-400">Total a Receber</span>
          <span class="text-sm font-medium text-gray-900 dark:text-white">
            {{ operationTotalDisplay || '—' }}
          </span>
        </div>

        <!-- Custo de Compra -->
        <div class="flex justify-between items-center">
          <span class="text-sm text-gray-600 dark:text-gray-400">Custo de Compra</span>
          <span class="text-sm font-medium text-gray-900 dark:text-white">
            <template v-if="loadingPrecoMedio">
              <UIcon
                name="i-lucide-loader-2"
                class="animate-spin w-4 h-4"
              />
            </template>
            <template v-else>
              {{ custoCompraDisplay }}
            </template>
          </span>
        </div>

        <!-- Lucros Realizados -->
        <div class="flex justify-between items-center pt-2 border-t border-gray-200 dark:border-gray-700">
          <span class="text-sm font-medium text-gray-700 dark:text-gray-300">Lucros Realizados</span>
          <span
            class="text-sm font-semibold"
            :class="lucroEstimado !== null && lucroEstimado >= 0
              ? 'text-green-600 dark:text-green-400'
              : 'text-red-600 dark:text-red-400'"
          >
            <template v-if="loadingPrecoMedio">
              <UIcon
                name="i-lucide-loader-2"
                class="animate-spin w-4 h-4"
              />
            </template>
            <template v-else>
              {{ lucroEstimadoDisplay }}
            </template>
          </span>
        </div>
      </div>
    </div>

    <!-- Botões -->
    <div class="flex gap-3 pt-4">
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        label="Cancelar"
        @click="emit('cancel')"
      />
      <UButton
        type="submit"
        :color="formColor"
        :label="isEditing ? 'Atualizar Transação' : 'Salvar Transação'"
        :loading="savingTransaction"
        :disabled="savingTransaction"
      />
    </div>
  </form>
</template>
