# Flash Effects - Documentação

## Visão Geral

Os flash effects são efeitos visuais que destacam células de tabelas quando os seus valores mudam em tempo real. Esta funcionalidade é inspirada em plataformas de trading profissionais como Bloomberg Terminal e Stock Analysis.

## Características

- **Flash célula-a-célula**: Apenas as células que mudaram são destacadas
- **Cores intuitivas**: 
  - Verde para valores que aumentaram
  - Vermelho para valores que diminuíram
  - Azul para mudanças neutras
- **Animação suave**: Pulse elegante com transição de 1 segundo
- **Duração configurável**: Por padrão, o flash dura 2 segundos
- **Suporte dark mode**: Cores adaptadas para tema escuro

## Composable: useFlashEffects

### Funções Principais

#### `compareAndFlashCells(oldData, newData, keyField, fieldsToCompare)`

Compara dois arrays de dados célula-a-célula e aplica flash effects apenas nas células que mudaram.

**Parâmetros:**
- `oldData`: Array de dados anteriores
- `newData`: Array de dados novos
- `keyField`: Campo usado como chave única (ex: 'ISIN', 'id')
- `fieldsToCompare`: Array de campos a comparar (ex: ['Preço_Compra', 'Preço_Venda'])

**Exemplo:**
```typescript
const { compareAndFlashCells } = useFlashEffects()

compareAndFlashCells(
  previousData.value,
  newData.value,
  'ISIN',
  ['Preço_Compra', 'Preço_Venda', 'Quantidade_Compra']
)
```

#### `getCellFlashClasses(rowId, columnId)`

Obtém as classes CSS Tailwind para aplicar flash effect numa célula específica.

**Parâmetros:**
- `rowId`: ID único da linha (valor do keyField)
- `columnId`: ID da coluna (nome do campo)

**Retorna:** String com classes CSS Tailwind

**Exemplo:**
```vue
<template>
  <div :class="getCellFlashClasses(row.ISIN, 'Preço_Compra')">
    {{ formatCurrency(row.Preço_Compra) }}
  </div>
</template>
```

#### `addCellFlash(rowId, columnId, type, duration?)`

Adiciona manualmente um flash effect a uma célula específica.

**Parâmetros:**
- `rowId`: ID único da linha
- `columnId`: ID da coluna
- `type`: Tipo de flash ('positive', 'negative', 'neutral')
- `duration`: Duração em ms (padrão: 2000ms)

### Funções de Linha Inteira (Legacy)

Para compatibilidade, o composable também suporta flash effects em linhas inteiras:

- `compareAndFlash(oldData, newData, keyField, valueField)`
- `getFlashClasses(itemId)`
- `addFlash(itemId, type, duration?)`

## Implementação no OrderBookTable

### 1. Importar o Composable

```typescript
import { useFlashEffects } from '~/composables/common/useFlashEffects'

const { compareAndFlashCells, getCellFlashClasses } = useFlashEffects()
```

### 2. Guardar Dados Anteriores

```typescript
const previousOrderBookData = ref<OrderBookDisplay[]>([])

const loadOrderBook = async (force = false) => {
  // Guardar dados anteriores antes de carregar novos
  previousOrderBookData.value = [...orderBookData.value]
  
  const newData = await getOrderBook(force)
  
  // Comparar e aplicar flash effects
  if (previousOrderBookData.value.length > 0) {
    compareAndFlashCells(
      previousOrderBookData.value,
      newData,
      'ISIN',
      ['Preço_Compra', 'Preço_Venda', 'Quantidade_Compra', 'Quantidade_Venda']
    )
  }
  
  orderBookData.value = newData
}
```

### 3. Aplicar Classes nos Slots

```vue
<template #Preço_Compra-cell="{ row }">
  <div :class="getCellFlashClasses(row.original.ISIN, 'Preço_Compra')">
    {{ formatCurrency(row.original['Preço_Compra']) }}
  </div>
</template>
```

## Integração com RealtimeDataSync

O componente `RealtimeDataSync` detecta mudanças na base de dados Supabase e dispara atualizações:

```vue
<RealtimeDataSync
  table-name="ti_livro_ordens"
  :on-data-change="handleRealtimeUpdate"
  :initial-load="true"
/>
```

Quando há uma mudança:
1. `handleRealtimeUpdate` é chamado
2. Dados anteriores são guardados
3. Novos dados são carregados
4. `compareAndFlashCells` compara e aplica flash effects
5. Células que mudaram ficam destacadas por 2 segundos

## Classes CSS Aplicadas

### Positive (Verde)
```css
bg-green-100/80 dark:bg-green-500/15
transition-colors duration-1000 ease-out animate-pulse
```

### Negative (Vermelho)
```css
bg-red-100/80 dark:bg-red-500/15
transition-colors duration-1000 ease-out animate-pulse
```

### Neutral (Azul)
```css
bg-blue-100/80 dark:bg-blue-500/15
transition-colors duration-1000 ease-out animate-pulse
```

## Campos Monitorizados no OrderBook

Os seguintes campos têm flash effects ativos:

1. `Preço_Compra` - Preço de compra
2. `Preço_Venda` - Preço de venda
3. `Quantidade_Compra` - Quantidade disponível para compra
4. `Quantidade_Venda` - Quantidade disponível para venda
5. `Yield_Compra` - Yield de compra
6. `Yield_Venda` - Yield de venda
7. `spread` - Spread absoluto
8. `spread_percentual` - Spread percentual
9. `Última_Cotação` - Última cotação

**Nota**: O campo `VNUA_/_Dividendos` não tem flash effect devido a uma limitação do Vue - o caractere `/` no nome do campo não é permitido em nomes de slots. A formatação normal da coluna continua a funcionar.

## Performance

- **Comparação eficiente**: Usa `Map` para lookup O(1)
- **Limpeza automática**: Flash effects são removidos após 2 segundos
- **Sem re-renders desnecessários**: Apenas células afetadas são atualizadas
- **Memória controlada**: Estados de flash são limpos automaticamente

## Troubleshooting

### Flash effects não aparecem em células específicas

Se uma coluna específica não mostra flash effects, pode ser devido a:

1. **Caracteres especiais no nome**: Colunas com `/` ou outros caracteres especiais no nome não podem usar slots customizados no Vue
   - Exemplo: `VNUA_/_Dividendos` não suporta flash effects
   - Solução: Renomear a coluna na base de dados ou aceitar a limitação

2. **Slot não definido**: Verificar se existe um slot customizado para a coluna no componente da tabela

1. Verificar se `compareAndFlashCells` está a ser chamado após atualização de dados
2. Verificar se o `keyField` está correto e único
3. Verificar se os campos em `fieldsToCompare` existem nos dados
4. Verificar se `getCellFlashClasses` está a ser usado nos slots corretos

### Flash effects aparecem em células erradas

1. Verificar se o `keyField` é único para cada linha
2. Verificar se o `columnId` passado para `getCellFlashClasses` corresponde ao campo correto

### Performance lenta

1. Reduzir número de campos em `fieldsToCompare`
2. Aumentar intervalo de polling do `RealtimeDataSync`
3. Verificar se há muitos dados a serem comparados (considerar paginação)

## Próximos Passos

- [ ] Adicionar flash effects em outras tabelas (MarketData, Watchlist)
- [ ] Permitir configuração de duração do flash
- [ ] Adicionar opção para desativar flash effects
- [ ] Adicionar som opcional quando valores mudam
- [ ] Adicionar indicador de direção (seta para cima/baixo)
