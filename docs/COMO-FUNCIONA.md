# Como funciona o Protheus Release Helper

Este texto explica, de um jeito simples, o que é esta ferramenta, quais "brinquedos" ela usa e como ela trabalha por dentro.

## O que ela faz?

Imagine que você montou uma caixa de brinquedos nova na fábrica. Você mexeu em algumas peças, e agora precisa levar só essas peças para a casa de um amigo, bem arrumadinhas numa caixinha.

O Protheus é a "casa grande" onde ficam os brinquedos da empresa. A ferramenta faz o trabalho chato de arrumar a caixinha para você: ela descobre quais peças mudaram, junta todas numa caixa certinha e manda o robô da TOTVS montar tudo.

Você só precisa **apontar as peças** e **dar um nome para a caixa**.

## Os brinquedos que ela usa (as stacks)

Stack é só a lista de ferramentas que a gente usa para construir alguma coisa. Veja cada uma com um exemplo:

- **VS Code**: é a mesa de desenho. É onde você escreve e mexe em tudo.
- **Extensão**: é um adesivo mágico que a gente cola na mesa de desenho para ela ganhar um superpoder. Nosso adesivo se chama *Protheus Release Helper*.
- **TypeScript**: é a língua em que escrevemos as instruções do adesivo. Ela ajuda a não cometer erros bobos, como colocar uma peça no lugar errado.
- **Node.js**: é o motor que faz as instruções andarem. Sem ele, nada se mexe.
- **Git**: é um caderninho que anota tudo o que mudou nas peças. Quando a gente pede "o que mudou?", o caderninho responde.
- **TDS-CLI (advpls)**: é o robô da TOTVS. Ele é quem monta a caixinha de verdade, com as peças compiladas.
- **Protheus**: é a casa grande, o sistema da empresa onde as mudanças vão parar.
- **Arquivo .ptm**: é a caixinha pronta, com as mudanças empacotadas.
- **Arquivo .ini**: é um bilhete com as instruções para o robô. Você nunca precisa escrever esse bilhete: o adesivo escreve sozinho.
- **iconv-lite**: é um tradutor de letrinhas com acento (ç, ã, é). O robô só entende um jeito específico de escrever, e este tradutor faz a conversão.
- **Cofre do VS Code**: é um cofrinho com chave. A senha da casa grande fica guardada lá, e nunca no bilhete nem no caderno do projeto.
- **Testes (node:test)**: são pequenos joguinhos de conferência. Eles verificam se o adesivo continua funcionando direitinho depois de cada mudança.
- **vsce**: é a máquina que embrulha o adesivo num pacote único (o arquivo .vsix) para outras pessoas instalarem.

## Como funciona, passo a passo

1. **Você mexe nas peças.** Escreve ou muda arquivos de programa, como os que terminam em `.prw` ou `.tlpp`.
2. **O caderninho anota.** O Git sabe quais peças mudaram desde a última vez.
3. **O adesivo mostra a lista.** Você vê os arquivos mudados, já todos marcados. Desmarque o que não quer levar.
4. **Você dá um nome para a caixa.** Por exemplo: `chamado_1234_ajuste_fiscal`.
5. **O adesivo escreve o bilhete.** Ele cria as instruções para o robô sozinho, com as letrinhas acentuadas já traduzidas.
6. **O robô monta a caixa.** O robô da TOTVS compila as peças e cria o arquivo `.ptm`.
7. **Para usar em outra casa,** você escolhe o arquivo `.ptm` e diz em qual casa (ambiente) ele vai. Antes de aplicar, a ferramenta pede uma confirmação, porque isso mexe na casa de verdade.

## E a senha?

A senha é como a chave da casa. Ela:

- fica guardada no **cofrinho** do VS Code,
- **nunca** aparece no bilhete do projeto,
- **nunca** aparece na tela de mensagens,
- é **apagada junto com o bilhete** logo depois que o robô termina de trabalhar.

## Como ela sabe o que fazer?

No projeto existe um arquivo com o "mapa da casa": `.vscode/protheus-deploy.json`. Ele diz:

- de qual caminho do Git a ferramenta deve comparar as peças (a branch principal),
- onde ficam as peças de ajuda do Protheus (os "includes"),
- onde guardar as caixinhas prontas,
- quais são as casas disponíveis (homologação, produção etc.).

O assistente **Criar ou refazer a configuração** monta esse mapa perguntando uma coisa de cada vez.

## E se der errado?

Não tem problema. A ferramenta tem um **Diagnóstico**, que é como um médico de brinquedos: ele olha tudo e diz o que está faltando, por exemplo "a senha ainda não foi guardada". Cada item errado vem com uma dica do que fazer.

## Resumindo em uma frase

Você aponta as peças que mudaram, a ferramenta arruma a caixinha e o robô da TOTVS monta tudo, sem você precisar escrever nenhum bilhete difícil.
