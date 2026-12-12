// Abre o app sem internet. Guarda só a tela /sem-internet e os arquivos dela, que são iguais para todo mundo:
// nenhuma resposta com dados de alguém entra no cache.

const CACHE = "es-sem-internet-1";
const TELA = "/sem-internet";
let atualizado = false;

// A tela e tudo que o HTML dela pede. Depois de uma publicação nova, sai o que ela não usa mais.
async function guardarTela() {
  const resposta = await fetch(TELA, { cache: "no-store", credentials: "omit" });
  if (!resposta.ok) throw new Error("tela indisponível");
  const html = await resposta.clone().text();
  const arquivos = [...new Set(html.match(/\/_next\/static\/[^"'\s\\)<>]+/g) ?? [])];
  const cache = await caches.open(CACHE);
  await cache.addAll(arquivos);
  await cache.put(TELA, resposta);
  const manter = new Set([TELA, ...arquivos].map((a) => new URL(a, self.location.origin).href));
  for (const pedido of await cache.keys()) if (!manter.has(pedido.url)) await cache.delete(pedido);
}

self.addEventListener("install", (e) => {
  e.waitUntil(guardarTela().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    const resposta = fetch(request).catch(async () =>
      url.pathname === TELA ? ((await caches.match(TELA)) ?? Response.error()) : Response.redirect(TELA),
    );
    e.respondWith(resposta);
    // Com internet, renova a cópia da tela uma vez a cada vez que o service worker acorda.
    if (!atualizado) {
      atualizado = true;
      e.waitUntil(guardarTela().catch(() => (atualizado = false)));
    }
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.match(request).then((guardado) => guardado ?? fetch(request)));
  }
});
