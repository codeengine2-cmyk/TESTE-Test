# Requirements: Migrar useClients para Store Pinia

## Introdução

Atualmente, a lista de clientes do gestor é gerenciada através do composable `app/composables/settings/useClients.ts`. Como essa lista é usada constantemente em todo o app quando o usuário é gestor, faz sentido transformá-la em uma store Pinia para:

1. **Estado centralizado**: Evitar múltiplas chamadas à API
2. **Reatividade global**: Mudanças refletidas automaticamente em todos os componentes
3. **Cache**: Dados carregados uma vez e reutilizados
4. **Consistência**: Seguir o padrão já usado em `stores/userProfile.ts` e `stores/brokers.ts`

## Glossário

- **Store**: Gerenciador de estado global usando Pinia
- **Composable**: Função reutilizável do Vue 3 Composition API
- **Cache**: Armazenamento temporário de dados para evitar chamadas repetidas à API
- **CRUD**: Create, Read, Update, Delete (operações básicas de dados)
- **Gestor**: Usuário que gerencia carteiras de clientes
- **Cliente**: Pessoa física ou jurídica cujos investimentos são gerenciados pelo gestor
- **Supabase**: Backend-as-a-Service usado para autenticação e banco de dados
- **RLS**: Row Level Security (segurança em nível de linha do Supabase)

## Análise do Sistema Atual

### Composable Existente

- **Localização**: `app/composables/settings/useClients.ts`
- **Funcionalidades**: 
  - `fetchClients()` - Busca clientes do gestor autenticado
  - `createClient()` - Cria novo cliente
  - `updateClient()` - Atualiza cliente existente
  - `deleteClient()` - Remove cliente
- **Estado**: `clients`, `loading`, `error`

### Componentes que Usam useClients

Identificados 4 arquivos que importam e usam `useClients`:

#### 1. `app/pages/settings.vue`
**Uso**: Página principal de configurações
- **Métodos usados**: `deleteClient()`
- **Padrão**: Importa apenas a função `deleteClient` para deletar clientes
- **Fluxo**: Chama `deleteClient()` → Exibe toast → Atualiza lista via ref

#### 2. `app/components/settings/ClientForm.vue`
**Uso**: Formulário de criação/edição de clientes
- **Métodos usados**: `createClient()`, `updateClient()`, `loading`, `error`
- **Padrão**: CRUD completo (criar e atualizar)
- **Fluxo**: 
  - Modo criação: `createClient()` → Limpa form → Emite evento `clientCreated`
  - Modo edição: `updateClient()` → Limpa form → Emite evento `clientUpdated`
- **Estados**: Usa `loading` para desabilitar botão, `error` para exibir mensagens

#### 3. `app/components/settings/ClientSelect.vue`
**Uso**: Dropdown para seleção de cliente
- **Métodos usados**: `clients`, `loading`, `fetchClients()`
- **Padrão**: Leitura apenas (fetch + lista)
- **Fluxo**: 
  - Carrega clientes ao abrir menu (lazy loading)
  - Carrega automaticamente se houver `modelValue` (modo edição)
  - Transforma clientes em opções de select
- **Estados**: Usa `loading` para indicador, `clients` para popular dropdown
- **Cache local**: Usa flag `clientsLoaded` para evitar múltiplas chamadas

#### 4. `app/components/settings/ClientsList.vue`
**Uso**: Lista de clientes com ações
- **Métodos usados**: `clients`, `loading`, `fetchClients()`
- **Padrão**: Leitura + navegação
- **Fluxo**: 
  - `onMounted()` → `fetchClients()`
  - Expõe método `refreshClients()` para recarregar
  - Emite eventos `edit` e `delete` para componente pai
- **Estados**: Usa `loading` para spinner, `clients` para renderizar lista

### Padrões Identificados

1. **Separação de responsabilidades**: 
   - Form = CRUD (create/update)
   - List = Read + navegação
   - Page = Orquestração + delete

2. **Comunicação via eventos**:
   - Componentes filhos emitem eventos (`clientCreated`, `clientUpdated`)
   - Componente pai coordena refresh da lista

3. **Estados compartilhados**:
   - `loading`: Usado em todos os componentes
   - `error`: Usado apenas no form
   - `clients`: Usado em list e select

4. **Cache manual**:
   - `ClientSelect` implementa flag `clientsLoaded` para evitar recargas
   - Outros componentes sempre chamam `fetchClients()`

5. **Refresh manual**:
   - Lista expõe método `refreshClients()` 
   - Pai chama via ref após operações CRUD

### Stores de Referência

- `stores/userProfile.ts` - Gerencia perfil do usuário
- `stores/brokers.ts` - Gerencia lista de corretoras

## Requisitos

