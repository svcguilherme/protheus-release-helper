# Guia de uso: Protheus Release Helper

Este guia mostra, passo a passo, como gerar e aplicar pacotes `.ptm` do Protheus pelo VS Code, sem escrever arquivos `.ini` à mão.

> **Para quem é:** desenvolvedores e analistas que já compilam fontes Protheus pelo TOTVS Developer Studio e usam Git no projeto.

---

## Índice

1. [Antes de começar](#1-antes-de-começar)
2. [Abrir o menu do Protheus](#2-abrir-o-menu-do-protheus)
3. [Criar a configuração do projeto](#3-criar-a-configuração-do-projeto)
4. [Guardar a senha de cada ambiente](#4-guardar-a-senha-de-cada-ambiente)
5. [Conferir tudo com o Diagnóstico](#5-conferir-tudo-com-o-diagnóstico)
6. [Gerar um pacote PTM](#6-gerar-um-pacote-ptm)
7. [Aplicar um pacote PTM](#7-aplicar-um-pacote-ptm)
8. [Mensagens de erro e o que fazer](#8-mensagens-de-erro-e-o-que-fazer)
9. [Segurança](#9-segurança)
10. [Limitações conhecidas](#10-limitações-conhecidas)

---

## 1. Antes de começar

Você precisa de:

| Requisito | Como verificar |
|---|---|
| VS Code 1.85 ou mais recente | Menu **Ajuda > Sobre** |
| Extensão **TOTVS Developer Studio for VSCode** instalada | Aba Extensões (`Ctrl+Shift+X`) |
| Git instalado e no PATH | Terminal: `git --version` |
| O projeto de fontes é um repositório Git | A pasta aberta contém a pasta `.git` |
| Acesso ao AppServer de build e de destino | Usuário e senha do Protheus, e o endereço do servidor |

Se algum item faltar, o **Diagnóstico** (passo 5) mostra qual é.

---

## 2. Abrir o menu do Protheus

Na barra inferior do VS Code, à esquerda, procure o item **$(package) Protheus**. Clique nele para abrir o menu:

- Gerar pacote PTM
- Aplicar pacote PTM
- Criar ou refazer a configuração
- Configurar senha de um ambiente
- Diagnóstico
- Guia de uso

Você também pode abrir qualquer função com `Ctrl+Shift+P` e digitar **Protheus:**.

---

## 3. Criar a configuração do projeto

A configuração fica no arquivo `.vscode/protheus-deploy.json`, dentro do projeto. Ela **não guarda senhas**, então pode ir para o Git.

1. No menu, escolha **Criar ou refazer a configuração**.
2. Responda às perguntas. Cada uma tem um valor sugerido e uma dica:

| Pergunta | Exemplo | Para que serve |
|---|---|---|
| Branch base | `main` | Branch com a qual as alterações são comparadas |
| Pasta dos includes | `C:\totvs\protheus\include` | Arquivos `.ch` e `.th` do ambiente de build |
| Pasta dos pacotes | `C:\totvs\patches` | Onde os `.ptm` serão salvos (é criada se não existir) |
| Nome do ambiente | `Homologação` | Nome que aparece na lista de escolha |
| Endereço do AppServer | `192.168.0.100` | Servidor Protheus |
| Porta | `1234` | Porta do AppServer |
| Ambiente do Protheus | `HOMOLOG` | Nome do ambiente configurado no AppServer |
| Usuário | `admin` | Usuário que compila e aplica |

3. Quando perguntado, escolha **Sim, adicionar outro ambiente** para incluir, por exemplo, a produção. Escolha **Não, terminar** quando acabar.
4. A configuração é salva e aberta para você conferir.

Se a configuração já existir, o assistente pergunta antes de substituí-la.

**Exemplo do arquivo gerado:**

```json
{
  "baseBranch": "main",
  "includesPath": "C:\\totvs\\protheus\\include",
  "patchesOutputPath": "C:\\totvs\\patches",
  "environments": [
    {
      "name": "Homologação",
      "server": "192.168.0.100",
      "port": 1234,
      "environment": "HOMOLOG",
      "user": "admin"
    }
  ]
}
```

---

## 4. Guardar a senha de cada ambiente

1. No menu, escolha **Configurar senha de um ambiente**.
2. Escolha o ambiente na lista.
3. Digite a senha. Ela aparece como `•••` e não é mostrada.

A senha fica no **cofre do VS Code** (SecretStorage), não no arquivo do projeto. Para trocar a senha, repita o procedimento.

---

## 5. Conferir tudo com o Diagnóstico

Antes da primeira geração, rode **Diagnóstico**. Ele mostra uma lista:

```
[OK]    Pasta do projeto: C:\projetos\meu-protheus
[OK]    Configuração .vscode/protheus-deploy.json válida (2 ambiente(s)).
[OK]    Ferramenta advpls encontrada (extensão TOTVS).
[OK]    Branch base "main" encontrada no Git.
[FALTA] Senha ainda não guardada para "Produção" (use "Configurar senha").
```

Cada item marcado como **FALTA** diz o que fazer. O Diagnóstico nunca mostra senhas.

---

## 6. Gerar um pacote PTM

1. Faça suas alterações nos fontes (`.prw`, `.prx`, `.tlpp`, `.aph`, `.ahu`, `.apl`).
2. No menu, escolha **Gerar pacote PTM**.
3. **Escolha o ambiente de build**. É nele que os fontes são compilados.
4. A extensão lista os fontes alterados em relação à branch base. **Todos já vêm marcados**; desmarque o que não deve entrar no pacote e confirme.
5. **Digite o nome do pacote**, por exemplo `chamado_1234_ajuste_fiscal`. Não use barras nem dois-pontos.
6. Acompanhe o andamento na notificação. A saída completa do compilador fica no painel **Output**, em **Protheus Release Helper**.
7. Ao terminar, a mensagem oferece **Abrir pasta**, que mostra o `.ptm` gerado.

> **Dica:** se a lista vier vazia, a extensão avisa que nenhum fonte foi alterado. Confira se o arquivo foi salvo e se você está na pasta certa.

---

## 7. Aplicar um pacote PTM

1. No menu, escolha **Aplicar pacote PTM**.
2. Escolha o arquivo `.ptm`.
3. **Escolha o ambiente de destino** com cuidado.
4. Confirme na janela. A confirmação é obrigatória porque a ação altera o ambiente.
5. A extensão valida o pacote e depois o aplica. Acompanhe o resultado no painel **Output**.

> **Atenção:** antes de aplicar em produção, aplique e teste primeiro em homologação.

### 7.1. Checklist antes de aplicar

- [ ] O `.ptm` veio do gerador desta extensão ou de quem o gerou, e você conhece o nome do pacote.
- [ ] O ambiente escolhido é o certo (confira o nome antes de confirmar).
- [ ] O pacote já foi aplicado e testado em homologação, quando o destino for produção.
- [ ] Você anotou o SHA-256 do arquivo (veja o comando abaixo) para comparar depois.

Para calcular o SHA-256 no Windows, abra o PowerShell na pasta do pacote e rode:

```powershell
Get-FileHash .\chamado_1234_ajuste_fiscal.ptm -Algorithm SHA256
```

### 7.2. Controle das atualizações de patch

Cada ambiente deve ter um registro dos patches aplicados. Sem esse registro, ninguém sabe qual pacote está no ar nem se um patch já foi aplicado.

Guarde, por ambiente, uma linha por aplicação com:

| Campo | Exemplo |
|---|---|
| Nome do patch | `chamado_1234_ajuste_fiscal` |
| Data e hora (Brasília) | `10/12/2026 21:40` |
| SHA-256 do `.ptm` | `3f9a...` (64 caracteres) |
| Ambiente | `homologacao` |
| Resultado | `ok` ou `falha`, com a causa |
| Responsável | nome de quem aplicou |

Regras para manter o controle:

- **Antes de reaplicar** um patch que já está na lista, confirme o motivo. Reaplicar sem necessidade pode sobrescrever ajustes feitos depois.
- **Compare o SHA-256** do arquivo com o da lista. Se for diferente, é outro pacote, mesmo com o mesmo nome.
- **Nunca apague linhas.** Se um patch foi retirado, registre a retirada como nova linha.

> **Situação atual:** a extensão ainda não grava esse registro sozinha. Até a versão com registro automático, mantenha a lista manualmente, por exemplo numa planilha na pasta do projeto ou no controle de chamados da equipe.

---

## 8. Mensagens de erro e o que fazer

| Mensagem | O que significa | O que fazer |
|---|---|---|
| Este projeto ainda não tem a configuração do Protheus | Falta o `.vscode/protheus-deploy.json` | Clique em **Criar configuração** |
| A senha do ambiente ainda não foi guardada | Não há senha no cofre | Clique em **Configurar senha** |
| A pasta aberta não é um repositório Git | Abriu a pasta errada | Abra a pasta que contém o `.git` |
| A branch base "main" não existe | O nome em `baseBranch` está diferente | Ajuste o campo ou use **Criar ou refazer a configuração** |
| Extensão oficial TOTVS não encontrada | Falta o TOTVS Developer Studio | Instale a extensão e reinicie o VS Code |
| TDS-CLI terminou com código N | A compilação ou aplicação falhou | Veja o painel **Output** para a causa |
| Caminho com vírgula não é suportado | Um fonte tem vírgula no caminho | Renomeie a pasta ou o arquivo |

Em qualquer erro, o botão **Ver detalhes** abre o painel **Output** com o que o compilador disse.

---

## 9. Segurança

- A senha fica no cofre do VS Code. Ela nunca é gravada no `protheus-deploy.json`.
- Durante a execução, a extensão cria um arquivo `.ini` temporário com a senha, com permissão restrita, e **apaga esse arquivo ao final**, com sucesso ou falha.
- A senha não aparece no painel **Output**.
- Quem tem acesso à sua conta do Windows pode, em tese, ler o `.ini` temporário durante a execução. Mantenha o computador bloqueado.

---

## 10. Limitações conhecidas

- O advpls recebe a senha dentro do `.ini`, porque é assim que o modo `-cli` da TOTVS funciona.
- Caracteres fora do Windows-1252 (por exemplo, emojis) viram `?` no `.ini`. Use nomes de pacote e caminhos com letras comuns.
- A extensão depende do caminho interno da extensão TOTVS (`node_modules/@totvs/tds-ls/bin`). Se a TOTVS mudar essa estrutura, o Diagnóstico acusa.
- A lista de fontes vem do `git diff` contra a branch base, incluindo alterações ainda não commitadas. Arquivos novos sem `git add` não aparecem.
- A extensão ainda não mantém o registro automático de patches aplicados por ambiente (seção 7.2). O registro é manual até essa função ser implementada.
- A geração e a aplicação reais dependem de um ambiente TOTVS com a extensão oficial e um AppServer acessível. Esta documentação descreve o processo; não foi verificada contra um AppServer nesta versão.
- Esta versão foi testada com as regras de conversão e configuração em testes automatizados. A execução real contra um AppServer depende do ambiente de cada equipe.
