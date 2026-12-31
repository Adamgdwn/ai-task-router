# Tool Permission Matrix

Last Updated: 2026-12-30T07:23:41-06:00
Status: active
Owner: Technical Lead
Status Updated: 2026-12-30T07:23:41-06:00

| Tool | Purpose | Allowed Actions | Prohibited Actions | Approval Required | Notes |
| --- | --- | --- | --- | --- | --- |
| Browser app / PWA | Recommend AI task routes from user-entered setup and task details; allow supported browsers to install the hosted app. | Read/write browser-local IndexedDB, optionally request classification through the same-origin endpoint, generate local route cards, prompt packages, exports, and route logs; serve web app manifest, branded PWA icons, and same-origin app-shell service-worker cache in production. | Direct calls from the browser to providers, account connections, credential storage, telemetry, hidden uploads, file indexing, local computer discovery, external actions. | User action for exports, saves, resets, feedback entry, and browser install. | The browser is the only user interface. It cannot check the user's computer, and after the 2026-07-26 desktop abandonment there is no surface that can. |
| Jev classification endpoint | Classify one short public description | Validate, reserve a daily slot, send that description to TypeSafe with three fixed questions, return labels or abstain | Credentials in the browser, attachments, storing task text, provider retries, executing a task or relaxing a permission | Operator enablement plus a separate user opt-in per submission | Default off. No production settings changed. |
