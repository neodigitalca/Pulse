# Property profile modal

Dashboard WordPress properties open a **centered modal** (`PropertyProfileDialog`) instead of an inline accordion. Entry: property list profile control (`CompactWordPressTile` → `openProfile(siteId, sectionId?)` in `WordPressFeature.tsx`).

## Layout

- Shell: `h-[85vh]` (`PROPERTY_PROFILE_DIALOG_CLASS`) so the nav does not resize the frame.
- Top pills: `WordPressPropertySectionPills` from `buildWordPressPropertySections({ shell: "modal", ... })`.
- Settings second row (`PROPERTY_SETTINGS_SUB_SECTIONS`): Profile, Access, Integrations, Editorial, Provisioning.

Changing `site.id` resets to section `overview` and settings `profile`.

## Section ids

`WordPressSiteAdminSectionId`: `overview`, `functions-updater`, `redirect-matcher`, `master-instructions`, `sitemaps`, `site-settings`, `wp-engine`, `ai-models`, `history`.

## Save

`WordPressFeature` persists the full list with `saveWordPressProperties(sortedSites)`:

```http
POST /api/manager-wordpress-properties/save
Content-Type: application/json

{ "sites": [ /* WordPressSite[] */ ], "openRouterApiKey": "", "openRouterModel": "" }
```

Client: `src/lib/manager-wordpress-properties-api.ts`. Related: `GET /load`, `GET /status`, `POST /sync-openrouter`. Generated endpoint stubs: [manager-wordpress-properties](api/manager-wordpress-properties/manager-wordpress-properties-save.md).

`openProfile` merges server GBP / WP Engine credentials before the dialog opens.

Row chrome (trash / power) sits beside the profile icon (`WordPressFeature` list row), not inside the modal.
