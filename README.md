# 🎄🎭🌽 Agendador de Playlists Sazonais

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-18.x-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.x-38B2AC.svg)](https://tailwindcss.com/)

Sistema web para **agendamento e gerenciamento de playlists sazonais de Natal, Carnaval e São João**. A estação é escolhida na tela de login e define a identidade visual do sistema, a coleção de agendamentos consultada e o contexto de dashboard, gestão semanal, relatórios e configurações.

🌐 **Aplicação publicada:** [rodrigomd2025.github.io/seasonal-tune-planner](https://rodrigomd2025.github.io/seasonal-tune-planner/)

![Dashboard do Agendador de Playlists Sazonais com dados fictícios](docs/screenshots/dashboard.png)

> Prints internos com dados fictícios de demonstração.

## 🖥️ Telas internas

### Dashboard

Métricas de validade próxima, clientes agendados, novos agendamentos e progresso da veiculação, com adesão por playlist.

![Dashboard com dados fictícios](docs/screenshots/dashboard.png)

### Gestão semanal

Validades e veiculações da semana, com status e marcação de tratamento.

![Gestão semanal com dados fictícios](docs/screenshots/gestao-semanal.png)

### Agendamentos

Lista de clientes, períodos, playlists e status automático de veiculação.

![Agendamentos com dados fictícios](docs/screenshots/agendamentos.png)

### Relatórios

Filtros por período, status, playlist e cliente, indicadores de adesão e exportação.

![Relatórios com dados fictícios](docs/screenshots/relatorios.png)

---

## 📸 Página Inicial

A tela de login se adapta à estação selecionada: painel lateral, fundos, campos de e-mail e senha, botões e destaques mudam de paleta, com suporte a tema claro e escuro e preferência de estação salva no navegador.

<table align="center">
  <tr>
    <th align="center">🎄 Natal</th>
    <th align="center">🎭 Carnaval</th>
    <th align="center">🌽 São João</th>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/login-natal-light.webp" alt="Tela de login do Natal no tema claro" width="280">
      <br><sub>Tema claro</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/login-carnaval-light.webp" alt="Tela de login do Carnaval no tema claro" width="280">
      <br><sub>Tema claro</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/login-sao-joao-light.webp" alt="Tela de login de São João no tema claro" width="280">
      <br><sub>Tema claro</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/login-natal-dark.webp" alt="Tela de login do Natal no tema escuro" width="280">
      <br><sub>Tema escuro</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/login-carnaval-dark.webp" alt="Tela de login do Carnaval no tema escuro" width="280">
      <br><sub>Tema escuro</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/login-sao-joao-dark.webp" alt="Tela de login de São João no tema escuro" width="280">
      <br><sub>Tema escuro</sub>
    </td>
  </tr>
</table>

---

## 🎯 Problema de Negócio

O acompanhamento das playlists sazonais veiculadas para os clientes exigia controle manual de múltiplos períodos, datas de início e término, status de veiculação e diferentes temporadas (Natal, Carnaval e São João).

Esse processo apresentava desafios como:

* 📅 dificuldade para acompanhar, cliente a cliente, quais períodos de veiculação estavam ativos, agendados ou já concluídos em cada temporada;
* ⏳ necessidade de atualizar manualmente o status de cada agendamento conforme as datas avançavam;
* 🔎 falta de uma visão consolidada de quantos clientes tinham veiculação ativa em um determinado dia;
* 🚨 risco de perder o prazo de validade de um período sem perceber a tempo;
* 📋 nenhuma visão semanal unificada de validades e veiculações para tratamento;
* 🎭 risco de misturar agendamentos de temporadas diferentes ou perder o contexto ao alternar entre elas;
* 📊 dificuldade para gerar relatórios filtrados e formatados para análise externa;
* 🔐 ausência de controle de acesso ao sistema de agendamentos.

O problema central era transformar o agendamento e o acompanhamento de playlists sazonais em um **processo centralizado, com status automático, dados separados por estação e visibilidade em tempo real**.

---

## 💡 Solução Desenvolvida

Foi desenvolvido um sistema web completo de agendamento multi-estações, com autenticação, dashboard de métricas, gestão semanal, relatórios e gestão de status automatizada:

```text
Seleção da estação no login (Natal, Carnaval ou São João)
        ↓
Login autenticado (Firebase Authentication)
        ↓
Dashboard da estação selecionada
        ↓
Cadastro de clientes (compartilhado) e agendamento dos períodos
        ↓
Firestore (dados em tempo real)
   • clients                 → base única de clientes
   • schedules_natal         → agendamentos de Natal
   • schedules_carnaval      → agendamentos de Carnaval
   • schedules_sao_joao      → agendamentos de São João
        ↓
Atualização automática de status
   (Agendado → Em Veiculação → Concluída)
        ↓
Dashboard com métricas e gráficos
        ↓
Gestão Semanal + Relatórios (Excel/CSV) + Configurações da estação
```

A solução combina **React, TypeScript, Firebase (Firestore + Authentication) e Recharts** para transformar o acompanhamento manual de playlists sazonais em um fluxo automatizado, seguro e visual, com:

- 🎭 **Multi-estações** com dados de agendamento isolados por temporada e clientes compartilhados
- 🎨 **Tema sazonal automático** na tela de login e em todo o sistema, em modo claro e escuro
- 🔐 **Login seguro** com rotas protegidas e sessão persistente
- 📊 **Dashboard em tempo real** com cards e gráficos de métricas-chave
- 🔄 **Status dinâmico automático** (`Agendado` → `Em Veiculação` → `Concluída`)
- 📋 **Gestão semanal unificada** de validades e veiculações
- 📈 **Relatórios exportáveis** em Excel/CSV com filtros, ordenação e relatório de adesão de clientes
- 🏢 **Cadastro e importação em lote** de clientes
- ⚙️ **Backup e reset independentes por estação**, preservando clientes e as demais temporadas

---

## 🎭 Estações Sazonais

| Estação | Emoji | Coleção de agendamentos | Playlist completa | Paleta principal |
| :--- | :---: | :--- | :--- | :--- |
| **Natal** | 🎄 | `schedules_natal` | `100% Natal` | Verde-esmeralda e dourado |
| **Carnaval** | 🎭 | `schedules_carnaval` | `100% Carnaval` | Roxo/magenta e dourado |
| **São João** | 🌽 | `schedules_sao_joao` | `100% São João` | Vermelho/laranja e dourado |

Cada estação possui configuração centralizada em [`src/config/seasons.ts`](src/config/seasons.ts), com textos, nomes de coleção, opções de playlist e classes visuais do tema. A seleção feita no login fica salva no navegador e é usada por todas as telas do sistema.

**Estrutura no Firestore:**

* `clients` — cadastro único de clientes, compartilhado entre Natal, Carnaval e São João;
* `schedules_natal` — agendamentos da estação Natal;
* `schedules_carnaval` — agendamentos da estação Carnaval;
* `schedules_sao_joao` — agendamentos da estação São João.

Os dados legados de Natal foram migrados para `schedules_natal` e a ferramenta temporária de migração foi removida após a conclusão.

---

## 📈 Resultado

A automação transformou um controle manual e disperso em um fluxo centralizado, com status sempre atualizado, visão separada por estação e identidade visual coerente com cada temporada.

### Ganhos observados

* 📊 visão consolidada e em tempo real de validades próximas, clientes agendados e veiculações ativas;
* 🎭 separação segura dos agendamentos de Natal, Carnaval e São João, com base única de clientes;
* 🔄 eliminação da atualização manual de status: o sistema transiciona `Agendado` → `Em Veiculação` → `Concluída` sozinho, considerando o horário exato do período;
* 📋 acompanhamento semanal mais rápido, com validades e veiculações reunidas em uma única página com abas;
* 📈 geração de relatórios de agendamentos, adesão de clientes e completos em Excel/CSV sem trabalho manual de planilha;
* 🔐 acesso ao sistema restrito a usuários autorizados, com sessão persistente entre acessos;
* 🏢 cadastro de clientes mais ágil, com importação em lote e histórico de períodos visível ao agendar um novo;
* 🎨 comunicação visual clara do status de cada agendamento e da estação ativa, com temas sazonais em modo claro e escuro;
* ⚙️ encerramento de ciclo seguro por estação, com backup automático em JSON antes do reset.

> **Nota:** os ganhos acima representam funcionalidades e melhorias observáveis proporcionadas pelo sistema. Não são apresentados percentuais de produtividade sem uma medição formal do processo antes e depois da implementação.

---

## ✨ Funcionalidades Principais

### 🔐 Autenticação e Seleção de Estação
- ✅ **Login Seguro:** Acesso ao sistema protegido por e-mail e senha via Firebase Authentication.
- ✅ **Seleção de Estação:** Escolha entre 🎄 Natal, 🎭 Carnaval e 🌽 São João na tela de login, com preferência persistida no navegador.
- ✅ **Tema Sazonal:** Paleta, painel lateral, botões, campos, fundos, bordas e anéis de foco acompanham a estação selecionada em toda a aplicação, inclusive em diálogos e portais.
- ✅ **Campos de Formulário:** Fundos dos inputs seguem a estação, inclusive quando preenchidos pelo autofill do navegador.
- ✅ **Rotas Protegidas:** Todas as páginas da aplicação, exceto a de login, são acessíveis apenas para usuários autenticados.
- ✅ **Sessão Persistente:** O login é mantido mesmo após fechar e reabrir o navegador.
- ✅ **Gerenciamento no Firebase:** Usuários autorizados são gerenciados diretamente no painel do Firebase Authentication.

### 📊 Dashboard Dinâmico
- ✅ **Métricas em Tempo Real:** Acompanhe o status atual da estação selecionada com cards que mostram:
  - **Validade Próxima (Semana):** agendamentos que vencem na semana atual, com gráfico de distribuição diária, navegação entre semanas e alternância entre validades e veiculações;
  - **Clientes Agendados:** total de clientes que possuem pelo menos um agendamento, com gráfico de distribuição e filtros por playlist;
  - **Novo(s) Agendamento(s) esta Semana:** contagem de novos períodos criados na semana, com gráfico de barras diário;
  - **Progresso da Veiculação:** percentual e contagem de clientes com playlists ativas *hoje*, considerando a adesão às playlists da estação.
- ✅ **Detalhes por Dia:** Clique nos dias dos gráficos para abrir os clientes e períodos correspondentes.
- ✅ **Atualização Automática:** Cards e gráficos recarregam após criar, editar ou excluir agendamentos e após importar, editar ou excluir clientes.
- ✅ **Navegação Rápida:** Acesse as listas de clientes e agendamentos através de abas.

### 📅 Gestão de Agendamentos
- ✅ **Períodos Independentes:** Cada período de veiculação é um agendamento individual, permitindo flexibilidade total.
- ✅ **CRUD Completo:** Crie, edite e exclua agendamentos de forma simples e direta na lista principal.
- ✅ **Status Dinâmico Inteligente:** Sistema de tags que atualiza automaticamente:
  - `Agendado` → `Em Veiculação` (quando o período inicia)
  - `Em Veiculação` → `Concluída` (automaticamente no dia seguinte ao fim do período)
- ✅ **Playlists da Estação:** Opções `Mesclada` e `100% <Estação>` (por exemplo, `100% Carnaval`) com descrições e filtros contextuais.
- ✅ **Busca Avançada:** Filtre agendamentos por nome do cliente em tempo real.
- ✅ **Lógica de Datas Aprimorada:** Cálculos precisos considerando até 23:59h do último dia do período.
- ✅ **Observações:** Registre particularidades de personalização de cada cliente.
- ✅ **Relatórios Personalizados:** Exporte dados filtrados para Excel ou CSV com todas as informações dos agendamentos.

### 📋 Gestão Semanal Completa
- ✅ **Página Unificada:** Tela dedicada (`/validade-semanal`) com dois módulos principais:
  - **Validades da Semana:** Agendamentos que expiram na semana atual
  - **Veiculações da Semana:** Agendamentos ativos ou em período de veiculação
- ✅ **Sistema de Abas Intuitivo:** Navegação rápida entre os dois módulos.
- ✅ **Fluxos de Tratamento Duplos:**
  - Validades: Marque como "tratadas" quando resolvidas
  - Veiculações: Marque como "tratadas" quando verificadas/confirmadas
- ✅ **Acompanhamento Visual:** Status coloridos para diferentes estados de veiculação.
- ✅ **Contadores Dinâmicos:**
  - Validades: Pendentes vs Total Expirando
  - Veiculações: Ativas vs Total em Veiculação
- ✅ **Informações Ricas:** Estilo musical, tipo de transmissão e períodos completos.
- ✅ **Contexto da Estação:** A página exibe e atualiza apenas os agendamentos da estação selecionada.

### 📊 Sistema de Relatórios
- ✅ **Tipos de Relatório:**
  - **Agendamentos:** status, datas, transmissão, playlists e observações;
  - **Adesão de Clientes:** resumo e adesão por cliente, identificando automaticamente adotantes e não adotantes;
  - **Completo:** arquivo Excel com as abas Resumo, Adesão por Cliente e Agendamentos.
- ✅ **Exportação Flexível:** Gere relatórios em formato Excel (`.xlsx`) ou CSV para análise externa.
- ✅ **Filtros Inteligentes:**
  - Todos os status ou filtro específico por: Em Veiculação, Agendado, Concluída, Cancelado
  - Filtro de adesão: todos os clientes, somente adotantes ou somente não adotantes
  - Contagem em tempo real dos registros que serão exportados
- ✅ **Opções de Ordenação:**
  - Por nome do cliente (alfabética)
  - Por data de início (mais recente primeiro)
  - Por status (agrupamento lógico)
- ✅ **Dados da Estação:** Nomes de arquivo, indicadores e regra de adesão usam a estação selecionada.

### 🏢 Gestão de Clientes
- ✅ **Cadastro Simplificado:** Adicione e gerencie clientes facilmente.
- ✅ **Importação em Lote:** Importe uma lista de clientes diretamente de um arquivo.
- ✅ **Base Compartilhada:** Os mesmos clientes ficam disponíveis para Natal, Carnaval e São João.
- ✅ **Histórico de Períodos:** Ao criar um agendamento, o sistema exibe o histórico de períodos do cliente selecionado.

### ⚙️ Configurações e Reset por Estação
- ✅ **Tela de Configurações:** Acesse pelo ícone de engrenagem no dashboard (rota `/configuracoes`).
- ✅ **Contadores da Estação:** Exibe a quantidade de agendamentos da estação ativa e o total de clientes cadastrados.
- ✅ **Backup Manual:** Baixe um arquivo JSON com todos os agendamentos da estação selecionada.
- ✅ **Backup Automático:** Antes de qualquer exclusão, o sistema baixa um arquivo JSON com os agendamentos da estação.
- ✅ **Exclusão em Lote:** Remove todos os agendamentos da estação em lotes, sem afetar os clientes nem as demais estações.
- ✅ **Dupla Confirmação:** A ação só é liberada ao digitar `ZERAR` no diálogo de confirmação.
- ✅ **Uso Sazonal:** Ideal para encerrar o ciclo de uma temporada e iniciar o próximo mantendo a base de clientes e as outras estações intactas.

### 💡 Experiência de Uso (UX) Aprimorada
- ✅ **Interface Responsiva:** Acesse e gerencie o sistema de qualquer dispositivo.
- ✅ **Visual Sazonal Refinado:** Interface com cores temáticas por estação e componentes padronizados.
- ✅ **Modo Noturno:** Alternância entre tema claro e escuro em todas as telas (login e sistema), com preferência salva no navegador e respeito ao tema do sistema operacional.
- ✅ **Sem Flash de Tema:** Script inicial aplica o tema antes da renderização da página.
- ✅ **Feedback Visual:** Tags coloridas para diferentes estados (Verde: ativo, Amarelo: agendado, Cinza escuro: concluída).
- ✅ **Layout Otimizado:** Header reorganizado para melhor distribuição dos botões de ação.
- ✅ **Configuração Otimizada:** Environment variables organizadas para desenvolvimento e produção.
- ✅ **Gestão de Dados:** Sistema robusto de tratamento de timestamps do Firestore.

---

## 🆕 Melhorias Recentes

### v4.0.0 - Multi-estações e Temas Sazonais
- ✅ **Natal, Carnaval e São João:** Suporte completo às três estações no mesmo sistema.
- ✅ **Coleções Separadas por Estação:** `schedules_natal`, `schedules_carnaval` e `schedules_sao_joao`, com base única de clientes em `clients`.
- ✅ **Seletor de Estação no Login:** Preferência salva no navegador; dashboard, gestão semanal, relatórios e configurações usam a estação selecionada.
- ✅ **Identidade Visual Sazonal:** Paletas próprias no painel de login, botões, campos, fundos, bordas e anéis de foco, aplicadas também em diálogos e portais, com versões para tema claro e escuro.
- ✅ **Autofill com a Cor da Estação:** Os campos de e-mail e senha mantêm o fundo sazonal mesmo quando preenchidos automaticamente pelo navegador.
- ✅ **Configurações por Estação:** Backup JSON e reset de agendamentos afetam apenas a estação atual, preservando clientes e demais temporadas.
- ✅ **Relatórios e Gestão Semanal por Estação:** Exportação de agendamentos, adesão de clientes e relatório completo (Excel/CSV) com dados da temporada ativa.
- ✅ **Dashboard Sempre Atualizado:** Cards e gráficos recarregam após criar/editar/excluir agendamentos ou importar/editar/excluir clientes.
- ✅ **Migração Concluída:** Dados legados de Natal migrados para `schedules_natal`; ferramenta temporária de migração removida.
- ✅ **Testes Automatizados:** Cobertura para configuração das estações, tema da tela de login e atualização dos cards do dashboard.

### v3.2.0 - Modo Noturno
- ✅ **Alternância de Tema:** Botão de lua/sol no login, dashboard, validade semanal e configurações.
- ✅ **Preferência Persistente:** Tema salvo no navegador, com opção de seguir o tema do sistema operacional.
- ✅ **Paleta Escura Temática:** Cores adaptadas ao modo escuro, incluindo gráficos, tooltips, tabelas e formulários.
- ✅ **Sem Flash de Tema:** Script inicial aplica o tema antes da renderização da página.

### v3.1.0 - Reset Anual de Agendamentos
- ✅ **Tela de Configurações:** Contadores de agendamentos/clientes e backup manual em JSON.
- ✅ **Reset Anual Seguro:** Exclusão de todos os agendamentos em lotes, com backup automático e confirmação por digitação, mantendo a base de clientes intacta.
- ✅ **Estilos Dinâmicos na Edição:** O diálogo de edição de cliente carrega todos os estilos existentes na base.

### v3.0.0 - Sistema de Autenticação
- ✅ **Implementação de Login:** Adicionada página de login com autenticação via e-mail e senha.
- ✅ **Segurança de Rotas:** Todas as rotas da aplicação agora são protegidas, exigindo login para acesso.
- ✅ **Integração com Firebase Auth:** Utilização do serviço de Autenticação do Firebase para gerenciamento seguro de usuários.
- ✅ **Fluxo de Logout:** Adicionado botão e funcionalidade de logout no dashboard.

### v2.3.1 - Tratamento de Veiculações
- ✅ **Ações Unificadas:** Coluna "Ação" em ambas as abas (Validades e Veiculações)
- ✅ **Controle Individual:** Sistema separado de "Marcar como Tratado" para veiculações
- ✅ **Estados Independentes:** Campos `validadeTratada` e `veiculacaoTratada` funcionam separadamente
- ✅ **Feedback Visual Consistente:** Mesmo comportamento de risco e desmarcação em ambas as abas
- ✅ **Contadores Atualizados:** Ambas as abas mostram "Pendentes / Total" baseado no tratamento

### v2.3.0 - Gestão Semanal Aprimorada
- ✅ **Página Unificada:** Combinação de "Validades da Semana" e "Veiculações da Semana" em uma interface única
- ✅ **Sistema de Abas:** Navegação intuitiva entre validades e veiculações
- ✅ **Acompanhamento de Veiculações:** Nova funcionalidade para monitorar agendamentos ativos durante a semana
- ✅ **Status Dinâmico Visual:** Badges coloridas para diferentes estados de veiculação
- ✅ **Informações Detalhadas:** Exibição de estilo musical, transmissão e períodos completos
- ✅ **Contadores Inteligentes:** Contagem separada para validades pendentes e veiculações ativas

### v2.2.0 - Sistema de Relatórios Completo
- ✅ **Exportação Excel/CSV:** Gere relatórios completos em formato Excel (.xlsx) ou CSV
- ✅ **Filtros Avançados:** Filtre por status (Em Veiculação, Agendado, Concluída, etc.)
- ✅ **Opções de Ordenação:** Ordene por nome do cliente, data de início ou status
- ✅ **Dados Completos:** Inclui todas as informações (cliente, período, datas, status, transmissão, playlists)
- ✅ **Interface Intuitiva:** Modal dedicado com configurações flexíveis de exportação
- ✅ **Correção de Timestamps:** Fix para exibição correta de datas do Firestore

### v2.1.0 - Sistema de Tags Dinâmicas Aprimorado
- ✅ **Transição Automática de Status:** O sistema agora gerencia automaticamente a transição completa:
  - `Agendado` (amarelo) → `Em Veiculação` (verde) → `Concluída` (cinza escuro)
- ✅ **Lógica de Tempo Precisa:** Considera até 23:59h do último dia para marcar como ativo
- ✅ **Finalização Automática:** No dia seguinte ao término, agendamentos passam automaticamente para "Concluída"

### v2.0.0 - Funcionalidades de Busca e UX
- ✅ **Filtro de Busca em Tempo Real:** Campo de busca para filtrar agendamentos por nome do cliente
- ✅ **Interface Refinada:** Componentes redesenhados com melhor hierarquia visual
- ✅ **Configuração Otimizada:** Organização melhorada dos arquivos de ambiente (.env)

### v1.9.0 - Dashboard com Métricas Avançadas
- ✅ **Gráficos Interativos:** Visualizações com Recharts para todas as métricas
- ✅ **Cálculos Inteligentes:** Algoritmos aprimorados para contagem de clientes ativos
- ✅ **Página de Validades:** Tela dedicada para gestão de agendamentos que expiram

---

## 🛠️ Tecnologias

### Frontend
- **[React 18](https://reactjs.org/)** - Biblioteca UI moderna
- **[TypeScript](https://www.typescriptlang.org/)** - Tipagem estática
- **[Vite](https://vitejs.dev/)** - Build tool otimizada
- **[React Router](https://reactrouter.com/)** - Roteamento para SPAs
- **[Tailwind CSS](https://tailwindcss.com/)** - Framework CSS utility-first
- **[shadcn/ui](https://ui.shadcn.com/)** - Componentes UI elegantes
- **[next-themes](https://github.com/pacocoursey/next-themes)** - Gerenciamento de tema claro/escuro
- **[Recharts](https://recharts.org/)** - Gráficos para React
- **[XLSX](https://www.npmjs.com/package/xlsx)** - Biblioteca para geração de arquivos Excel/CSV
- **[Jest](https://jestjs.io/) + [Testing Library](https://testing-library.com/)** - Testes automatizados

### Backend & Dados
- **[Firebase](https://firebase.google.com/)** - Plataforma BaaS (Backend as a Service)
  - **Firestore** - Banco de dados NoSQL em tempo real
  - **Firebase Authentication** - Sistema de autenticação de usuários
- **[GitHub Pages](https://pages.github.com/)** - Hospedagem estática para o frontend

---

## 🚀 Início Rápido

### Pré-requisitos
- Node.js 20+
- npm ou yarn

### Instalação
1.  **Clone o repositório**
    ```bash
    git clone https://github.com/RodrigoMD2025/seasonal-tune-planner.git
    cd seasonal-tune-planner
    ```
2.  **Instale as dependências**
    ```bash
    npm install
    ```
3.  **Configure o ambiente**
    - Renomeie `.env.example` para `.env`
    - Preencha o arquivo `.env` com suas credenciais do Firebase. Você pode encontrá-las nas **Configurações do Projeto** no seu painel do Firebase.
4.  **Execute o projeto**
    ```bash
    npm run dev
    ```

> 🔐 **Importante:** antes de publicar alterações, leia o guia de segurança do Firestore em
> [`docs/seguranca-firestore.md`](docs/seguranca-firestore.md).

### Scripts úteis
```bash
npm run dev                   # Servidor de desenvolvimento
npm test -- --runInBand       # Testes automatizados
npx tsc --noEmit --pretty false  # Verificação de tipos
npm run lint                  # ESLint
npm run build                 # Build de produção (dist/)
```

### Deploy (GitHub Pages)
O deploy é feito automaticamente via GitHub Actions toda vez que um novo commit é enviado para a branch `main`.

---

## 🤝 Contribuição

Contribuições são bem-vindas! Siga o padrão de conventional commits.

```
feat: Nova funcionalidade
fix: Correção de bug
docs: Mudanças na documentação
style: Formatação, ponto e vírgula, etc.
refactor: Refatoração de código
perf: Melhoria de performance
test: Adição ou correção de testes
```

---

## 📝 Licença

Este projeto está sob a licença **MIT**.

---

<div align="center">

**Desenvolvido com ❤️ para as temporadas de Natal, Carnaval e São João 🎄🎭🌽**

[⬆️ Voltar ao topo](#-agendador-de-playlists-sazonais)

</div>
