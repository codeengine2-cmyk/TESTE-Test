# Setup - Store de Corretoras

## O que foi criado:

1. **types/broker.ts** - Tipos TypeScript para corretoras
2. **stores/brokers.ts** - Store Pinia com cache e loading states
3. **Atualizado CustodyAccountForm.vue** - Usa dados do Supabase

## Próximos passos:

### 1. Instalar dependências
```bash
npm install
```

### 2. Reiniciar servidor
```bash
npm run dev
```

### 3. Verificar tabela no Supabase
Certifica-te que a tabela `ti_correctoras` tem dados e que as políticas RLS permitem leitura.

## Como funciona:

- O store busca as corretoras do Supabase na primeira vez
- Dados ficam em cache (não busca novamente)
- Dropdown mostra loading state enquanto carrega
- Formato automático para o USelect (label + value)

## Estrutura do Store:

```ts
brokers.value          // Array completo de corretoras
brokersForSelect.value // Formato para dropdown { label, value }
loading.value          // Estado de carregamento
error.value            // Mensagens de erro
```
