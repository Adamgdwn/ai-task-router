# Model Registry

Last Updated: 2026-12-30T18:05:38-06:00
Status: active
Owner: Technical Lead
Status Updated: 2026-12-30T18:05:38-06:00

The default build uses local rules. Only the optional task classifier calls a provider. Labels shown in recommendations describe tools the user opens separately.

| Model | Purpose and controls | Source | Review |
| --- | --- | --- | --- |
| TypeSafe `jev-1.16.0` | Task class and two evidence indicators, one request per public opt-in. Local fallback if uncertain or unavailable. No tools, credentials or generated prompts in the task data. | `server/jev.ts`, [TypeSafe models](https://docs.typesafe.ai/models) | 2026-12-30, review before hosted enablement or a version change |
| Jev 1.16 Guide preview | Five bounded decisions, conservative abstention and no autonomous actions. Disabled in production. | `server/guideDecisions.ts` and [evaluation](2026-12-30%20-%20Guide%20Evaluation.md) | Verify quality, access and spend before activation. |

| Catalog | Source | Reviewed | Owner | What goes stale |
| --- | --- | --- | --- | --- |
| Everyday tools and pricing | `src/domain/defaults/everydayToolCatalog.ts` (`everydayToolCatalogReviewedAt`) | 2026-12-30 | Project Owner | Model names, tiers, and published per-token prices |
| API pricing | `src/domain/impact/impactEstimator.ts` (`impactCatalogReviewedAt`) | 2026-12-30 | Project Owner | Representative API rates and proxy assumptions |
| Energy anchors | `src/domain/impact/impactEstimator.ts` (`energySources`) | 2026-07-26 | Project Owner | Public energy figures and the anchors estimates scale from |
| Tool modes | `src/domain/routing/toolModeCatalog.ts` (`toolModeCatalogReviewedAt`) | 2026-12-30 | Project Owner | Which modes each tool offers and what they are called |

## Review Obligation

The app tells the user its catalog is stale once a reviewed date passes 90 days, so these dates are
user-visible rather than internal bookkeeping. The next review is due 2027-03-30 and is tracked as
R-009 in `docs/risks/risk-register.md`.

Move `everydayToolCatalogReviewedAt` and `impactCatalogReviewedAt` together. The freshness check
reports from whichever one lagged, so advancing a single date silently keeps the warning alive.

Pricing shown to users stays a published-list-price estimate. Live pricing fetches, live pricing
tables, and exact public savings claims are release-gated and are not part of a catalog refresh.