### Requisito 1: Estado Global de Clientes

**User Story:** Como desenvolvedor, quero que o estado dos clientes seja gerenciado globalmente, para que todos os componentes compartilhem os mesmos dados sem duplicação.

#### Acceptance Criteria

1. WHEN THE ClientsStore é inicializada, THE ClientsStore SHALL manter uma lista reativa de clientes do gestor autenticado
2. WHEN qualquer componente modifica os dados de clientes, THE ClientsStore SHALL propagar as mudanças automaticamente para todos os componentes que usam esses dados
3. THE ClientsStore SHALL incluir estados de `loading` e `error` acessíveis por todos os componentes
4. THE ClientsStore SHALL garantir que múltiplas instâncias da store referenciem o mesmo estado (singleton pattern)

### Requisito 2: Operações CRUD Completas

**User Story:** Como gestor, quero criar, visualizar, atualizar e deletar clientes, para que eu possa gerenciar minha base de clientes de forma eficiente.

#### Acceptance Criteria

1. WHEN THE ClientsStore busca clientes, THE ClientsStore SHALL carregar a lista completa de clientes do gestor autenticado via Supabase
2. WHEN THE ClientsStore cria um novo cliente, THE ClientsStore SHALL adicionar o cliente ao banco de dados e atualizar o cache local sem recarregar todos os dados
3. WHEN THE ClientsStore atualiza um cliente existente, THE ClientsStore SHALL modificar o cliente no banco de dados e atualizar o cache local sem recarregar todos os dados
4. WHEN THE ClientsStore deleta um cliente, THE ClientsStore SHALL remover o cliente do banco de dados e atualizar o cache local sem recarregar todos os dados
5. IF uma operação CRUD falha, THEN THE ClientsStore SHALL retornar null ou false e armazenar a mensagem de erro no estado

### Requisito 3: Sistema de Cache Inteligente

**User Story:** Como desenvolvedor, quero que a store implemente cache inteligente, para que o app não faça chamadas desnecessárias à API e melhore a performance.

#### Acceptance Criteria

1. WHEN THE ClientsStore carrega dados pela primeira vez, THE ClientsStore SHALL marcar o estado como inicializado usando uma flag `initialized`
2. WHEN THE ClientsStore recebe uma solicitação de busca e os dados já foram carregados, THE ClientsStore SHALL retornar os dados em cache sem fazer nova chamada à API
3. WHEN THE ClientsStore recebe uma solicitação de busca com parâmetro `force` igual a true, THE ClientsStore SHALL ignorar o cache e buscar dados atualizados da API
4. WHEN THE ClientsStore executa operações de criar, atualizar ou deletar, THE ClientsStore SHALL modificar o array local de clientes sem fazer nova busca completa
5. THE ClientsStore SHALL manter a consistência entre o cache local e o banco de dados após cada operação CRUD

### Requisito 4: Compatibilidade com Código Existente

**User Story:** Como desenvolvedor, quero que a migração para store não quebre funcionalidades existentes, para que o app continue funcionando normalmente durante e após a migração.

#### Acceptance Criteria

1. WHEN componentes são migrados para usar a store, THE ClientsStore SHALL fornecer uma API similar ao composable atual
2. WHEN todos os componentes são migrados, THE Sistema SHALL manter todas as funcionalidades existentes de criação, edição, listagem e deleção de clientes
3. WHEN um componente usa a store, THE ClientsStore SHALL fornecer os mesmos estados (`clients`, `loading`, `error`) que o composable fornecia
4. THE ClientsStore SHALL permitir migração gradual, onde composable e store podem coexistir temporariamente
5. WHEN a migração é concluída, THE Sistema SHALL funcionar sem erros de runtime ou TypeScript

### Requisito 5: Gestão de Sessão e Logout

**User Story:** Como gestor, quero que meus dados sejam limpos quando eu fizer logout, para que dados sensíveis não permaneçam em memória após encerrar a sessão.

#### Acceptance Criteria

1. WHEN o gestor faz logout, THE ClientsStore SHALL limpar completamente o estado (clientes, loading, error, initialized)
2. WHEN o gestor faz login novamente, THE ClientsStore SHALL carregar os dados do novo usuário sem resíduos da sessão anterior
3. THE ClientsStore SHALL fornecer um método `reset()` que pode ser chamado durante o processo de logout
4. WHEN o método `reset()` é chamado, THE ClientsStore SHALL restaurar o estado para os valores iniciais
5. THE Sistema SHALL integrar a chamada ao `reset()` no fluxo de logout existente

### Requisito 6: Padrões e Convenções do Projeto

**User Story:** Como desenvolvedor, quero que a store siga os padrões estabelecidos no projeto, para que o código seja consistente e fácil de manter.

