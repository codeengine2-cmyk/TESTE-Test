# Problemas Conhecidos

Este ficheiro documenta problemas conhecidos e soluções alternativas no projeto.

## Hidratação Vue

### Problema: Mismatch de hidratação em componentes com IDs dinâmicos
**Solução**: Usar IDs fixos ou `useId()` do Vue para gerar IDs consistentes entre servidor e cliente.

```vue
<script setup lang="ts">
// ✅ Usar useId() para IDs únicos consistentes
const id = useId()
</script>

<template>
  <div :id="id">...</div>
</template>
```

### Problema: Mismatch de hidratação com dados assíncronos (isGestor, userName, etc.)
**Causa**: Valores de stores Pinia que dependem de dados assíncronos (ex: perfil do utilizador) são diferentes entre servidor e cliente. No servidor, o valor é `undefined`/`false`, mas no cliente após carregamento pode ser `true`.

**Solução**: Envolver componentes condicionais que dependem destes valores em `<ClientOnly>`.

```vue
<template>
  <!-- ❌ Causa mismatch de hidratação -->
  <ClientSelect v-if="isGestor" ... />
  <p v-if="userName">Olá, {{ userName }}</p>

  <!-- ✅ Correto - envolver em ClientOnly -->
  <ClientOnly>
    <ClientSelect v-if="isGestor" ... />
  </ClientOnly>
  
  <ClientOnly>
    <p v-if="userName">Olá, {{ userName }}</p>
  </ClientOnly>
</template>
```

**Componentes afetados corrigidos**:
- `PortfolioControls.vue` - ClientSelect para filtro de cliente
- `TransactionForm.vue` - ViewTabs para gestores
- `TransactionsHeader.vue` - ClientSelect para filtro de cliente
- `CustodyAccountsList.vue` - ViewTabs para gestores
- `portfolio.vue` - Saudação com userName

## Pinia Stores

### Problema: Store não disponível durante SSR
**Solução**: Garantir que a store é acedida dentro de `setup()` ou usar `storeToRefs()` para reatividade.

```typescript
// ✅ Correto
const store = useClientsStore()
const { clients } = storeToRefs(store)

// ❌ Evitar - pode causar problemas de reatividade
const clients = useClientsStore().clients
```

## Supabase

### Problema: Sessão não disponível no servidor
**Solução**: Verificar que `useSsrCookies: true` está configurado no `nuxt.config.ts`.

## ECharts

### Problema: ECharts não renderiza no servidor
**Solução**: O plugin está configurado como `.client.ts` para executar apenas no cliente. Usar `<ClientOnly>` se necessário.

```vue
<template>
  <ClientOnly>
    <VChart :option="chartOption" />
  </ClientOnly>
</template>
```

## Tipos TypeScript

### Problema: Tipos do Supabase desatualizados
**Solução**: Regenerar tipos com o CLI do Supabase:
```bash
npx supabase gen types typescript --project-id <project-id> > app/types/database.types.ts
```

---

*Adicionar novos problemas conhecidos conforme são descobertos.*
