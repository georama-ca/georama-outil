import routesPages from "./src/routes-pages.json" with { type: "json" };
import cacheWix from "@wix/astro-wix-hosting-adapter/cache";
import tailwindcss from "@tailwindcss/vite";
// @ts-check
import { defineConfig } from 'astro/config';
import wix from "@wix/astro";
import wixPages from "@wix/astro-pages";

import react from "@astrojs/react";
import wixHostingAdapter from "@wix/astro-wix-hosting-adapter";

// https://astro.build/config
export default defineConfig({
  cache: { provider: cacheWix() },
  // Pages du site : rien de propre au visiteur dans le rendu serveur (le panier se lit dans le navigateur), donc en cache.
  // Une règle par route : la route attrape-tout et chaque page écrite par outils/preparer.py (src/routes-pages.json).
  routeRules: Object.fromEntries(["/[...chemin]", ...routesPages].map((r) => [r, { maxAge: 3600 }])),
  vite: { plugins: [tailwindcss()] },
  integrations: [wix(), wixPages(), react()],
  security: { checkOrigin: false },
  adapter: wixHostingAdapter(),

  image: {
    domains: ["static.wixstatic.com"],
  },

  output: "server",
});
