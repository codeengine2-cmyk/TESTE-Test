# Implementação de Flash Effects - Resumo

## ✅ O Que Foi Implementado

### 1. Composable `useFlashEffects`
**Localização**: `app/composables/common/useFlashEffects.ts`

Composable completo para gerir flash effects em tabelas com dados em tempo real:

- ✅ `compareAndFlashCells()` - Compara dados célula-a-célula
- ✅ `getCellFlashClasses()` - Retorna classes CSS para flash
- ✅ `addCellFlash()` - Adiciona flash manualmente
- ✅ Suporte a 3 tipos: positive (verde), negative (vermelho), neutral (azul)
- ✅ Duração configurável (padrão: 2 segundos)
- ✅ Limpeza automática de estados

### 2. OrderBookTable com Flash Effects
**Localização**: `app/components/insights/OrderBookTable.vue`

Tabela do Livro de Ordens com flash effects célula-a-célula:

- ✅ Integração com `useFlashEffects`
- ✅ Integração com `RealtimeDataSync`
- ✅ 9 colunas com flash effects ativos
- ✅ Comparação automática quando dados mudam
- ✅ Formatação preservada (moeda, percentagem, números)

### 3. Documentação
**Localização**: `docs/flash-effects.md`

Documentação completa sobre:

- ✅ Como usar o composable
- ✅ Implementação no OrderBookTable
- ✅ Integração com RealtimeDataSync
- ✅ Classes CSS aplicadas
- ✅ Troubleshooting e limitações

## 📊 Colunas com Flash Effects

| Coluna | Tipo | Formatação |
|--------|------|------------|
| `Preço_Compra` | Moeda | EUR |
| `Preço_Venda` | Moeda | EUR |
| `Quantidade_Compra` | Número | Inteiro |
| `Quantidade_Venda` | Número | Inteiro |
| `Yield_Compra` | Percentagem | 2 decimais |
| `Yield_Venda` | Percentagem | 2 decimais |
| `spread` | Moeda | EUR |
| `spread_percentual` | Percentagem | 2 decimais |
| `Última_Cotação` | Moeda | EUR |

## 🎨 Cores dos Flash Effects

### Light Mode
- 🟢 **Positive**: `bg-green-100/80` (verde claro)
- 🔴 **Negative**: `bg-red-100/80` (vermelho claro)
- 🔵 **Neutral**: `bg-blue-100/80` (azul claro)

### Dark Mode
- 🟢 **Positive**: `bg-green-500/15` (verde escuro)
- 🔴 **Negative**: `bg-red-500/15` (vermelho escuro)
- 🔵 **Neutral**: `bg-blue-500/15` (azul escuro)

## 🔄 Fluxo de Funcionamento

```
1. RealtimeDataSync detecta mudança na BD
         ↓
2. handleRealtimeUpdate() é chamado
         ↓
3. Dados anteriores são guardados
         ↓
4. Novos dados são carregados
         ↓
5. compareAndFlashCells() compara célula-a-célula
         ↓
6. getCellFlashClasses() retorna classes CSS
         ↓
7. Células destacadas por 2 segundos
         ↓
8. Flash desaparece automaticamente
```

## ⚠️ Limitações Conhecidas

### 1. Coluna `VNUA_/_Dividendos`
**Problema**: O caractere `/` no nome da coluna não é permitido em nomes de slots Vue.

**Impacto**: Esta coluna não tem flash effects, mas a formatação normal funciona.

**Soluções possíveis**:
- Renomear coluna na BD (ex: `VNUA_Dividendos`)
- Criar componente wrapper customizado
- Aceitar a limitação (recomendado)

### 2. Performance com Muitos Dados
**Problema**: Comparar muitas linhas e colunas pode ser lento.

**Mitigação**:
- Usar paginação (já implementado)
- Limitar número de campos monitorizados
- Aumentar intervalo de polling do RealtimeDataSync

## 🧪 Como Testar

### 1. Testar Manualmente
1. Aceder à página `/insights`
2. Selecionar categoria "Obrigações"
3. Ir para "Livro de Ordens"
4. Fazer uma mudança na tabela `ti_livro_ordens` no Supabase
5. Observar células a piscar verde/vermelho

### 2. Testar com Simulação
Usar o componente de demonstração (se criado):
```vue
<FlashEffectsDemo />
```

## 📝 Código de Exemplo

### Usar Flash Effects em Outra Tabela

```typescript
// 1. Importar composable
import { useFlashEffects } from '~/composables/common/useFlashEffects'

// 2. Inicializar
const { compareAndFlashCells, getCellFlashClasses } = useFlashEffects()

// 3. Guardar dados anteriores
const previousData = ref([])

// 4. Ao atualizar dados
const updateData = async () => {
  previousData.value = [...data.value]
  data.value = await fetchNewData()
  
  compareAndFlashCells(
    previousData.value,
    data.value,
    'id', // Campo único
    ['price', 'volume'] // Campos a monitorizar
  )
}
```

```vue
<!-- 5. No template -->
<template #price-cell="{ row }">
  <div :class="getCellFlashClasses(row.id, 'price')">
    {{ formatCurrency(row.price) }}
  </div>
</template>
```

## 🚀 Próximos Passos

- [ ] Adicionar flash effects em `MarketDataTable`
- [ ] Adicionar flash effects em `WatchlistTable`
- [ ] Adicionar opção para desativar flash effects
- [ ] Adicionar configuração de duração do flash
- [ ] Adicionar som opcional quando valores mudam
- [ ] Adicionar indicador de direção (seta ↑/↓)

## 📚 Referências

- [Documentação Flash Effects](./flash-effects.md)
- [Composable useFlashEffects](../app/composables/common/useFlashEffects.ts)
- [OrderBookTable](../app/components/insights/OrderBookTable.vue)
- [RealtimeDataSync](../app/components/common/RealtimeDataSync.vue)

---

**Data de Implementação**: 21 de Janeiro de 2025  
**Versão**: 1.0.0  
**Status**: ✅ Completo e Funcional
