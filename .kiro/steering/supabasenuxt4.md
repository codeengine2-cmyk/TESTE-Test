# Guia: @nuxtjs/supabase

**Atenção**: Este é um guia de referência. Seguir as instruções do desenvolvedor.

## Instalação e Configuração

### Instalação
```bash
npx nuxi@latest module add supabase
```

### Configuração básica (nuxt.config.ts)
```ts
export default defineNuxtConfig({
  modules: ['@nuxtjs/supabase'],
  supabase: {
    // Opções opcionais
  }
})
```

### Variáveis de ambiente (.env)
```bash
SUPABASE_URL="https://example.supabase.co"
SUPABASE_KEY="<your_key>"
SUPABASE_SERVICE_KEY="<service_key>" # Opcional
```

## Opções Principais

- **`useSsrCookies`** (padrão: `true`): Permite acesso à sessão no servidor via cookies
- **`redirect`** (padrão: `true`): Redirecionamento automático para login
- **`redirectOptions`**: Configuração de rotas de login/callback
  ```ts
  redirectOptions: {
    login: '/login',
    callback: '/confirm',
    exclude: [], // Páginas sem autenticação
    include: undefined, // Apenas páginas específicas
    saveRedirectToCookie: false // Guarda página original no cookie
  }
  ```
- **`types`** (padrão: `./types/database.types.ts`): Path para tipos TypeScript

## Composables Principais

- **`useSupabaseClient()`**: Cliente Supabase
- **`useSupabaseUser()`**: Utilizador atual (reativo)
- **`useSupabaseCookieRedirect()`**: Gere redirecionamento via cookie
- **`serverSupabaseClient()`**: Cliente no servidor
- **`serverSupabaseServiceRole()`**: Cliente com privilégios admin

## Autenticação - Fluxo PKCE

### 1. Página de Login (/login)
```vue
<script setup lang="ts">
const supabase = useSupabaseClient()
const email = ref('')

const signInWithOtp = async () => {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.value,
    options: {
      emailRedirectTo: 'http://localhost:3000/confirm',
    }
  })
  if (error) console.log(error)
}
</script>
```

### 2. Página de Confirmação (/confirm)
```vue
<script setup lang="ts">
const user = useSupabaseUser()

watch(user, () => {
  if (user.value) {
    return navigateTo('/')
  }
}, { immediate: true })
</script>
```

## Reset de Senha

### 1. Solicitar reset
```typescript
const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
  redirectTo: 'https://example.com/password/update',
})
```

### 2. Atualizar senha
```typescript
const { data, error } = await supabase.auth.updateUser({
  password: newPassword
})
```

## SSR (Server-Side Rendering)

O módulo `@nuxtjs/supabase` **suporta SSR nativamente** com `useSsrCookies: true` (padrão).

### Benefícios do SSR com Supabase
- ✅ Sessão disponível no servidor via cookies
- ✅ Dados podem ser carregados no servidor
- ✅ Melhor SEO e performance
- ✅ Menos "flash" de conteúdo não autenticado

### Padrão recomendado
```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  supabase: {
    redirect: false, // Gerir redirect manualmente se necessário
    useSsrCookies: true // Padrão - mantém SSR a funcionar
  }
})
```

## Observações Importantes

- Configurar URLs de redirect no dashboard do Supabase
- Ativar os provedores de autenticação desejados
- Para `useSsrCookies: false`, perde-se suporte a SSR
- O módulo usa PKCE por padrão para segurança
- TypeScript types são gerados automaticamente do schema
