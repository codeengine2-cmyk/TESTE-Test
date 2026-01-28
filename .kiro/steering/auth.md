# Autenticação

## Estrutura

O projeto usa Supabase para autenticação com o módulo `@nuxtjs/supabase`.

### Páginas

- **`/login`** - Página de login com email e senha
- **`/confirm`** - Página de callback para confirmação de autenticação

### Componentes

- **`AuthForm.vue`** - Componente de formulário de autenticação em `app/components/auth/`
- **`UAuthForm`** - Componente nativo do Nuxt UI para autenticação
  - Configurado via props `fields` (array de campos)
  - Suporte a validação, loading states e mensagens de erro
  - Totalmente customizável via slots

## Fluxo de Autenticação

1. Utilizador acede a `/login`
2. Preenche email e senha no formulário
3. Ao submeter, chama `supabase.auth.signInWithPassword()`
4. Se sucesso, redireciona para `/`
5. Se erro, exibe mensagem de erro

## Composables Utilizados

- `useSupabaseClient()` - Cliente Supabase para operações de auth
- `useSupabaseUser()` - Utilizador autenticado (reativo)
- `useAuth()` - Composable customizado em `app/composables/common/useAuth.ts`

## Configuração

As credenciais do Supabase devem estar no `.env`:

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
```

## Componentes Nuxt UI Usados

- `UPageCard` - Container da página de login
- `UAuthForm` - Formulário de autenticação completo
- `UAlert` - Exibição de mensagens de erro
- `UIcon` - Ícones (loading, email, lock)
- `UButton` - Botões de ação

## Proteção de Rotas

Configuração no `nuxt.config.ts`:

```ts
supabase: {
  redirect: true,
  redirectOptions: {
    login: '/login',
    callback: '/confirm',
    exclude: ['/login', '/confirm'] // Páginas públicas
  }
}
```

## Store de Perfil

O perfil do utilizador é gerido pela store `userProfile`:

```typescript
import { useUserProfileStore } from '~/stores/userProfile'

const userProfileStore = useUserProfileStore()
// Aceder ao perfil do utilizador autenticado
```
