/* =========================================================
   Sanguinária · AAAMEDFB — Service Worker (PWA)
   Estratégia:
   - Páginas (HTML): rede primeiro, cache como reserva offline
   - content.js (conteúdo editável): rede primeiro, para publicar
     eventos/loja/avisos sem precisar trocar a versão do cache
   - Demais arquivos estáticos: cache primeiro + atualização em segundo plano
   Ao publicar mudanças de HTML/CSS/JS, troque a versão abaixo (v17 -> v18...)
   ========================================================= */
const CACHE_NAME = "aaamedfb-v17";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./medcof.html",
  "./conta.html",
  "./membro.html",
  "./pagamento.html",
  "./admin.html",
  "./assets/css/style.css",
  "./assets/js/main.js",
  "./assets/js/content.js",
  "./assets/js/auth-core.js",
  "./assets/js/site.js",
  "./assets/js/conta.js",
  "./assets/js/membro.js",
  "./assets/js/pagamento.js",
  "./assets/js/admin.js",
  "./assets/img/lobo.webp",
  "./assets/img/logo-oficial.webp",
  "./assets/img/mascote.webp",
  "./assets/img/wordmark.webp",
  "./assets/img/medcof.webp",
  "./assets/img/medcof-icon.webp",
  "./assets/img/medcof-branco.webp",
  "./assets/img/favicon-32.png",
  "./assets/img/favicon-16.png",
  "./assets/img/apple-touch-icon.png",
  "./assets/img/icon-192.png",
  "./assets/img/icon-512.png",
  "./assets/img/icon-maskable-512.png",
  "./manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  /* Navegação entre páginas: rede primeiro para sempre pegar a versão nova */
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || caches.match("./index.html"))
        )
    );
    return;
  }

  /* Conteúdo editável: rede primeiro (sem cache HTTP) e guarda a versão nova.
     Assim, ao substituir assets/js/content.js na hospedagem, todos veem a
     atualização na próxima visita mesmo sem trocar a versão do service worker. */
  if (url.pathname.endsWith("/assets/js/content.js")) {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || caches.match("./assets/js/content.js"))
        )
    );
    return;
  }

  /* Arquivos estáticos: responde do cache e atualiza em segundo plano */
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || network;
    })
  );
});