#### Acceptance Criteria

1. THE ClientsStore SHALL seguir a mesma estrutura das stores existentes (`userProfile.ts`, `brokers.ts`)
2. THE ClientsStore SHALL usar aliases corretos do projeto (`~~/stores/clients`, `~~/shared/types/Client`)
3. THE ClientsStore SHALL manter tipagem forte com TypeScript em todos os métodos e propriedades
4. THE ClientsStore SHALL usar Composition API do Pinia (defineStore com setup syntax)
5. THE ClientsStore SHALL usar tipos do Supabase gerados em `~/types/database.types.ts`

### Requisito 7: Performance e Otimização

**User Story:** Como usuário, quero que o app responda rapidamente, para que eu possa trabalhar de forma eficiente sem esperas desnecessárias.

#### Acceptance Criteria

1. WHEN dados estão em cache, THE ClientsStore SHALL retornar dados instantaneamente sem delay perceptível
2. WHEN operações CRUD são executadas, THE ClientsStore SHALL atualizar a UI de forma otimista sem bloquear a interface
3. THE ClientsStore SHALL evitar chamadas duplicadas à API quando múltiplos componentes solicitam os mesmos dados simultaneamente
4. WHEN a lista de clientes é grande, THE Sistema SHALL renderizar a lista sem lag ou travamentos
5. THE ClientsStore SHALL minimizar re-renderizações desnecessárias usando reatividade granular do Vue

### Requisito 8: Tratamento de Erros Robusto

**User Story:** Como usuário, quero receber feedback claro quando algo der errado, para que eu saiba o que aconteceu e possa tomar ação apropriada.

#### Acceptance Criteria

1. WHEN uma operação falha, THE ClientsStore SHALL capturar o erro e armazenar uma mensagem descritiva no estado `error`
2. WHEN uma operação falha, THE ClientsStore SHALL logar o erro no console para facilitar debugging
3. WHEN uma operação falha, THE ClientsStore SHALL retornar null (para create/update) ou false (para delete) para indicar falha
4. IF um erro de rede ocorre, THEN THE ClientsStore SHALL fornecer mensagem de erro amigável ao usuário
5. WHEN uma operação é bem-sucedida após um erro anterior, THE ClientsStore SHALL limpar o estado de erro

## Questões Respondidas

### 1. Inicialização da Store
**Pergunta**: A store deve carregar dados automaticamente ou apenas quando solicitado?

**Resposta**: Apenas quando solicitado (lazy loading). Componentes devem chamar explicitamente `fetchClients()` quando precisarem dos dados. Isso evita carregamento desnecessário e dá controle aos componentes sobre quando buscar dados.

### 2. Getters Úteis
**Pergunta**: Quais getters seriam úteis além do estado básico?

**Resposta**: 
- `sortedClients`: Retorna clientes ordenados alfabeticamente por nome
- `getClientById`: Função que recebe um ID e retorna o cliente correspondente
- `hasClients`: Boolean indicando se há clientes cadastrados

### 3. Sincronização entre Componentes
**Pergunta**: Como garantir que mudanças em um componente refletem em outros?

**Resposta**: Através da reatividade nativa do Pinia. Quando a store atualiza o array de clientes, todos os componentes que usam `storeToRefs()` são automaticamente atualizados. Não é necessário sistema de eventos ou refresh manual.

### 4. Integração com Logout
**Pergunta**: Onde chamar o método `reset()` da store?

**Resposta**: No composable `useAuth` (se existir) ou no componente/página que gerencia o logout. O método deve ser chamado antes ou durante o processo de `supabase.auth.signOut()`.

## Dependências

- **Pinia**: Já instalado e configurado no projeto
- **Supabase**: Já configurado com módulo `@nuxtjs/supabase`
- **TypeScript**: Tipos já definidos em `shared/types/Client.ts`
- **Database Types**: Tipos do Supabase em `app/types/database.types.ts`

## Restrições

1. A store deve respeitar RLS (Row Level Security) do Supabase
2. Apenas o gestor autenticado pode acessar seus próprios clientes
3. Não deve haver breaking changes na API pública durante migração gradual
4. Deve funcionar tanto em SSR quanto em client-side rendering

## Critérios de Sucesso

1. ✅ Todos os 4 componentes migrados com sucesso
2. ✅ Nenhuma funcionalidade quebrada
3. ✅ Redução de ~70% nas chamadas à API (medido via DevTools)
4. ✅ Tempo de resposta instantâneo para operações em cache
5. ✅ Código passa em type checking (`npm run typecheck`)
6. ✅ Código passa em linting (`npm run lint`)
7. ✅ Testes manuais de todos os cenários CRUD funcionando
8. ✅ Logout limpa estado corretamente
