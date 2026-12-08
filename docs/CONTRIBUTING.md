# Como contribuir

Guia rápido para rodar o Repensar na sua máquina, seguir o padrão do código e abrir um pull request.

## Ambiente

**Pré-requisitos:** Node.js 22+ e um emulador Android/iOS ou um aparelho com o Expo Go.

```bash
git clone https://github.com/Kinnitchi/repensar-app.git
cd repensar-app
npm install
npm start
```

O app roda no **Expo Go**: os módulos nativos que ele usa (`expo-sqlite`, `expo-crypto`, `expo-font`) já vêm no Expo Go, então não precisa de development build.

### Banco em desenvolvimento

- O banco é um SQLite local (`repensar.db`), aberto em `src/db/database.ts`.
- Em desenvolvimento (`__DEV__`), quando o banco acabou de ser criado, ele recebe registros de exemplo (`src/db/seeds/exampleRecords.ts`).
- A cada abertura, o terminal do Metro mostra uma linha `[banco] versão ...` com a versão do banco e quantas linhas cada tabela tem.
- Para começar do zero, apague os dados do app no aparelho ou emulador.

### Migrations

As migrations ficam em `src/db/migrations.ts`, numa lista em que cada item é uma versão. O banco guarda a versão atual em `PRAGMA user_version`.

- **Nunca edite uma migration que já rodou.** Para mudar uma tabela, acrescente uma migration nova no fim da lista.
- Cada migration roda dentro de uma transação, então uma falha no meio não deixa o banco pela metade.

## Scripts

<!-- AUTO-GENERATED: gerado a partir dos "scripts" do package.json. Atualize lá e rode /update-docs. -->

| Comando                | O que faz                                        |
| ---------------------- | ------------------------------------------------ |
| `npm start`            | Inicia o servidor de desenvolvimento (Expo)      |
| `npm run android`      | Inicia e abre no Android (emulador ou aparelho)  |
| `npm run ios`          | Inicia e abre no simulador iOS (só no macOS)     |
| `npm run web`          | Inicia a versão web no navegador                 |
| `npm run lint`         | Procura erros com o ESLint (`expo lint`)         |
| `npm run format`       | Formata o código com o Prettier                  |
| `npm run format:check` | Confere a formatação sem alterar nenhum arquivo  |
| `npm run typecheck`    | Checagem de tipos do TypeScript (`tsc --noEmit`) |

<!-- /AUTO-GENERATED -->

## Testes

Ainda não há um runner de testes configurado: o `package.json` não tem script `test` e o Jest não está instalado. Os arquivos em `__tests__/` (`db/`, `insights/`, `records/`) existem, mas estão vazios.

Até isso mudar, confira cada alteração assim:

1. `npm run lint`, `npm run format:check` e `npm run typecheck` sem erros.
2. Teste manual do fluxo alterado no emulador ou no aparelho, olhando o terminal do Metro para ver se apareceu algum erro.

## Padrão de código

| Ferramenta     | Papel                                                                                                |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| Prettier       | Aparência do código: largura de 160 colunas, `trailingComma: es5`, sem espaço dentro de `{}`         |
| ESLint         | Erros e más práticas (`eslint-config-expo`). As regras que brigariam com o Prettier ficam desligadas |
| EditorConfig   | UTF-8, 2 espaços, LF e linha final em branco                                                         |
| .gitattributes | Força LF no repositório e no disco, inclusive no Windows                                             |

No VS Code, instale as extensões recomendadas (ESLint e Prettier). O `.vscode/settings.json` já formata ao salvar e aplica as correções do ESLint.

Não há hook de pre-commit, então rode as checagens antes de abrir o PR.

### Convenções do projeto

- **Telas não escrevem SQL.** O acesso ao banco fica em `src/db/` e em `src/features/records/repository.ts`. Para ler, as telas usam os hooks de `src/features/records/hooks.ts`. Para gravar, chamam `saveRecord` do repositório.
- **Validação com Zod** antes de gravar: `saveRecord` valida o rascunho com o schema de `recordDraft.ts`.
- **Cores, espaçamentos, tipografia e animações** vêm de `src/theme/`, em vez de valores soltos nas telas.
- **Comentários e textos da interface em português.**

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/), como no histórico do projeto, com a mensagem em inglês e no imperativo:

```
feat: save records from the wizard with drafts and continue later
style: add press feedback with PressableScale to buttons and record cards
fix: ...
chore: ...
```

## Checklist do pull request

- [ ] `npm run lint` passa
- [ ] `npm run format:check` passa
- [ ] `npm run typecheck` passa
- [ ] Testei o fluxo alterado no emulador ou no aparelho
- [ ] Mudança no banco entrou como migration nova, sem editar as antigas
- [ ] Textos novos estão em português
- [ ] O README continua correto depois da mudança
