# Palavra do Dia 🟩🟨⬛

Jogo diário de adivinhar palavras (estilo Wordle), **multi-idioma**: Português (PT), Português (BR) e English.
Web app sem dependências, funciona offline (PWA) e publica-se **grátis**.

## Funcionalidades
- 1 palavra nova por dia, igual para todos (determinística pela data).
- 3 idiomas com seletor — cada um com a sua própria palavra do dia.
- 5 letras, 6 tentativas, sem necessidade de acentos.
- Teclado no ecrã + teclado físico.
- Estatísticas, sequências (streaks) e distribuição de tentativas.
- Partilha do resultado em emojis (🟩🟨⬛), como o Wordle.
- Contagem decrescente para a próxima palavra.
- Guarda o progresso no dispositivo (localStorage).
- Instalável no telemóvel (PWA) e funciona offline.

## Estrutura
```
index.html            Estrutura da página
styles.css            Aspeto (tema escuro)
words.js              Listas de palavras (PT-PT, PT-BR, EN)
game.js               Lógica do jogo + textos localizados
manifest.webmanifest  Configuração PWA
sw.js                 Service worker (offline)
icons/                Ícones do PWA
```

## Como testar localmente
O jogo precisa de ser servido por HTTP (não abrir o ficheiro diretamente).
Com Python instalado, na pasta do projeto:

```
python -m http.server 8123
```
Depois abre `http://localhost:8123` no browser.

## Como publicar (grátis)
Qualquer uma destas opções aloja o jogo sem custos:

- **GitHub Pages**: cria um repositório, envia estes ficheiros e ativa o Pages.
- **Netlify / Vercel / Cloudflare Pages**: arrasta a pasta ou liga o repositório. Deploy automático.

Como é só HTML/CSS/JS estático, **não há build nem servidor** para manter.

## Como adicionar palavras ou idiomas
- **Mais palavras**: edita as strings em `words.js` (`ptShared`, `enAnswers`, etc.).
  As palavras devem ter 5 letras, em MAIÚSCULAS e **sem acentos** (ex.: `ACAO`, `CAFES`).
- **Novo idioma**: acrescenta uma entrada em `LANGS` (em `words.js`) com `answers` e `valid`,
  e um bloco de textos em `STRINGS` (em `game.js`).

## Notas
- `answers` = palavras que podem sair como solução do dia.
- `valid` = palavras aceites como tentativa (inclui sempre as `answers`).
- A solução do dia é `answers[ dia % answers.length ]`, sendo o "dia" contado a partir de 1 de janeiro de 2026.
