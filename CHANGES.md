# REGISTRO DE AUDITORIA E CORREÇÕES — bibliaestudo-main

**Data:** 07/12/2026 · **Escopo:** auditoria completa das 10 páginas, scripts, CSS, PWA e arquivos de dados.
**Resultado:** 102 correções aplicadas · 0 referências quebradas · 0 erros de console nas 10 páginas · modo offline (PWA) funcional.

---

## 1. Erros graves corrigidos

### 1.1 Service Worker (PWA offline) — `sw.js` reescrito por completo
- **Problema:** o `sw.js` antigo tentava cachear arquivos que **não existem** no projeto (`/auth.html`, `/editor.html`, `/styles.css`, `/app.js`, `/auth.js`, `/editor.js`, `/assets/capa-padrao.jpg`). O `cache.addAll()` rejeita se qualquer URL falhar → **a instalação do SW sempre falhava** e o modo offline nunca funcionou.
- **Problema adicional:** `service-worker.js` (que registra o SW) **não era incluído em nenhuma página** — o SW nunca era registrado.
- **Correção:**
  - `sw.js` reescrito: precache do app shell (10 páginas, libs locais, CSS, ícones, capas), cache em runtime para `apolo/`, `livros/`, `texto/`, `volume/`, `dados/`, capas e fontes, network-first para navegação com fallback offline, versionamento de cache (`biblia-estudo-v2`) e limpeza de caches antigos na ativação.
  - `<script src="service-worker.js" defer></script>` incluído nas 10 páginas.
  - Instalação resiliente (`Promise.allSettled`): um recurso ausente não derruba mais o SW.
- **Verificado em teste:** SW registrado e ativo; shell com 36 recursos; modo offline ativado → página + livro Gênesis (146 páginas) carregam do cache.

### 1.2 Ícone do PWA inexistente — `manifest-biblia.json`
- O manifest apontava para `assets/icons/bible-icon-512.png`, mas o arquivo chamava-se `bible-icon-512.png.png` → instalação do PWA falhava. Arquivo renomeado.

### 1.3 Links quebrados por maiúscula/minúscula
- `bibliasagrada.html` e `enciclopedia.html` apontavam para `Cantor.html` (o arquivo é `cantor.html`). Servidores Linux/Vercel são case-sensitive → **404 ao clicar em "Cantor Cristão"** pelo menu dessas duas páginas. Corrigido para `cantor.html`.

### 1.4 Imagens inexistentes no CSS
- `style.css` (4 regras): `assets/capa/capabiblica.webp` → `assets/capa/biblesagrada.webp`.
- `biblia.css`: `assets/capa/biblia-sagrada.png` (não existe) → `assets/capa/biblia-sagrada.webp`.

---

## 2. Bugs de lógica corrigidos (páginas de leitura: bibliasagrada, comentada, original, apologetica)

### 2.1 Loop infinito potencial no paginador (`TextPaginator`)
Se um único versículo fosse mais alto que o limite de página (1100 px), nenhuma coluna o aceitava e o índice nunca avançava → **travamento do navegador**. Adicionada guarda (`|| colX.length === 0`) que garante progresso mesmo nesse caso.

### 2.2 Setas do teclado bloqueadas dentro dos campos de busca
O handler global `keydown` chamava `e.preventDefault()` para ←/→ mesmo digitando no campo de busca → **impossível mover o cursor dentro do input**. Agora os handlers das 8 páginas com flipbook ignoram teclas quando o foco está em `input`, `textarea` ou `select`.

### 2.3 Campo "ir para página" lendo elemento inexistente
`$('#page-input')` calculava o limite com `$('#total-paginas')`, que **não existe em nenhuma página**. Agora usa `flipbookManager.getTotalPaginas()` (novo método) com fallback para `#pagina-total-slider`.

