# Requirements Document

## Introduction

Este documento especifica os requisitos para corrigir a funcionalidade de paginação no componente `RealTimePortfolioTable.vue`. Atualmente, a paginação não está sendo aplicada corretamente aos dados da tabela, resultando em todas as linhas sendo exibidas simultaneamente, independentemente do tamanho de página selecionado.

## Glossary

- **UTable**: Componente de tabela do Nuxt UI baseado no TanStack Table
- **TanStack Table**: Biblioteca headless para construção de tabelas com funcionalidades avançadas
- **Paginação Client-Side**: Paginação onde todos os dados estão disponíveis no cliente e a divisão em páginas é feita no navegador
- **Agrupamento (Grouping)**: Funcionalidade que permite agrupar linhas da tabela por valores de colunas específicas
- **Expanded Rows**: Linhas que podem ser expandidas/colapsadas para mostrar/ocultar sub-linhas
- **Page Index**: Índice da página atual (0-based)
- **Page Size**: Número de linhas exibidas por página
- **Pagination Row Model**: Modelo de dados do TanStack Table que aplica a lógica de paginação

## Requirements

### Requirement 1

**User Story:** Como usuário visualizando o portfólio, eu quero que a tabela exiba apenas o número de linhas configurado por página, para que eu possa navegar pelos dados de forma organizada e performática.

#### Acceptance Criteria

1. WHEN a tabela é renderizada THEN o sistema SHALL exibir apenas o número de linhas definido no page size (padrão: 5)
2. WHEN o usuário altera o page size THEN o sistema SHALL atualizar a tabela para exibir o novo número de linhas por página
3. WHEN o usuário navega entre páginas THEN o sistema SHALL exibir apenas as linhas correspondentes à página selecionada
4. WHEN a paginação está ativa THEN o sistema SHALL manter o estado de agrupamento e expansão de linhas
5. WHEN o modo de visualização muda THEN o sistema SHALL resetar para a primeira página

### Requirement 2

**User Story:** Como usuário, eu quero que os controles de paginação reflitam corretamente o estado da tabela, para que eu possa entender quantos registros existem e em qual página estou.

#### Acceptance Criteria

1. WHEN a tabela possui dados THEN o sistema SHALL exibir o total correto de itens considerando agrupamento e filtros
2. WHEN o usuário está em uma página específica THEN o sistema SHALL exibir corretamente o range de itens visíveis (ex: "1-5 de 20")
3. WHEN não há mais páginas disponíveis THEN o sistema SHALL desabilitar o botão de próxima página
4. WHEN o usuário está na primeira página THEN o sistema SHALL desabilitar o botão de página anterior
5. WHEN o total de itens muda devido a filtros ou agrupamento THEN o sistema SHALL recalcular automaticamente a paginação

### Requirement 3

**User Story:** Como desenvolvedor, eu quero que a integração entre o composable de paginação e o UTable siga as melhores práticas do Nuxt UI, para que o código seja maintível e consistente com a documentação oficial.

#### Acceptance Criteria

1. WHEN configurando paginação THEN o sistema SHALL usar `pagination-options` com `getPaginationRowModel()` conforme documentação do Nuxt UI
2. WHEN o composable gerencia estado THEN o sistema SHALL usar v-model:pagination para sincronização bidirecional
3. WHEN há agrupamento ativo THEN o sistema SHALL calcular corretamente o total de linhas visíveis usando `getExpandedRowModel()`
4. WHEN o usuário interage com controles THEN o sistema SHALL usar a API do TanStack Table (`setPageSize`, `setPageIndex`) para mudanças de estado
5. WHEN há mudanças no agrupamento THEN o sistema SHALL preservar a configuração de `autoResetPageIndex: false`
