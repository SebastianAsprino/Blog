---
title: "JobFilter: your daily job search, in one button"
published: 2026-12-07
description: "JobFilter searches eight Latin American job boards, drops the companies that keep recycling the same opening, and colors every posting by how well it fits your profile. Local, open source, no login."
image: "../images/jobfilter.png"
tags: [JobFilter, Bun, SvelteKit, Open Source]
category: "JobFilter"
draft: false
lang: "en"
translationKey: "jobfilter"
---

> *También disponible en [español](/posts/es/jobfilter/).*

Searching for a job by hand means repeating the same thing every day: typing "fullstack", "backend", "typescript"… into every job board, scrolling past postings you've already seen, and landing again and again on companies that publish the same opening every month without ever hiring anyone.

**JobFilter** does that part for you. You only decide where to apply.

::github{repo="SebastianAsprino/jobfilter"}

## What it does

With one button, JobFilter runs your keywords on eight job boards: GetOnBoard, Computrabajo (in 17 countries), LinkedIn Jobs, elempleo, PeakU, Hireline, Magneto365 and Talently. The first search pulls the last three months and takes a few minutes; after that it only fetches what's new and takes seconds.

Then it does three things with what it found:

- **It drops the companies that recycle openings.** If a company posts the same opening three or more times in three months, it disappears from your list, with the reason and the evidence in plain sight.
- **It colors every posting by your profile.** Green, orange or red depending on how much of what it asks for you have, and the list is sorted from best fit to worst.
- **It lets you decide.** Applied, Discard, Block company, allowlist, and bring back discarded postings. Whatever you apply to gets its own tab, with search and filters.

## The blocklist: what counts as "the same opening"

This was the most interesting part to solve. A company recycling an opening doesn't copy it verbatim: it changes the title, tweaks the text, or posts it on another board. Comparing titles isn't enough.

JobFilter measures how much text two descriptions share, in groups of three consecutive words (Jaccard index). Measured on real postings:

| Case | Shared text |
|---|---|
| Different openings from the same company | up to ~21% (they share the company blurb) |
| The same opening with tweaked text | ~70% |
| An exact copy with a different title | 100% |

The rules follow from that. On its own, the script treats two postings as the same if they have the same normalized title or descriptions at least 90% alike. When you press *Discard*, 60% is enough, because you're telling it they're the same even if the text changed.

A few details matter to stay fair:

- **One repost can be legitimate** (the person they hired didn't work out). With two postings, the opening stays in your list with a warning. The company is dropped at the third.
- **Postings less than seven days apart count as one**, like the same opening on two boards on the same day.
- **Confidential companies** ("Leading company in the sector") have no name to compare, so they're grouped by description. Between different confidential postings, the median shared text is 0.4%; repeated ones share between 78% and 100%.

## The heat map

Your profile lives in a `profile/` folder that never goes to git, with the technologies you have and the ones you don't. Every posting is compared against that list:

```text
fit = requested technologies you have / requested technologies recognized
```

Anything in the title counts double, since it's the core of the role. Generic technologies (SQL, Git, REST, CI/CD, HTML/CSS) are left out on purpose: almost every posting asks for them, and they made everything come out green. 75% or more is green, 40% to 75% orange, under 40% red.

You can generate the profile from your CV with any AI assistant; the repository includes a ready-made prompt for it. The app itself doesn't use AI.

## Local, no login

JobFilter runs on your machine and keeps everything in SQLite. **It never logs in to any platform**: no account, no account to get banned.

It's also careful: one request at a time per board, random pauses, incremental searches, and an automatic one-day pause (longer if it happens again) when a board answers with a block or a captcha. LinkedIn has its own brake: at least 30 minutes between runs, and each keyword at most once a week.

:::caution
Some platforms forbid scraping in their terms of use. JobFilter is meant for personal use: few requests, no login, and no redistribution of data.
:::

## Under the hood

It's a SvelteKit app on Bun (it runs on Node too), with Drizzle and SQLite. The server is organized in **vertical slices with CQRS**: every feature has its own folder, commands that change data are kept apart from queries that only read, and every job board is an adapter with its own tests against saved real responses.

## Where it's at

The project started in mid-October and is at **0.11**, with two contributors. The latest release added filters by work mode (remote, hybrid or on-site) and by fit, validates the profile on startup, and loads the list much faster: with 5,000 postings it went from ~1.2 s to ~10 ms, because the fit is now computed once per posting. The most recent addition is SonarQube analysis in CI.

## Try it

You need [Bun](https://bun.sh) 1.4 or later:

```bash
git clone https://github.com/SebastianAsprino/jobfilter.git
cd jobfilter
bun install
cp -r profile.example profile   # sample profile
bun run dev
```

Press **Buscar** (Search) and you're set. The JobFilter interface itself is in Spanish, since it targets Latin American job boards. If you'd like to contribute, the best way is to add a new job board: the repository has the guide and the status of each platform.
