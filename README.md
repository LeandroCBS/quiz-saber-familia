# Quiz Saber Família

![Quiz Saber Família: a pergunta aparece na TV e cada um responde no próprio celular](capa.png)

Jogo de perguntas e respostas para reuniões de família, casais, igrejas, empresas e grupos de amigos. Gratuito, de código aberto e sem cadastro. Dúvidas: [suporte@empresaoriginal.com.br](mailto:suporte@empresaoriginal.com.br).

**[▶ Veja o vídeo: como montar o jogo](https://youtu.be/GuW_cO3_zfs)**

Desenvolvido pela **[Original Soluções](https://empresaoriginal.com.br)**. Quer um jogo com a sua marca, um aplicativo ou um sistema sob medida? [Fale com a gente](https://empresaoriginal.com.br).

## Três jeitos de jogar

| Modo | Como funciona | Precisa de |
|---|---|---|
| **TV com QR Code** | A TV abre `quiz.empresaoriginal.com.br/tv`. Um celular lê o QR Code e comanda. Os outros entram pelo segundo QR Code e respondem A, B, C ou D | TV ou notebook com navegador, e internet |
| **Espelhar ou projetar** | A tela do celular ou do computador aparece na TV. Alguém marca quem acertou, ou cada um responde no próprio celular | Cabo HDMI, Smart View, AirPlay ou parecido |
| **Passar o celular** | Tudo em um aparelho, que passa de mão em mão. O app confere as respostas e soma os pontos | Só um celular, até sem internet |

O controle remoto da TV também comanda: setas para escolher, OK para confirmar e Voltar para o painel.

Em pergunta sem alternativas, o celular vira um botão **Eu sei!** e a tela mostra quem apertou primeiro.

## O que dá para configurar

- Nome da dinâmica e prêmio (opcional)
- Grupos ou pessoas, até 30
- Pontos para vencer, pontos por nível e tempo para responder
- Quantidade de perguntas fáceis, intermediárias, difíceis e muito difíceis
- Temas do jogo, palavras proibidas, palavras obrigatórias e filtro para família
- Banco oficial com 1.329 perguntas em 31 temas: Bíblia, fé cristã evangélica, estados do Brasil, matérias da escola, cultura geral, filmes e séries
- Perguntas para crianças em dois temas: 5 a 8 anos e 9 a 12 anos
- **Adedonha** em sete temas (frutas, animais, nomes de pessoas, personagens bíblicos, lugares, marcas de carros, filmes e séries): a tela mostra a letra, o relógio corre e o grupo confere a resposta
- Sete trilhas, cada uma com música, cores e animação
- Atalho no aparelho: o app convida a criar o ícone e mostra o passo a passo do iPhone, do Android e do computador

## Equilibrar crianças e adultos

1. Em **Quem joga**, marque **Um participante de cada vez**. Todos recebem a mesma quantidade de perguntas.
2. Embaixo de cada nome, escolha **Só fáceis**, **Fáceis e intermediárias** ou **Todas as perguntas**. Vale para pessoas e para grupos.
3. Em **Quantas perguntas**, marque **Todas valem 1 ponto**. Se preferir premiar quem arrisca, deixe **Mais difícil vale mais**.

A TV e os celulares mostram de quem é a vez, e só essa pessoa ou grupo responde. Quando alguém chega aos pontos da vitória, a rodada termina antes do resultado, para todos terem as mesmas chances.

## Colocar no ar

1. No repositório, abra **Settings** e depois **Pages**. Em **Branch**, escolha `main` e `/ (root)`, e salve.
2. Para usar um domínio próprio, crie no DNS um registro **CNAME** com o nome `quiz` apontando para `leandrocbs.github.io`.
3. De volta em **Pages**, preencha **Custom domain** com `quiz.empresaoriginal.com.br` e marque **Enforce HTTPS** quando a opção aparecer.

O `index.html` também funciona sozinho: baixe e abra com dois cliques. Para usar a TV e os celulares, prefira a versão publicada.

## Suas perguntas

Na aba **Temas e perguntas** você cria temas e perguntas, uma a uma ou em lote, com uma linha para cada:

```
pergunta; resposta; nível; tema; erradas
Qual é o prato preferido da vovó?; Frango com quiabo; fácil; Nossa família; Lasanha/Feijoada/Peixe frito
```

As alternativas erradas são opcionais, separadas por `/`.

Você também pode editar ou tirar perguntas do banco oficial. As mudanças ficam só no seu aparelho, e o botão **Voltar ao banco oficial** desfaz tudo.

## Exportar e imprimir

Em **Exportar ou imprimir**, o app gera:

- **PDF A4** pronto para a gráfica: só preto e cinza, letras incorporadas, margens de 17 mm e nada encostando na borda, por isso não precisa de sangria. Dá para escolher uma ou duas colunas e onde ficam as respostas.
- **Excel** com duas abas: uma para ler e filtrar, outra no formato que o app importa. Para importar, salve a aba *Para importar* como CSV.

## Perguntas da internet

| Fonte | Idioma | Observação |
|---|---|---|
| Banco em português | Português | Fica na pasta [`banco`](banco) deste repositório |
| [Open Trivia DB](https://opentdb.com) | Inglês, com tradução automática | Um lote de até 50 perguntas a cada 5 segundos |
| Meu link | O seu | Planilha Google aberta para quem tem o link, CSV ou JSON |

A planilha precisa das colunas `pergunta`, `resposta`, `nivel` e `tema`. As colunas `erradas` e `curta` (a resposta sem explicação, para o botão) são opcionais. A leitura da planilha pelo link só funciona na versão publicada. No arquivo aberto com dois cliques, baixe a planilha em CSV e use **Abrir arquivo**.

A tradução usa o serviço gratuito MyMemory, que tem limite diário. Quando ele acaba, o app tenta o tradutor do navegador e, se não houver, deixa a pergunta em inglês. Revise as perguntas traduzidas antes de jogar.

## Como os aparelhos se conectam

O aparelho que comanda guarda o jogo e publica um retrato dele numa sala de 4 letras. A TV e os celulares mostram esse retrato e enviam pedidos. As mensagens passam por dois servidores MQTT públicos e gratuitos ao mesmo tempo (EMQX e HiveMQ), para o jogo seguir se um deles cair.

- **Privacidade:** esses servidores são abertos, e quem souber o código da sala consegue ver ou entrar. Passam por eles apelidos, nomes dos grupos, perguntas, respostas e pontos. Não use dados pessoais.
- **Disponibilidade:** são serviços para uso leve, sem garantia. Para eventos grandes, use um servidor MQTT próprio e troque a lista `SERVIDORES` no início de `sala.js`.

## Privacidade e dados de uso

Na fase de testes, o app pergunta ao abrir o que a pessoa quer compartilhar. A escolha pode mudar a qualquer momento no botão **Privacidade e dados**, no fim da tela de configuração. A política completa está em [`privacidade.html`](privacidade.html).

| Escolha | O que vai para o banco de dados |
|---|---|
| **Aceitar tudo** (18 anos ou mais) | Perfil opcional (idade de quem configura, cidade e estado, onde e com quantos jogam, faixas de idade do grupo, temas preferidos, interesses, como conheceu, e-mail só com o aceite de novidades), localização aproximada de cerca de 1 km só com permissão, hábitos de jogo, aparelho, código aleatório do aparelho e o Pixel 04 da Meta |
| **Só o básico** | Estado, tipo de aparelho, dia e período, e números das partidas em faixas. Sem código, sem data exata e sem pixel |
| **Não compartilhar** | Só a contagem de aberturas e partidas, com a data do dia |

- Só o aparelho que comanda coleta. A TV e o celular de quem responde não enviam nada.
- Nomes de jogadores, perguntas criadas e respostas digitadas nunca saem do aparelho.
- O banco recusa qualquer linha que mande mais do que a escolha permite, e guarda só o dia para quem não aceitou tudo.

**Configurar:** crie um projeto no [Supabase](https://supabase.com), rode [`supabase/quiz-dados.sql`](supabase/quiz-dados.sql) no SQL Editor e preencha `CONFIG` no início de `dados.js` com a URL e a chave pública do projeto. O `pixelMeta` é o ID do seu Meta Pixel. Rode `python montar.py`. Sem a URL e a chave, nada vai para o banco. Sem o `pixelMeta`, o pixel não carrega.

**Painel:** [`painel-dados.html`](painel-dados.html) mostra regiões, horários, temas, acertos, aparelhos, perfis e contatos, para quem estiver em `quiz_admins`. Também apaga os dados de um código quando alguém pede.

**Contato:** suporte em [suporte@empresaoriginal.com.br](mailto:suporte@empresaoriginal.com.br) e sugestões ou propostas em [contato@empresaoriginal.com.br](mailto:contato@empresaoriginal.com.br).

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | O app: configuração, painel, pergunta e pódio |
| `tv.html` | Tela da TV, em JavaScript antigo de propósito, para abrir em TVs defasadas |
| `jogar.html` | Tela de quem responde pelo celular |
| `sala.js` | Conexão, QR Code, avatares, som e setas do controle |
| `exportar.js` | Gera o Excel e o PDF no próprio aparelho |
| `dados.js` | Escolha de privacidade, dados de uso e Pixel 04, só no aparelho que comanda |
| `privacidade.html` | Política de privacidade |
| `painel-dados.html` | Painel com os dados de uso, para a Original Soluções |
| `supabase/quiz-dados.sql` | Tabela, regras de acesso e travas do banco de dados de uso |
| `perguntas.txt` | Banco oficial que já vem no app |
| `banco/` | Perguntas baixadas pela internet |
| `montar.py` | Copia `sala.js`, `dados.js`, `exportar.js` e `perguntas.txt` para dentro do `index.html`. Rode depois de mudar um deles |

## Como colaborar

Mande perguntas novas para a pasta `banco`: edite o arquivo do tema e abra um *pull request*. Para um tema novo, crie o arquivo e inclua uma linha em `banco/indice.json`. Todos recebem as novidades pelo botão **Buscar o lote configurado**.

```json
{"tema": "Ciências", "nivel": 1, "pergunta": "Qual planeta é conhecido como Planeta Vermelho?", "resposta": "Marte", "erradas": ["Vênus", "Júpiter", "Saturno"]}
```

O banco oficial só muda quando o dono deste repositório aceita a sugestão. Quem copia o projeto ou edita perguntas no próprio aparelho não altera o original.

Níveis: 1 fácil, 2 intermediária, 3 difícil, 4 muito difícil.

Para testar: `pip install playwright`, `playwright install chromium` e `python testes/testar.py`. Há também `testes/niveis.py` (nível e vez de cada participante) e `testes/atalho.py` (convite do atalho).

Se você copiar o projeto, troque `REPO` e `PAG` no início do script do `index.html` pelo seu repositório e endereço, e o `CONFIG` no início de `dados.js` pelo seu banco e pixel, ou deixe-o vazio. Em `VIDEO` vai o endereço do vídeo tutorial; vazio, o botão do vídeo não aparece.

## Licença

Código e perguntas próprias sob a licença [MIT](LICENSE). O nome e o logotipo da Original Soluções pertencem à empresa. A letra Liberation Sans, usada no PDF, segue a licença SIL OFL 1.1. As perguntas baixadas do Open Trivia DB seguem a licença [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Letras

O app usa Red Hat Display e Red Hat Text, licença SIL OFL (`fontes/LICENCA-OFL.txt`). Elas já vão junto e funcionam sem internet.
