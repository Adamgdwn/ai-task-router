# 2026-07-03T11:49:34-06:00 - Architecture Overview

Last Updated: 2026-12-30T18:05:38-06:00

Document status: draft baseline

## Summary

AI Task Router is a local-first React/TypeScript web app.

Its core responsibility is to recommend the right AI helper, model tier, mode, or manual step for each stage of a user-entered task while respecting tool availability, source permissions, sensitivity, privacy posture, cost preference, energy preference, and quality needs.

The browser runs the recommendation engine. It cannot execute a route, change external records, connect user accounts or inspect files. The optional same-origin classifier handles only a public description with per-request consent. The server key stays out of the browser bundle.

## Website and Guide boundary

The static website build is generated from this checkout. A separate preview package exposes a React card and server-side decision functions. No auth, payment or endpoint implementation is shared. Course ownership and lesson availability are verified by OldSkoolAI, while tool plans, accepted levels of reasoning and route generation remain local. Only a reviewed public example can be submitted with per-check consent. The [v1 contract](2026-12-30%20-%20Your%20AI%20Guide%20Contract.md) and [release procedure](deployment-guide.md) define these separate artifacts.

## Components

Current MVP components:

- UI shell and screens for setup, task intake, route results, staged guidance, Decision Cards, prompt packages, route logs, and reference material
- domain types and runtime schemas
- editable default registries for models, sources, policies, and task templates
- deterministic hard gates
- route candidate generation
- weighted scoring engine
- route card generator
- prompt package generator
- local IndexedDB persistence
- Markdown, JSON, and CSV export/import utilities
- PWA web manifest, branded install icons, and a production-only service worker for the hosted/browser install path
- unit and end-to-end tests

## Data Flow

1. The quick form collects a description, tool selection, account tiers and privacy level. The advanced form allows explicit controls.
2. `taskIntent.ts` provides local classification. In an enabled build, a consenting user may also request `POST /api/classify`. The server validates the origin, length, consent, sensitivity and fields before reserving quota. The optional Jev call gets 3.5 seconds, the browser waits up to 4.5 seconds. Neither side retries. Ambiguity or failure uses local routing.
3. The browser accepts only known task labels and booleans. Evidence requirements are additive. Model permissions, sensitivity, sources, scoring and approval gates stay local.
4. The user can copy the first prompt or compare and save a route, log feedback and export artifacts. User records live in browser-local IndexedDB. The optional deployment keeps one daily aggregate counter in D1. See the [setup and rollback instructions](../README.md#optional-typesafe-jev-routing).

The hosted/browser build can be installed from supported browsers through the web app manifest and service worker. The
service worker caches same-origin app-shell assets only; it does not add provider calls, telemetry, local machine
inspection, file indexing, account connections, or background data collection. The app never inspects the user's machine.

## Dependencies

Browser and test dependencies:

- Vite
- React
- TypeScript
- Zod
- Dexie / IndexedDB
- Vitest
- Playwright
- Web App Manifest and Service Worker

Excluded from the default local router:

- provider SDKs
- external AI API access
- auth providers
- OAuth connectors
- cloud storage of user data
- vector databases
- background workers
- hosted multi-user infrastructure


- Use the uploaded coder build brief as the canonical product source until repo-local docs are expanded.
- Build directly in this repository unless the owner later chooses a nested app folder.
- Keep permission levels capped at local draft/export; there is no execute permission level.
- Treat route recommendations and prompt packages as local decision artifacts, not actions.
- Abandon the desktop track. The product is a web app that teaches lower-impact AI decisions, and nothing about that intention requires an installer. See [ADR-0002](decisions/adr-0002-abandon-desktop-track.md).
