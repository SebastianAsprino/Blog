---
title: "JobFilter: la búsqueda de empleo diaria, en un botón"
published: 2026-12-07
description: "JobFilter busca vacantes en ocho portales de Latinoamérica, saca de tu lista a las empresas que reciclan la misma oferta y pinta cada vacante según tu perfil. Local, open source y sin login."
image: "../images/jobfilter.png"
tags: [JobFilter, Bun, SvelteKit, Open Source]
category: "JobFilter"
draft: false
lang: "es"
translationKey: "jobfilter"
---

> *Also available in [English](/posts/en/jobfilter/).*

Buscar empleo a mano es repetir lo mismo todos los días: escribir "fullstack", "backend", "typescript"… en cada portal, revisar vacantes que ya viste y caer una y otra vez en las de empresas que publican la misma oferta cada mes sin contratar a nadie.

**JobFilter** hace esa parte por ti. Tú solo decides a cuáles aplicar.

::github{repo="SebastianAsprino/jobfilter"}

## Qué hace

Con un botón, JobFilter busca tus palabras clave en ocho portales: GetOnBoard, Computrabajo (en 17 países), LinkedIn Empleos, elempleo, PeakU, Hireline, Magneto365 y Talently. La primera búsqueda trae los últimos tres meses y tarda unos minutos; las siguientes solo traen lo nuevo y tardan segundos.

Después hace tres cosas con lo que encontró:

- **Saca a las empresas que reciclan vacantes.** Si una empresa publica la misma vacante tres o más veces en tres meses, desaparece de tu lista, con el motivo y la evidencia a la vista.
- **Pinta cada vacante según tu perfil.** Verde, naranja o rojo según qué parte de lo que pide tienes, y la lista se ordena de la más compatible a la menos.
- **Te deja decidir.** Apliqué, Descarto, Bloquear empresa, lista blanca y retomar descartadas. Lo que aplicas queda en su propia pestaña, con buscador y filtros.

## La lista negra: qué es "la misma vacante"

Esta fue la parte más interesante de resolver. Una empresa que recicla una oferta no la copia igual: cambia el título, retoca el texto o la sube a otro portal. Comparar títulos no alcanza.

JobFilter compara cuánto texto comparten las descripciones, en grupos de tres palabras seguidas (índice de Jaccard). Medido con vacantes reales:

| Caso | Texto compartido |
|---|---|
| Vacantes distintas de una misma empresa | hasta ~21% (comparten la presentación de la empresa) |
| La misma vacante con el texto retocado | ~70% |
| Copia exacta con otro título | 100% |

Con eso las reglas salen solas. El script considera que dos vacantes son la misma si tienen el mismo título normalizado o una descripción al menos 90% igual. Cuando tú aprietas *Descarto*, basta con 60%, porque le estás diciendo que es la misma aunque el texto cambie.

Algunos matices importan para no ser injusto:

- **Una republicación puede ser real** (la persona contratada no funcionó). Con dos publicaciones la vacante sigue en tu lista, solo con un aviso. La empresa cae a la tercera.
- **Publicaciones a menos de siete días cuentan como una sola**, por ejemplo la misma vacante en dos portales el mismo día.
- **Las empresas confidenciales** ("Importante empresa del sector") no tienen nombre que comparar, así que se agrupan por la descripción. Entre confidenciales distintas, la mediana de texto compartido es 0,4%; las repetidas comparten entre 78% y 100%.

## El mapa de calor

Tu perfil vive en una carpeta `profile/` que no se sube a git, con las tecnologías que tienes y las que no. Cada vacante se compara contra esa lista:

```text
encaje = tecnologías pedidas que tienes / tecnologías pedidas reconocidas
```

Lo que aparece en el título cuenta doble, porque es lo central del cargo. Las tecnologías genéricas (SQL, Git, REST, CI/CD, HTML/CSS) quedan fuera a propósito: las piden casi todas las vacantes y hacían que cualquier cosa saliera verde. 75% o más es verde, de 40% a 75% naranja y menos de 40% rojo.

El perfil se puede generar a partir de tu CV con cualquier asistente de IA; en el repositorio hay un prompt listo para eso. La app en sí no usa IA.

## Local y sin login

JobFilter corre en tu máquina y guarda todo en un SQLite. **Nunca inicia sesión en ninguna plataforma**: si no hay cuenta, no hay cuenta que bloquear.

Además va con cuidado: una petición a la vez por plataforma, pausas aleatorias, búsquedas incrementales y una pausa automática de un día (o más, si se repite) cuando un portal responde con un bloqueo o un captcha. LinkedIn tiene su propio freno: al menos 30 minutos entre corridas y cada palabra clave como mucho una vez por semana.

:::caution
Algunas plataformas prohíben el scraping en sus términos de uso. JobFilter está pensado para uso personal: pocas peticiones, sin iniciar sesión y sin redistribuir datos.
:::

## Por dentro

Es una app SvelteKit sobre Bun (también corre en Node), con Drizzle y SQLite. El servidor está organizado en **slices verticales con CQRS**: cada funcionalidad tiene su carpeta, los comandos que cambian datos están separados de las consultas que solo leen, y cada portal es un adapter con sus propios tests contra respuestas reales guardadas.

## En qué está

El proyecto arrancó a mediados de octubre y va por la **0.11**, con dos colaboradores. La última versión agregó filtros por modalidad (remoto, híbrido o presencial) y por encaje, valida el perfil al arrancar y carga la lista mucho más rápido: con 5.000 vacantes pasó de ~1,2 s a ~10 ms, porque el encaje ahora se calcula una vez por vacante. Lo último que entró fue el análisis de SonarQube en la CI.

## Probarlo

Necesitas [Bun](https://bun.sh) 1.4 o superior:

```bash
git clone https://github.com/SebastianAsprino/jobfilter.git
cd jobfilter
bun install
cp -r profile.example profile   # perfil de ejemplo
bun run dev
```

Presiona **Buscar** y listo. Si quieres contribuir, la mejor forma es integrar un portal nuevo: en el repositorio está la guía y el estado de cada plataforma.
