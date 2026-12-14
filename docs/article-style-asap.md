# ASAP article style

`ArticleStyle` is `"standard"` | `"asap"` (`src/lib/content-generation/article-length-policy.ts`). It is a **prompt budget**, not a separate optimizer pipeline. Standard is the default when storage is unset.

Legacy stored values `quick` → `asap` and `full` → `standard`.

## Caps (prompt-only)

| | Standard | ASAP |
|---|---|---|
| Article max words | 2000 (`ARTICLE_MAX_WORDS`) | 1200 ceiling (`ASAP_ARTICLE_MAX_CEILING`); min 350 |
| Existing body | Full 2000 cap | `clamp(existingWords * 0.75)` between 350 and 1200 |
| Blog checklist items | 5-6 (hard 6) | 2-3 (hard 3) |
| SAP checklist items | 6-7 (hard 7) | 3-4 (hard 4) |
| H3s per H2 | max 2 | max 1 |
| Tables | at most 2 | at most 1 |
| Paragraphs per H2 | 1-2 | 1 |
| Per-agent tokens (blueprint) | 800-1000 | 400-600 |

ASAP also injects `buildAsapToneBlock()` (`ASAP COPY (NON-NEGOTIABLE)`): no filler, no restating the thesis every section, max one H3 per H2, no "comprehensive" / "exhaustive" / "complete guide".

## Where it is stored

| Key | Scope |
| --- | --- |
| `optimization_mode_{siteId}` | Overview / optimizer (`getArticleStyle` / `saveArticleStyle`) |
| `generator_article_style` | Generator bulk headers (`GENERATOR_ARTICLE_STYLE_KEY`) |
| Site `optimizationOptions.articleStyle` | Overview workspace bar |

## How to pick it in the UI

**Overview Content → AISEO → Polish → Short** (`overview-bulk-action-clusters.ts`, submenu id `content-polish`):

1. Calls `onArticleStyleChange("asap")`.
2. On **Posts** and **SAP**, also `handleOptimizeAll({ articleStyle: "asap" })`.
3. On **Pages**, the Short item still appears (and saves the style) but does **not** run bulk optimize. Pages have no "Content" bulk action in that cluster.

The **Polish** flyout is not the optimizer pipeline step labeled `polish` (`content-optimizer-step-labels.ts`, progress 80). That step is a later rewrite pass in the content optimizer, independent of `ArticleStyle`.

Standard / ASAP pills also appear in bulk generator headers and `OptimizationSettingsPopover`. There is no separate "Standard" flyout under Polish.

## Tests

- `src/lib/content-generation/__tests__/article-length-policy-asap.test.ts`
- `src/lib/overview/__tests__/overview-bulk-polish-menu.test.ts` (Polish menu on Pages, Posts, and SAP)
