# Localização das specs: protheus-release-helper

Mapa de specs deste projeto. Ler antes de qualquer trabalho.

## Identidade

- **Projeto:** protheus-release-helper (extensão do VS Code, em TypeScript)
- **Raiz absoluta:** `C:\ProjetosDV\ProtheusDeploy`
- **Tipo declarado:** aplicativo de desktop (extensão do VS Code), tratado como biblioteca/serviço para fins de fila. Evidência: `package.json` (campo `engines.vscode`) e `src/extension.ts`.
- **Repositório:** https://github.com/svcguilherme/protheus-release-helper (branch `main`)

## Filas de specs (fila oficial, uma por estado)

| Estado | Caminho relativo | Caminho absoluto | Existe |
|---|---|---|---|
| A fazer | `todo/` | `C:\ProjetosDV\ProtheusDeploy\todo` | sim (vazia, com `.gitkeep`) |
| Em andamento | `doing/` | `C:\ProjetosDV\ProtheusDeploy\doing` | sim |
| Concluídas | `done/` | `C:\ProjetosDV\ProtheusDeploy\done` | sim (vazia, com `.gitkeep`) |

Padrão de cada spec: `<estado>/<estado>_<codigo>/spec.csv`, por exemplo `doing/doing_CHAT-20261210-DOCS-FILA-SPECS/spec.csv`. Uma spec por CSV, com uma linha de dados.

Índice das specs em andamento: [doing/README.md](../../doing/README.md).

## Documentação

- Pasta `docs/` (local, não é link externo).
- Guia de uso: `docs/GUIA-DE-USO.md`
- Explicação para iniciantes: `docs/COMO-FUNCIONA.md` e `docs/COMO-FUNCIONA.pdf`
- Páginas do wiki do GitHub: `docs/wiki/` (sincronizadas por `tools/sincronizar-wiki.ps1`)

## Estrutura de pastas

- `src/`: fontes da extensão
- `tests/unit/`: testes unitários (`npm test`)
- `docs/`: documentação
- `tools/`: scripts de apoio
- `.vscode/`: configuração de depuração e exemplo de configuração do usuário

## Pendências deste mapa

- Ainda não há linhas de spec sincronizadas no banco `AnaliseRequisitos.dbo.TabelaRequisitosVS2`. A sincronização depende da rotina oficial do painel.
- Este mapa foi escrito à mão porque o distribuidor oficial (`C:\ProjetosDV\Interno\Requisitos\painel_agentes\distribuir_regras.py`) aplica as regras em todos os projetos da máquina. Quando for possível rodá-lo só para este projeto, o mapa deve ser regenerado por ele.
