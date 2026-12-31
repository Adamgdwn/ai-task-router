# Agent Inventory

Last Updated: 2026-12-30T07:23:41-06:00
Status: active
Owner: Technical Lead
Status Updated: 2026-12-30T07:23:41-06:00

This register lists autonomous agents the product operates. **There are none, by design.**

The local engine recommends a route. A person copies prompts and controls all work outside the router. The optional classifier performs a single bounded check on explicit submission. It cannot call tools or act on the result.

| Component | Autonomy | Provider | Owner | Status |
| --- | --- | --- | --- | --- |
| Quick task classifier | None | TypeSafe Jev 1.16.0 | Technical Lead | Local integration tested, hosted activation held |

Review the [model registry](model-registry.md), [prompt register](prompt-register.md), [permissions](tool-permission-matrix.md) and Help whenever requests, fields or provider use change. Reopen the autonomy and risk classification before adding account connections, scheduled work or external execution.
