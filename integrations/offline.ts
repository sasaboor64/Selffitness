import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

/**
 * Writes a service worker that stores the whole built site, so the course works
 * with no signal. The cache name is a hash of every file: any change to the site
 * installs a fresh cache and removes the old one.
 */
export default function offline(): AstroIntegration {
  let base = '/';
  return {
    name: 'offline',
    hooks: {
      'astro:config:done': ({ config }) => {
        base = config.base.endsWith('/') ? config.base : `${config.base}/`;
      },
      'astro:build:done': async ({ dir }) => {
        const root = fileURLToPath(dir);
        const entries = await readdir(root, { recursive: true, withFileTypes: true });
        const files = entries
          .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
          .map((entry) => join(entry.parentPath, entry.name))
          .sort();

        const hash = createHash('sha256');
        const urls: string[] = [];
        for (const file of files) {
          const path = relative(root, file).split(sep).join('/');
          hash.update(path).update(await readFile(file));
          urls.push(base + path.replace(/(^|\/)index\.html$/, '$1'));
        }
        const source = serviceWorker(base, hash.digest('hex').slice(0, 12), urls);
        await writeFile(join(root, 'sw.js'), source);
      },
    },
  };
}

function serviceWorker(base: string, version: string, urls: string[]): string {
  return `const PREFIX = ${JSON.stringify(`selffitness:${base}:`)};
const CACHE = PREFIX + ${JSON.stringify(version)};
const HOME = ${JSON.stringify(base)};
const URLS = ${JSON.stringify(urls)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(URLS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(request));
});

async function respond(request) {
  const cache = await caches.open(CACHE);
  // Many hosts send "Vary: Origin", which would otherwise hide stored scripts from module requests.
  const stored = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
  if (stored) return stored;
  try {
    return await fetch(request);
  } catch (error) {
    const home = request.mode === 'navigate' && (await cache.match(HOME));
    if (home) return home;
    throw error;
  }
}
`;
}
