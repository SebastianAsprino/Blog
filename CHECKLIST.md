# Checklist: rama `feat/moelog-posts`

Cada punto se marcó después de verificarlo con `bun run build`, `bun run check` y `biome ci ./src`.

- [x] 0. Posts de MoeLog 0.1 en español e inglés, con hreflang (`translationKey`)
- [x] 0. Color del tema: amarillo de Moe Corp (`hue: 102`)
- [x] 1. Bun en vez de pnpm/Node: `bun.lock`, CI con `setup-bun`, Dependabot `bun`. Fuera: lockfile y config de pnpm, `.node-version`, `only-allow pnpm`, dos dependencias sin uso, READMEs traducidos de la plantilla, `CONTRIBUTING.md`, plantillas de issues/PR de Fuwari y los idiomas de la interfaz que no se usan (quedan es y en)
- [x] 2. Mermaid: bloques ```` ```mermaid ```` dibujados en el cliente, compatible con Swup y con el modo claro/oscuro. Usado en los dos posts de MoeLog
- [x] 3. "Sobre mí" propio, basado en el portafolio; sigue el crédito a Fuwari y ya no están las fuentes de imágenes
- [x] 4. Post de prueba eliminado
- [x] 5. Post de JobFilter en es/en, fechado 2026-12-07 (último commit: SonarQube en la CI, versión 0.11.0)
- [x] 6. Textos fijos en inglés pasados a i18n: título de "Sobre mí", pie de página, buscador y etiquetas de accesibilidad
- [x] 7. Los listados (inicio, archivo, categorías, etiquetas, RSS) muestran solo la versión en el idioma del sitio (hoy, inglés); la traducción conserva su página, sus hreflang y su navegación en su idioma
- [x] 8. Selector de idioma evaluado: no conviene ahora (ver abajo)
- [x] 9. Inglés como idioma principal y español como secundario: interfaz, listados, RSS y "About" en inglés; las versiones en español conservan su página y su hreflang

## 8. Selector de idioma

Un selector para todo el sitio implica:

- rutas `/en/` para inicio, archivo, "Sobre mí" y paginación;
- pasar el idioma de la página a unos 15 componentes, porque hoy `i18n()` lee un único `siteConfig.lang` en el build;
- categorías, etiquetas y RSS por idioma, y "Sobre mí" en dos versiones.

Eso aleja mucho el blog de Fuwari, complica traer mejoras de la plantilla y no compensa con dos posts bilingües. Lo que ya está cubre el SEO (hreflang, `lang` por página, Pagefind por idioma) y a los lectores (enlace a la otra versión en cada post).

Paso intermedio barato, si hace falta más adelante: un chip "ES · EN" junto a la fecha del post, generado a partir de `translationKey`, en lugar del enlace a mano al inicio del Markdown.
