// ============================================================
// Service Worker — Plataforma de Estudos Bíblicos
// Estratégia:
//   1. Precache do "app shell" (páginas, libs locais, estilos, ícones)
//   2. Cache em runtime (stale-while-revalidate) para dados dos livros,
//      capas e fontes — permite leitura offline após a primeira visita
//   3. Network-first para navegação (HTML), com fallback ao cache
// ============================================================

const CACHE_VERSION = 'biblia-estudo-v2';
const SHELL_CACHE = CACHE_VERSION + '-shell';
const DATA_CACHE = CACHE_VERSION + '-dados';

// App shell: recursos essenciais para abrir qualquer página offline.
// cache.add é usado item a item (allSettled) para que um único
// recurso ausente não derrube toda a instalação do SW.
const SHELL_URLS = [
  'index.html',
  'bibliasagrada.html',
  'comentada.html',
  'original.html',
  'apologetica.html',
  'cristologia.html',
  'enciclopedia.html',
  'harpa.html',
  'cantor.html',
  'apoiar.html',
  'style.css',
  'biblia.css',
  'jquery-ui.css',
  'jquery-3.7.1.min.js',
  'turn.min.js',
  'assets/icons/bible-icon-192.png',
  'assets/icons/bible-icon-512.png',
  'assets/capa/biblia-sagrada.webp',
  'assets/capa/biblesagrada.webp',
  'assets/capa/verso.webp',
  'assets/capa/anteverso.webp',
  'assets/capa/contracapa.webp',
  'assets/capa/comentada.webp',
  'assets/capa/original.webp',
  'assets/capa/apologetica.webp',
  'assets/capa/enciclopedia.webp',
  'assets/capa/encinomes.webp',
  'assets/capa/harpa.webp',
  'assets/capa/cantor.webp',
  'assets/capa/josephmatthos.png',
  'fonts/OldeEnglish.ttf'
];

// Diretórios de dados e assets cacheados em runtime (conforme uso)
const RUNTIME_PATTERNS = [
  /\/apolo\/[\w-]+\.js$/i,
  /\/livros\/[\w-]+\.js$/i,
  /\/texto\/[\w-]+\.js$/i,
  /\/volume\/[\w-]+\.js$/i,
  /\/dados\/[\w-]+\.js$/i,
  /\/assets\/capa\/[\w.-]+\.(webp|png|jpg|jpeg)$/i,
  /\/fonts\/[\w.-]+\.(ttf|woff2?)$/i
];

self.addEventListener('install', (event) => {
  console.log('[SW] Instalando versão:', CACHE_VERSION);
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled(SHELL_URLS.map((url) => cache.add(new Request(url, { cache: 'reload' }))))
    ).then((results) => {
      const falhas = results.filter(r => r.status === 'rejected');
      if (falhas.length) console.warn('[SW] Recursos ausentes no precache:', falhas.length);
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Ativando...');
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== SHELL_CACHE && k !== DATA_CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Só intercepta GETs da mesma origem
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // Navegação: network-first com fallback para o cache (offline)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() =>
          caches.match(req).then((hit) => hit || caches.match('index.html'))
        )
    );
    return;
  }

  const isRuntime = RUNTIME_PATTERNS.some((p) => p.test(new URL(req.url).pathname));

  if (isRuntime) {
    // Dados/assets: cache-first + atualização em segundo plano
    event.respondWith(
      caches.match(req).then((hit) => {
        const network = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(DATA_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(() => hit);
        return hit || network;
      })
    );
    return;
  }

  // Demais estáticos: network-first com fallback ao cache
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
