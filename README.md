# Blog de Sebastian Asprino

![Bun](https://img.shields.io/badge/bun-1.4+-000?logo=bun&logoColor=white)
![Astro 7](https://img.shields.io/badge/astro-7-orange)

Blog personal estático publicado en **[blog.asprino.dev](https://blog.asprino.dev/)**, construido con
[Astro](https://astro.build) a partir de la plantilla [Fuwari](https://github.com/saicaca/fuwari)
(licencia MIT) y adaptado a mis necesidades: inglés como idioma principal, entradas bilingües en inglés y español, perfil propio y analítica
auto-hospedada.

## Características

- Sitio 100 % estático generado con Astro 7 y estilizado con Tailwind CSS.
- Transiciones entre páginas con [Swup](https://swup.js.org/) y modo claro / oscuro persistente.
- Búsqueda de texto completo en el cliente con [Pagefind](https://pagefind.app/) (índice generado en el build).
- Markdown extendido: admoniciones, tarjetas de repositorios de GitHub, fórmulas con KaTeX y bloques
  de código con [Expressive Code](https://expressive-code.com/) (números de línea, secciones plegables,
  botón de copiar e insignia de lenguaje) y diagramas [Mermaid](https://mermaid.js.org/).
- Tabla de contenidos, archivo por etiquetas y categorías, tiempo de lectura y paginación.
- Feed RSS (contenido sanitizado con `sanitize-html`), sitemap y `robots.txt` generados automáticamente.
- Datos estructurados JSON-LD y metadatos Open Graph / Twitter en cada entrada.
- Interfaz en inglés (con traducción al español) y entradas bilingües: las versiones de una misma
  entrada se enlazan con `hreflang` y en los listados aparece solo la del idioma del sitio (inglés).
- Analítica auto-hospedada con Umami y Rybbit.

## Stack

| Área | Tecnología |
| --- | --- |
| Framework | Astro 7 (salida estática) |
| UI interactiva | Svelte 5 (búsqueda, selector de tema, archivo) |
| Estilos | Tailwind CSS 3, Stylus, PostCSS |
| Contenido | Colecciones de contenido de Astro (Markdown + plugins remark/rehype) |
| Búsqueda | Pagefind |
| Runtime y paquetes | Bun |
| Calidad | TypeScript, `astro check`, Biome (lint + formato) |
| CI | GitHub Actions |

## Estructura del proyecto

```text
.
├── .github/workflows/   # CI: astro check + build con Bun, y lint con Biome
├── public/              # Archivos estáticos servidos tal cual (favicon)
├── scripts/new-post.js  # Generador de entradas con frontmatter
├── src/
│   ├── assets/          # Imágenes optimizadas por Astro (banner, avatar)
│   ├── components/      # Componentes Astro/Svelte (navbar, tarjetas, widgets, controles)
│   ├── constants/       # Constantes de layout, temas e íconos
│   ├── content/
│   │   ├── posts/       # Entradas en Markdown: es/, en/ e images/ (portadas)
│   │   └── spec/        # Páginas especiales (about.md)
│   ├── i18n/            # Claves y traducciones de la interfaz
│   ├── layouts/         # Layout base (head, analítica, scroll) y grilla principal
│   ├── pages/           # Rutas: inicio paginado, posts, archivo, about, RSS, robots.txt
│   ├── plugins/         # Plugins remark/rehype (incluido Mermaid) y de Expressive Code propios
│   ├── scripts/         # Scripts de cliente (render de Mermaid)
│   ├── styles/          # CSS/Stylus global, markdown y transiciones
│   ├── types/           # Tipos de la configuración
│   ├── utils/           # Utilidades de contenido, fechas, URLs y ajustes
│   └── config.ts        # Configuración del sitio (título, perfil, banner, navegación)
├── astro.config.mjs     # Integraciones y pipeline de Markdown
└── biome.json           # Reglas de lint y formato
```

### Cómo fluye el contenido

1. Las entradas viven en `src/content/posts/` y se validan con el esquema Zod de `src/content.config.ts`.
2. Durante el build, `astro.config.mjs` aplica los plugins remark/rehype (matemáticas, directivas,
   admoniciones, tarjetas de GitHub, extracto y tiempo de lectura).
3. `src/pages/` genera las páginas estáticas, el feed RSS y el sitemap en `dist/`.
4. Pagefind indexa `dist/` para habilitar la búsqueda sin servidor.

## Requisitos

- [Bun](https://bun.sh) 1.4 o superior

## Uso

```sh
bun install              # Instala dependencias
bun run dev              # Servidor de desarrollo en http://localhost:4321
bun run check            # Diagnóstico de tipos de Astro
bun run lint             # Lint y correcciones con Biome
bun run build            # Build de producción en ./dist + índice de Pagefind
bun run preview          # Sirve el build localmente
bun run new-post <slug>  # Crea src/content/posts/<slug>.md con el frontmatter base
```

### Frontmatter de una entrada

```yaml
---
title: Mi primera entrada
published: 2025-01-01
updated: 2025-01-15      # opcional
description: Resumen corto
image: ./portada.jpg     # opcional
tags: [Astro, Web]
category: Desarrollo
draft: false             # true la excluye del build de producción
lang: en                 # idioma de la entrada; vacío = el del sitio
translationKey: mi-post  # opcional: igual en todas las versiones de una entrada
---
```

### Entradas bilingües

Cada versión es un archivo propio (por convención `posts/es/<slug>.md` y `posts/en/<slug>.md`)
con su `lang` y el mismo `translationKey`. Con eso:

- cada versión enlaza a las demás con `<link rel="alternate" hreflang>`, y `x-default` apunta a la
  versión en inglés;
- en el inicio, el archivo, las categorías, las etiquetas y el RSS aparece solo la versión en el
  idioma del sitio; la traducción tiene su página y se llega a ella desde la otra versión;
- Pagefind indexa cada idioma por separado según el `lang` de la página.

### Diagramas

Un bloque de código con lenguaje `mermaid` se dibuja como diagrama. Mermaid solo se descarga en las
páginas que tienen uno, y el diagrama se vuelve a dibujar al cambiar entre modo claro y oscuro.

## Configuración

- `src/config.ts`: título, idioma, color del tema, banner, tabla de contenidos, enlaces de navegación y perfil.
- `astro.config.mjs`: URL pública del sitio (`site`) e integraciones.
- `src/layouts/Layout.astro`: scripts de analítica (Umami / Rybbit). Sus identificadores son públicos, no secretos.

## Integración continua

- **Build and Check** (`.github/workflows/build.yml`): instala con `bun install --frozen-lockfile`
  y ejecuta `bun run check` y `bun run build`.
- **Code quality** (`.github/workflows/biome.yml`): `biome ci ./src`.

## Despliegue

`bun run build` produce un sitio estático en `dist/` que se puede servir desde cualquier hosting
estático (el repositorio incluye `vercel.json` para Vercel). Antes de desplegar en otro dominio,
actualizá `site` en `astro.config.mjs`.

## Créditos y licencia

Basado en [Fuwari](https://github.com/saicaca/fuwari) de saicaca, distribuido bajo licencia MIT
(ver [`LICENSE`](LICENSE)). La imagen del banner pertenece a su autor, acreditado en el sitio.
