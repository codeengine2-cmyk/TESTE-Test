# Visão Geral do Produto

Esta é uma aplicação de gestão de carteiras de investimento construída com Nuxt 4 e Nuxt UI, desenhada para gestão de títulos de dívida pública e outros ativos financeiros.

## Funcionalidades Principais

- **Gestão de Carteira** - Visualização e análise de posições em títulos
- **Transações** - Registo e gestão de compras/vendas de títulos
- **Configurações** - Gestão de clientes e contas de custódia
- **Cálculos Financeiros** - Cálculos de cupões, juros acumulados e valorização
- **Autenticação** - Sistema de login seguro via Supabase
- **Exportação** - Exportação de dados para Excel

## Casos de Uso

- Gestão de carteiras de títulos de dívida pública
- Acompanhamento de transações e posições
- Cálculo de rendimentos e juros acumulados
- Gestão multi-cliente com contas de custódia separadas
- Análise de balanço patrimonial (ativos/passivos)

## Páginas da Aplicação

| Rota | Descrição |
|------|-----------|
| `/login` | Página de autenticação |
| `/` | Dashboard principal |
| `/portfolio` | Gestão de carteira e posições |
| `/transactions` | Listagem e gestão de transações |
| `/settings` | Configurações (clientes, contas de custódia) |
| `/confirm` | Callback de confirmação de autenticação |

## Entidades de Domínio

- **Client** - Clientes da plataforma
- **CustodyAccount** - Contas de custódia associadas a clientes
- **Transaction** - Transações de compra/venda de títulos
- **Asset** - Títulos e ativos financeiros
- **Broker** - Corretoras
- **Portfolio** - Posições em carteira
- **UserProfile** - Perfil do utilizador autenticado