### 2.4 Busca: acentos e HTML
- Buscar `genesis 1:1` não encontrava o livro **Gênesis** (comparação sensível a acento). Implementada normalização (`NFD`) em livro e termo.
- Os resultados exibiam **HTML cru** (`<b>3 </b> <span style='color:red;'>…`). Agora o trecho é limpo (`stripTags`) antes de exibir, e a busca ignora tags/acentos no conteúdo (antes, termos como "style" casavam com o CSS embutido dos versículos).
- **Verificado em teste:** `luz` → 31 resultados com trecho limpo; `genesis 1:1` → Gênesis 1:1.

### 2.5 `bibliasagrada.html`: meta viewport duplicada e contraditória
Duas tags `<meta name="viewport">`: a segunda (`maximum-scale=1.0, user-scalable=no`) vencia e **bloqueava o zoom** (violação de acessibilidade). A restritiva foi removida.

---

## 3. Correções na página inicial (`index.html`)

- **Card "Bíblia Textos Originais" sem imagem de capa:** o id `original` estava ausente da lista `cardsComImagem`; o CSS define a capa, mas o JS trocava por ícone. Corrigido — o card agora mostra a capa.
- **Contador de visualizações morto:** o JS atualizava `#viewCount`, mas esse elemento **não existia no HTML** (só o CSS `.view-counter`). Criado o elemento fixo no rodapé ("👁 N leituras neste dispositivo"), que agora funciona.
- Font Awesome atualizado de `6.0.0-**beta3**` para `6.5.2` estável (as 10 páginas).

---

## 4. Organização do projeto (arquivos órfãos)

21 arquivos **sem nenhuma referência** em HTML/CSS/JS (verificação automatizada) foram movidos para `_legado/` (3,2 MB a menos na raiz, nada é carregado deles):

`script.js`, `biblia.js`, `biblia-turn.js`, `hash.js`, `all.js` (jQuery 1.7), `all.min.js`, `all.min.css` (FA 7), `jquery.min.1.7.js`, `jquery-ui-1.8.20.custom.min.js`, `jquery-ui.min.js`, `modernizr.2.5.3.min.js`, `three.min.js`, `zoom.js`, `zoom.min.js`, `turn.html4.js`, `turn.html4.min.js`, `quill.min.js`, `quill.snow.css`, `manifest.json` (órfão, com ícones inexistentes), `dados/txt.txt`, `assets/capa/text.txt`.

`robots.txt` recebeu `Disallow: /_legado/`.

---

## 5. O que foi validado (testes em navegador headless)

| Verificação | Resultado |
|---|---|
| Console de erros nas 10 páginas | 0 erros |
| Flipbook: Gênesis em bibliasagrada/comentada/original/apologetica | 146 páginas ✓ |
| Cristologia (99 volumes) | Volume I, 38 páginas ✓ |
| Enciclopédia | 170 páginas ✓ |
| Harpa Cristã (640 hinos) e Cantor Cristão (581 hinos) | seleção e renderização ✓ |
| Busca com/sem acento + trecho limpo | ✓ |
| Referências locais (HTML/JS/CSS/dados/capas) | 0 quebradas |
| Ícones de livro em `apolo/`, `livros/`, `texto/` (66 livros × 3) | completos |
| Service Worker: registro, shell (36), cache de dados (30) | ✓ |
| Recarga com rede desativada (offline) | página + livro carregam ✓ |

## 6. Observações e recomendações futuras (não alterado)

- `jquery-ui.min.js` e Font Awesome continuam vindo de CDN (1.13.2 / 6.5.2); as versões locais eram antigas demais (1.8 / 7.0.1 com quebras de ícones). Se quiser 100% offline desde a primeira visita, baixar essas duas libs para o projeto e adicioná-las ao `SHELL_URLS` do `sw.js`.
- Os ~100 MB de dados dos 66 livros não são precacheados (intencional); entram no cache conforme o usuário navega.
- `sitemap.xml` usa `lastmod 2026-09-11`; atualizar após o deploy desta versão.
