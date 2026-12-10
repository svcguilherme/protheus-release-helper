# Protheus Release Helper

Extensão para o **VS Code** que gera e aplica pacotes `.ptm` do **ERP TOTVS Protheus** a partir das alterações do Git, sem escrever arquivos `.ini` à mão.

- **Escolha os fontes na lista**: os `.prw`, `.prx`, `.tlpp`, `.aph`, `.ahu` e `.apl` alterados já vêm marcados.
- **Senhas no cofre do VS Code**: nunca no arquivo do projeto.
- **Assistente de configuração**: você responde perguntas simples e o arquivo é criado.
- **Diagnóstico**: mostra o que está certo e o que falta.

📘 **Guia completo passo a passo:** [docs/GUIA-DE-USO.md](docs/GUIA-DE-USO.md) (também disponível no [wiki do repositório](../../wiki)).

🧸 **Como funciona, em linguagem simples** (stacks e funcionamento, para qualquer idade): [docs/COMO-FUNCIONA.md](docs/COMO-FUNCIONA.md), com versão em PDF em [docs/COMO-FUNCIONA.pdf](docs/COMO-FUNCIONA.pdf).

---

## Requisitos

- VS Code 1.85 ou mais recente
- Extensão **TOTVS Developer Studio for VSCode** instalada
- Git no PATH e um projeto de fontes que seja repositório Git
- Acesso ao AppServer de build e ao de destino

## Início rápido

1. Abra a pasta do projeto no VS Code.
2. Clique em **$(package) Protheus** na barra inferior, depois em **Criar ou refazer a configuração**.
3. Clique em **$(package) Protheus**, depois em **Configurar senha de um ambiente**.
4. Rode **Diagnóstico** para conferir. Quando tudo estiver `[OK]`, escolha **Gerar pacote PTM**.

Todas as funções também estão no `Ctrl+Shift+P`, digitando **Protheus:**.

## Desenvolvimento

```bash
npm install      # instala as dependências
npm run compile  # compila o TypeScript para out/
npm test         # compila e roda os testes unitários (node:test)
```

Para testar a extensão no VS Code, abra o projeto e pressione **F5**. Uma nova janela (*Extension Development Host*) abre com a extensão carregada.

### Estrutura

```text
src/
  extension.ts      comandos, menu, assistente e diagnóstico (usa a API do VS Code)
  configManager.ts  leitura, validação e gravação de .vscode/protheus-deploy.json
  gitService.ts     lista os fontes alterados (git diff) e confere a branch base
  fileFilter.ts     filtra as extensões de fonte Protheus
  iniBuilder.ts     monta os scripts .ini do advpls (funções puras, testadas)
  tdsCliRunner.ts   localiza o advpls, grava o .ini em Windows-1252 e executa
  userError.ts      erro com ação sugerida para o usuário
tests/unit/         testes unitários, sem VS Code
docs/               guia de uso (.md), usado também pelo comando de ajuda
docs/wiki/          páginas do wiki do GitHub (sincronizadas por tools/sincronizar-wiki.ps1)
tools/              scripts de apoio do repositório
```

### Atualizar o wiki

O conteúdo do wiki fica em `docs/wiki/` e é enviado ao GitHub com:

```powershell
powershell -ExecutionPolicy Bypass -File tools\sincronizar-wiki.ps1
```

Na primeira vez, crie a página inicial pela aba **Wiki** do GitHub (o GitHub só cria o repositório do wiki depois disso). O script avisa se esse passo ainda faltar.

### Empacotar o `.vsix`

```bash
npm run package
```

Gera `protheus-release-helper-<versão>.vsix`. Para instalar: **Extensões > ... > Install from VSIX...**.

## Contribuir (fork)

1. Faça um **Fork** deste repositório.
2. Clone o seu fork, rode `npm install` e crie uma branch: `git checkout -b feat/minha-melhoria`.
3. Rode `npm test` e teste com **F5** antes de enviar.
4. Abra um **Pull Request** descrevendo a mudança e como testou.

Padrão de mensagens de commit e de versões: veja o [CHANGELOG.md](CHANGELOG.md).

## Licença

[MIT](LICENSE)
