---
title: Verificações de Qualidade de Código
description: Guia para resolver erros de lint, typecheck e build
inclusion: always
---

# Verificações de Qualidade de Código

Este guia documenta o processo correto para verificar e corrigir problemas de qualidade de código no projeto.

## Ordem de Execução

Sempre executar as verificações nesta ordem:

1. **Lint** - Verifica estilo e padrões de código
2. **Typecheck** - Verifica tipos TypeScript
3. **Build** - Compila o projeto para produção

## 1. Lint (ESLint)

### Comando
```bash
npm run lint
```

### Processo de Correção

#### Passo 1: Analisar os Erros
Antes de corrigir automaticamente, **sempre analisar** os erros reportados:
- Identificar quais ficheiros têm erros
- Classificar erros por tipo (trailing spaces, operator linebreak, arrow parens, etc.)
- Verificar se há erros críticos vs warnings

#### Passo 2: Fazer Commit Antes de Corrigir
**CRÍTICO**: Sempre fazer commit do código funcional antes de corrigir lint:
```bash
git add -A
git commit -m "feat: implementar funcionalidade X"
```

Isto cria um ponto de restauro caso as correções quebrem algo.

#### Passo 3: Corrigir Manualmente Erros Críticos
Corrigir manualmente os seguintes tipos de erros (não usar `--fix`):

##### Trailing Spaces
Remover espaços no final das linhas:
```typescript
// ❌ Errado (espaço no final)
const value = 123  

// ✅ Correto
const value = 123
```

##### Operator Linebreak
Colocar operadores ternários no início da linha:
```typescript
// ❌ Errado
const result = condition ? 'yes' : 
  'no'

// ✅ Correto
const result = condition
  ? 'yes'
  : 'no'
```

##### Arrow Function Parens
Adicionar parênteses em arrow functions com corpo:
```typescript
// ❌ Errado
const fn = row => {
  return row.value
}

// ✅ Correto
const fn = (row) => {
  return row.value
}
```

##### Missing Newline at End of File
Adicionar linha vazia no final do ficheiro.

##### Explicit Any
Adicionar comentário de disable quando `any` é necessário:
```typescript
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const value = (obj as any).property
```

#### Passo 4: Verificar Novamente
```bash
npm run lint
```

#### Passo 5: Ignorar Warnings Não Críticos
Warnings como `vue/max-attributes-per-line` podem ser ignorados se não afetarem funcionalidade.

### Erros Comuns e Soluções

| Erro | Causa | Solução |
|------|-------|---------|
| `Trailing spaces not allowed` | Espaços no final da linha | Remover espaços |
| `Newline required at end of file` | Falta linha vazia no final | Adicionar `\n` no final |
| `':' should be placed at the beginning of the line` | Operador ternário mal posicionado | Mover `:` para início da linha |
| `Expected parentheses around arrow function argument` | Falta parênteses em arrow function | Adicionar `()` no parâmetro |
| `Unexpected any` | Uso de `any` sem disable | Adicionar `eslint-disable-next-line` |

## 2. Typecheck

### Comando
```bash
npm run typecheck
```

### Processo de Verificação

#### Passo 1: Executar Typecheck
```bash
npm run typecheck
```

#### Passo 2: Analisar Output
- Verificar se há erros de tipos
- Identificar ficheiros com problemas
- Verificar imports e tipos ausentes

#### Passo 3: Corrigir Erros de Tipos
Tipos comuns de erros:
- Imports incorretos (usar `~/` em vez de `@/` ou `~~/`)
- Tipos ausentes ou incorretos
- Props não tipadas
- Retornos de funções sem tipo

### Tempo de Execução
O typecheck pode demorar 1-2 minutos devido ao tamanho do projeto. Isto é normal.

## 3. Build

### Comando
```bash
npm run build
```

### Processo de Build

#### Passo 1: Executar Build
```bash
npm run build
```

#### Passo 2: Aguardar Conclusão
**IMPORTANTE**: O build demora **3-5 minutos** devido ao tamanho do projeto.

**NÃO INTERROMPER** o processo. Aguardar até ver:
```
✓ Client built in XXXms
✓ Server built in XXXms
√ Generated public .output/public
```

#### Passo 3: Verificar Output
- Client build: ~2-3 minutos
- Server build: ~1-2 minutos
- Nitro generation: ~30 segundos

#### Passo 4: Ignorar Warnings de Deprecação
Warnings como `[DEP0155] DeprecationWarning` são de pacotes externos e podem ser ignorados.

### Timeout em Comandos Longos
Se o comando timeout (após 3 minutos), **não significa erro**. O build continua em background.

**Aguardar** e pedir ao utilizador para partilhar o output completo quando terminar.

## Fluxo Completo de Verificação

```bash
# 1. Fazer commit do código funcional
git add -A
git commit -m "feat: implementar funcionalidade"

# 2. Executar lint
npm run lint

# 3. Corrigir erros manualmente (se necessário)
# ... editar ficheiros ...

# 4. Verificar lint novamente
npm run lint

# 5. Executar typecheck
npm run typecheck

# 6. Executar build (aguardar 3-5 minutos)
npm run build

# 7. Fazer commit das correções
git add -A
git commit -m "fix: corrigir erros de lint e formatação"

# 8. Push para repositório
git push
```

## Boas Práticas

### ✅ Fazer
- Sempre fazer commit antes de corrigir lint
- Analisar erros antes de corrigir
- Corrigir erros manualmente (não usar `--fix` cegamente)
- Aguardar build completar (3-5 minutos)
- Verificar cada etapa antes de avançar

### ❌ Não Fazer
- Usar `npm run lint -- --fix` sem analisar erros
- Interromper o build antes de completar
- Corrigir todos os warnings (focar em erros)
- Fazer múltiplas alterações sem commit intermediário
- Assumir que timeout = erro

## Troubleshooting

### Lint Falha Após Correções
**Causa**: Correções automáticas quebraram código funcional.

**Solução**:
```bash
git restore .
git checkout HEAD -- .
```
Depois corrigir manualmente.

### Typecheck Demora Muito
**Causa**: Projeto grande com muitos ficheiros.

**Solução**: Aguardar. É normal demorar 1-2 minutos.

### Build Timeout
**Causa**: Build demora mais de 3 minutos (timeout do comando).

**Solução**: Aguardar e pedir output completo ao utilizador. O build continua em background.

### Build Falha com Erro de Memória
**Causa**: Node.js sem memória suficiente.

**Solução**:
```bash
set NODE_OPTIONS=--max-old-space-size=4096
npm run build
```

## Resumo

1. **Commit primeiro** - Sempre criar ponto de restauro
2. **Lint** - Corrigir erros manualmente, ignorar warnings
3. **Typecheck** - Aguardar 1-2 minutos
4. **Build** - Aguardar 3-5 minutos, não interromper
5. **Commit e push** - Após todas as verificações passarem

**Tempo total estimado**: 5-10 minutos para verificação completa.
