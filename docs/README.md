# Documentação do projeto

Esta pasta reúne a documentação do Protheus Release Helper.

| Arquivo | Para quem é | Conteúdo |
|---|---|---|
| [GUIA-DE-USO.md](GUIA-DE-USO.md) | Quem usa a extensão | Passo a passo: configuração, senhas, gerar e aplicar pacotes, erros comuns |
| [COMO-FUNCIONA.md](COMO-FUNCIONA.md) | Qualquer pessoa, inclusive crianças | Explicação das ferramentas (stacks) e do funcionamento |
| [COMO-FUNCIONA.pdf](COMO-FUNCIONA.pdf) | Quem prefere imprimir | Mesmo conteúdo de COMO-FUNCIONA.md, em PDF |
| [agentes/LOCALIZACAO-SPECS.md](agentes/LOCALIZACAO-SPECS.md) | Quem trabalha nas specs | Mapa das filas `todo/`, `doing/` e `done/` |
| [wiki/](wiki/) | Páginas do wiki do GitHub | Cópia de Home e do guia, publicada por `tools/sincronizar-wiki.ps1` |

## Como gerar o PDF

```powershell
python tools/gerar-pdf.py docs/COMO-FUNCIONA.md docs/COMO-FUNCIONA.pdf
```

Requer o pacote `reportlab` (`pip install reportlab`).

## Regra de atualização

Quando o comportamento da extensão muda, atualize o guia e o `CHANGELOG.md` no mesmo commit. O PDF é regenerado a partir do Markdown.
