---
title: "MoeLog 0.1: a process can't report its own death"
published: 2026-12-14
description: "I released MoeLog 0.1, self-hosted error tracking for Bun and Node with a sidecar that outlives your app. Why I built it, how it works, and what it doesn't do yet."
image: "../images/moelog-0-1.png"
tags: [MoeLog, Bun, Node.js, Open Source, Self-hosted]
category: "MoeLog"
draft: false
lang: "en"
translationKey: "moelog-0-1"
---

> *También disponible en [español](/posts/es/moelog-0-1/).*

On December 12 I released **MoeLog 0.1**, the first version of MoeLog I'm comfortable recommending to a stranger. The official announcement, with every technical detail, is on [the MoeLog blog](https://moelog.moecorp.org/blog/moelog-01/). Here I want to tell the same story from the other side: why it exists, the idea behind it, and what shipping it taught me.

::github{repo="Moe-Corp/MoeLog.js"}

## The problem nobody can see from the inside

MoeLog started from an uncomfortable question: **what happens when the thing that should tell you something broke is the thing that broke?**

Almost every error tracker lives *inside* the process it watches. That works for an ordinary exception, but there are deaths that design can never see:

- A `SIGKILL` or the kernel's OOM killer doesn't run your handlers.
- A blocked event loop can't run the code that would warn you it's blocked.
- An app that never started never loaded the SDK that would have told you.

It isn't about how good the SDK is. It's about **where** it lives: a process can't report its own death.

## The idea: split the one that dies from the one that reports

MoeLog splits the work in two. The SDK, inside your app, writes to a local socket and forgets. A **separate process**, the sidecar, persists events, retries, and uploads them to the server.

```mermaid
flowchart TB
    subgraph APP["Your app · Bun or Node"]
        CODE["your code"]
        SDK["MoeLog SDK<br/>ring buffer + heartbeat"]
    end
    DISK[("crash marker<br/>on disk")]
    SIDE["sidecar<br/>a separate process"]
    SRV["MoeLog server"]

    CODE -->|"error() log() event()"| SDK
    SDK -->|"unix socket · NDJSON"| SIDE
    SDK -.->|"written as the<br/>process dies"| DISK
    DISK -.->|"read after the death"| SIDE
    SIDE -->|"HTTPS, with queue and retries"| SRV

    style SIDE fill:#FFE700,color:#2D2A29
```

When the app dies, the socket drops. The sidecar reads the markers the SDK left on disk and classifies the death: an exception, a non-zero exit, a `SIGKILL`, a stuck event loop, or an app that never got to start. Seven ways to die in total. Three of them, the nastiest ones, no in-process SDK can report on its own.

Inside the app it costs almost nothing. With the server switched off, emitting five errors cost the app **0.62 ms**, and all five arrived on their own when the server came back.

## Why another error tracker

Sentry, SigNoz and Datadog exist, and they're very good. The problem isn't a lack of tools. It's that the ones we have don't fit where they're needed most:

- **The SDK is heavy.** So its loading gets deferred, and the earliest errors are exactly the ones you lose.
- **Self-hosting them takes a team.** ClickHouse, Kafka and a handful of containers don't fit on a small VPS.
- **You pay per event**, so you sample aggressively and drop the very signal you were paying for.

MoeLog's thesis is that the value lives in the server and the protocol, not in the agent. So the agent has to be **cheap, boring and portable**. The Bun layer is 1.3 kB gzipped and the Node layer 0.95 kB, on top of a 4 kB core, with zero third-party dependencies in the whole chain, and CI rejects any pull request that goes over its byte budget. On the other end, the server (Elysia and SvelteKit) runs on Postgres or, to try it without installing anything, on SQLite with the same schema.

The model I keep in mind is [Umami](https://umami.is/): what it did for analytics (a `git clone`, a database, done) is what I want for errors. This very blog runs on self-hosted Umami, so I know how pleasant that is.

## The slow part wasn't the code

The SDK, the sidecar, the server and the dashboard had worked end to end for a while. What was missing was everything around them: the part that lets someone who isn't me trust a version number.

- **A release is a merged pull request.** release-please keeps the next version's PR open with its changelog. Merging it tags the version, creates the GitHub release and publishes the packages to npm.
- **No npm token exists.** npm trusts the GitHub workflow directly (trusted publishing), and every package ships with a provenance statement linking it to the commit and build that produced it.
- **CI blocks every pull request** in all three repositories, including booting the server against an empty Postgres and again against a migrated one, which is what every upgrade does.

That's why this is 0.1 and not another alpha.

## Try it

```ts
import { init, error } from '@moecorp/moelog-bun' // or '@moecorp/moelog-node'

init({ app: 'my-api', release: '1.4.2', env: 'production' })

try {
  await charge()
} catch (e) {
  error(e, { route: '/checkout' })
}
```

The sidecar starts itself the first time and shuts down 120 seconds after its last client leaves. The server comes up with Docker:

```bash
git clone https://github.com/Moe-Corp/MoeLog.server && cd MoeLog.server
export MOELOG_ADMIN_PASSWORD=…   # do not skip this one
docker compose up -d
```

::github{repo="Moe-Corp/MoeLog.server"}

## What 0.1 is not

I'd rather say it myself than have someone find out in production:

- **One user**, no organizations or projects.
- **The default admin password is public** (`moelog`). The server warns about it on every boot until you set `MOELOG_ADMIN_PASSWORD`.
- **No rate limiting** yet, on ingest or login. HTTPS is up to your proxy.
- **The wire protocol (MLWP v1) isn't frozen.** A minor release can change it.
- **No browser SDK** for now. That's next: 0.2 targets a browser SDK of at most 3 kB gzipped.

The SDKs are **Apache-2.0** and the server is **AGPL-3.0**, with no CLA.

## One song per release

From now on, every MoeLog release is named after a song. The first is **Transcending Finality**, after [*Gion3*](https://www.youtube.com/watch?v=SXEIPwtzG5E) by HOYO-MiX, the theme from the close of the first part of Honkai Impact 3rd. It felt right: MoeLog exists for the moment right after an ending, when a process dies and something has to still be there to say so.

MoeLog is a one-person project up against tools built by whole teams over a decade. What sets it apart isn't the budget; it's that it sees things the others can't. If you try it and it lies to you about something, tell me in the [issues](https://github.com/Moe-Corp/MoeLog.js/issues) or the [discussions](https://github.com/Moe-Corp/MoeLog.js/discussions).
