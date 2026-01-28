---
title: Migrar useClients para Store Pinia
status: completed
---

# Migrar useClients Composable para Store Pinia

## Visão Geral

Migração do composable `useClients` para uma store Pinia centralizada, seguindo os padrões estabelecidos pelas stores existentes (`userProfile.ts` e `brokers.ts`).

## Motivação

Atualmente, a lista de clientes do gestor é gerenciada através do composable `app/composables/settings/useClients.ts`. Como essa lista é usada constantemente em todo o app quando o usuário é gestor, faz sentido transformá-la em uma store Pinia para:

1. **Estado centralizado**: Evitar múltiplas chamadas à API
2. **Reatividade global**: Mudanças refletidas automaticamente em todos os componentes
3. **Cache**: Dados carregados uma vez e reutilizados
4. **Consistência**: Seguir o padrão já usado nas outras stores

## Documentos

- **[Requirements](./requirements.md)**: Requisitos funcionais e não-funcionais detalhados
- **[Design](./design.md)**: Arquitetura, componentes e estratégias de implementação
- **[Tasks](./tasks.md)**: Plano de implementação com tarefas específicas

## Status Atual

- ✅ Requirements: Completo
- ✅ Design: Completo
- ✅ Tasks: Completo
- ✅ Implementation: Completo

## Componentes Afetados

- `app/pages/settings.vue`
- `app/components/settings/ClientForm.vue`
- `app/components/settings/ClientSelect.vue`
- `app/components/settings/ClientsList.vue`

## Arquivos a Criar

- `stores/clients.ts` - Nova store Pinia

## Arquivos a Modificar

- 4 componentes listados acima (migração de `useClients()` para `useClientsStore()`)
- `app/composables/common/useAuth.ts` (integração com logout)

## Arquivos a Remover

- `app/composables/settings/useClients.ts` (após validação completa)
