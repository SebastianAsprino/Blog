---
title: "MoeLog 0.1: un proceso no puede avisar de su propia muerte"
published: 2026-12-14
description: "Lancé MoeLog 0.1, un rastreador de errores self-hosted para Bun y Node con un sidecar que sobrevive a tu app. Por qué lo hice, cómo funciona y qué todavía no hace."
image: "../images/moelog-0-1.png"
tags: [MoeLog, Bun, Node.js, Open Source, Self-hosted]
category: "MoeLog"
draft: false
lang: "es"
translationKey: "moelog-0-1"
---

> *Also available in [English](/posts/en/moelog-0-1/).*

El 12 de diciembre salió **MoeLog 0.1**, la primera versión de MoeLog que me animo a recomendarle a alguien que no conozco. El anuncio oficial, con todos los detalles técnicos, está en [el blog de MoeLog](https://moelog.moecorp.org/blog/moelog-01/). Acá quiero contar lo mismo desde el otro lado: por qué existe, qué idea lo sostiene y qué me dejó sacarlo.

::github{repo="Moe-Corp/MoeLog.js"}

## El problema que nadie puede ver desde adentro

MoeLog nace de una pregunta incómoda: **¿qué pasa cuando lo que te tenía que avisar que algo se rompió es justamente lo que se rompió?**

Casi todos los rastreadores de errores viven *dentro* del proceso que vigilan. Funciona bien para una excepción común, pero hay muertes que ese diseño no puede ver nunca:

- Un `SIGKILL` o el *OOM killer* del kernel no ejecutan tus handlers.
- Un *event loop* bloqueado no puede correr el código que avisaría que está bloqueado.
- Una app que nunca arrancó nunca cargó el SDK que te lo iba a contar.

No es un problema de calidad del SDK. Es un problema de **dónde** vive: un proceso no puede avisar de su propia muerte.

## La idea: separar al que muere del que avisa

MoeLog parte el trabajo en dos. El SDK, dentro de tu app, solo escribe en un socket local y se olvida. Un **proceso aparte**, el *sidecar*, guarda, reintenta y sube los eventos al servidor.

```mermaid
flowchart TB
    subgraph APP["Tu app · Bun o Node"]
        CODE["tu código"]
        SDK["SDK de MoeLog<br/>ring buffer + heartbeat"]
    end
    DISK[("marcador de crash<br/>en disco")]
    SIDE["sidecar<br/>un proceso aparte"]
    SRV["servidor MoeLog"]

    CODE -->|"error() log() event()"| SDK
    SDK -->|"unix socket · NDJSON"| SIDE
    SDK -.->|"se escribe mientras<br/>el proceso muere"| DISK
    DISK -.->|"se lee después de la muerte"| SIDE
    SIDE -->|"HTTPS, con cola y reintentos"| SRV

    style SIDE fill:#FFE700,color:#2D2A29
```

Cuando la app muere, el socket se corta. El sidecar lee los marcadores que el SDK dejó en disco y clasifica la muerte: si fue una excepción, una salida con error, un `SIGKILL`, un *event loop* trabado o una app que ni siquiera llegó a arrancar. Son siete formas de morir en total. Tres de ellas, las más traicioneras, ningún SDK que viva dentro del proceso puede reportarlas solo.

Dentro de la app cuesta casi nada. Con el servidor apagado, emitir cinco errores le costó a la app **0,62 ms**, y los cinco llegaron solos cuando el servidor volvió.

## Por qué otra herramienta de errores

Sentry, SigNoz y Datadog existen y son muy buenos. El problema no es que falten herramientas. Es que las que hay no caben donde más falta hacen:

- **El SDK pesa.** Y como pesa, se posterga su carga y se pierden justo los errores tempranos.
- **Auto-hospedarlas pide un equipo.** ClickHouse, Kafka y varios contenedores no entran en un VPS chico.
- **Se cobra por evento**, así que se muestrea agresivamente y se pierde justo la señal por la que se pagaba.

La tesis de MoeLog es que el valor está en el servidor y en el protocolo, no en el agente. Por eso el agente tiene que ser **barato, aburrido y portable**. La capa de Bun pesa 1,3 kB en gzip y la de Node 0,95 kB, sobre un núcleo de 4 kB, con cero dependencias de terceros en toda la cadena, y el CI rechaza cualquier pull request que se pase de su presupuesto de bytes. Del otro lado, el servidor (Elysia y SvelteKit) corre sobre Postgres o, para probarlo sin instalar nada, sobre SQLite con el mismo esquema.

La referencia que tengo en la cabeza es [Umami](https://umami.is/): lo que hizo con la analítica (un `git clone`, una base de datos y listo) es lo que quiero para los errores. Este mismo blog usa Umami self-hosted, así que sé lo cómodo que es.

## Lo que más tiempo llevó no fue el código

El SDK, el sidecar, el servidor y el dashboard funcionaban de punta a punta hace rato. Lo que faltaba era todo lo de alrededor: lo que permite que alguien que no soy yo confíe en un número de versión.

- **Una release es un pull request mergeado.** release-please mantiene abierto el PR de la próxima versión con su changelog. Mergearlo etiqueta, crea la release y publica los paquetes en npm.
- **No existe ningún token de npm.** npm confía directamente en el workflow de GitHub (*trusted publishing*), y cada paquete sale con una declaración de *provenance* que lo vincula al commit y al build que lo produjo.
- **El CI bloquea cada pull request** en los tres repositorios, incluido un arranque del servidor contra un Postgres vacío y otro contra uno ya migrado, que es lo que hace cada actualización.

Esa es la razón por la que esto es una 0.1 y no otra alpha.

## Probarlo

```ts
import { init, error } from '@moecorp/moelog-bun' // o '@moecorp/moelog-node'

init({ app: 'mi-api', release: '1.4.2', env: 'production' })

try {
  await cobrar()
} catch (e) {
  error(e, { route: '/checkout' })
}
```

El sidecar arranca solo la primera vez y se apaga 120 segundos después de que se va su último cliente. El servidor se levanta con Docker:

```bash
git clone https://github.com/Moe-Corp/MoeLog.server && cd MoeLog.server
export MOELOG_ADMIN_PASSWORD=…   # no te saltes esta línea
docker compose up -d
```

::github{repo="Moe-Corp/MoeLog.server"}

## Lo que la 0.1 todavía no es

Prefiero decirlo yo antes de que alguien lo descubra en producción:

- **Un solo usuario**, sin organizaciones ni proyectos.
- **La contraseña de admin por defecto es pública** (`moelog`). El servidor avisa en cada arranque hasta que se define `MOELOG_ADMIN_PASSWORD`.
- **Sin rate limiting** todavía, ni en la ingesta ni en el login. El HTTPS queda a cargo del proxy.
- **El protocolo (MLWP v1) no está congelado.** Una versión menor puede cambiarlo.
- **Sin SDK de navegador** por ahora. Es lo próximo: la 0.2 apunta a un SDK de como mucho 3 kB en gzip.

Los SDK son **Apache-2.0** y el servidor **AGPL-3.0**, sin CLA.

## Una canción por versión

A partir de ahora cada versión de MoeLog lleva el nombre de una canción. La primera se llama **Transcending Finality**, por [*Gion3*](https://www.youtube.com/watch?v=SXEIPwtzG5E) de HOYO-MiX, el tema del cierre de la primera parte de Honkai Impact 3rd. Me pareció justo: MoeLog existe para el momento que viene justo después de un final, cuando un proceso muere y algo tiene que seguir ahí para contarlo.

MoeLog es un proyecto de una sola persona compitiendo con herramientas que hicieron equipos enteros durante una década. Lo que lo diferencia no es el presupuesto: es que ve cosas que las otras no pueden ver. Si lo pruebas y te miente en algo, cuéntamelo en los [issues](https://github.com/Moe-Corp/MoeLog.js/issues) o en las [discusiones](https://github.com/Moe-Corp/MoeLog.js/discussions).
