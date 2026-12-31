const CACHE_NAME = "ai-task-router-pwa-dev";
// Keep caching inside this install's directory, including on a shared website.
const ROOT = new URL("./", self.location.href).pathname;
const ENTRY = ROOT + "index.html";
const APP_SHELL_URLS = [
  /* build assets */
  "/index.html",
  "/manifest.webmanifest",
  "/brand/router.webp",
  "/brand/owl.png",
  "/tools/openai.svg",
  "/tools/claude-color.svg",
  "/tools/gemini-color.svg",
  "/tools/copilot-color.svg",
  "/tools/perplexity-color.svg",
  "/brand/guided-ai-labs-mark.svg",
  "/brand/guided-ai-labs-logo-dark-safe.svg",
  "/pwa/icon-192.png",
  "/pwa/icon-512.png",
].map((path) => ROOT + path.slice(1));

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(cacheNames.filter((cacheName) => cacheName.startsWith("ai-task-router-pwa-") && cacheName !== CACHE_NAME).map((cacheName) => caches.delete(cacheName))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    if (url.pathname === ROOT || url.pathname === ENTRY) event.respondWith(fetchNavigation(request));
    return;
  }

  if (APP_SHELL_URLS.includes(url.pathname) || url.pathname.startsWith(ROOT + "assets/")) {
    event.respondWith(fetchSameOriginAsset(request));
  }
});

async function fetchNavigation(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await fetch(request);

    if (response.ok) {
      await cache.put(ENTRY, response.clone());
    }

    return response;
  } catch {
    return (await cache.match(ENTRY)) ?? Response.error();
  }
}

async function fetchSameOriginAsset(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await fetch(request);

    if (response.ok) {
      await cache.put(request, response.clone());
    }

    return response;
  } catch {
    // The precache has no Origin header. A module script requested with crossorigin
    // can have one. These public static assets have identical bytes for both.
    const cachedResponse = await cache.match(request, { ignoreVary: true });

    if (cachedResponse) {
      return cachedResponse;
    }

    throw _error;
  }
}
