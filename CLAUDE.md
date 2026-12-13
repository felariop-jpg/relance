# Relance — project rules

Open-source follow-up drafting tool. Static site; drafts personalized follow-up
emails with Claude; the user sends them themselves. The primary users are non-technical
and work in French and English. Anything that would intimidate a non-technical
person is a bug. Nothing in code, UI, defaults or sample data may be specific to
any one company, industry or country. Contact types stay generic: client,
prospect, lead.

## Hard constraints (never violate)

1. **No backend.** Static site only. No server, database, accounts or hosting
   costs. Deployable to GitHub Pages as a plain build artifact.
2. **Never send email.** No send capability, SMTP, or mail API, not behind a
   flag, not in dev. The app produces drafts; the user sends them. The README
   states this as a design decision. Opening a draft as a new message in the
   user's own email (a `mailto:` or webmail compose link that the user clicks)
   is not sending: it lives only in `src/export/compose.ts`, which a guard test
   keeps free of network calls and of any host but Gmail's and Outlook's.
3. **Contact data stays local.** All data lives in the browser's IndexedDB (Dexie).
   The only outbound network call in the whole app is to the Anthropic API, and
   it carries only the redacted subset below. The production build ships a
   Content-Security-Policy whose `connect-src` is `'self' https://api.anthropic.com`,
   so the browser itself enforces this.
4. **No build step for the user.** They visit a URL. Their only setup is pasting
   an API key once.
5. **Every user-facing string is translatable.** EN and FR from day one via
   react-i18next. No hardcoded strings in components. `src/i18n/i18n.test.ts`
   checks key parity and scans components for literal JSX text.

## Privacy model

- Contacts may concern people in sensitive situations. Treat all contact data as
  sensitive.
- `redactForApi(contact, settings)` in `src/ai/redact.ts` is the **only** path from
  contact data to the API payload.
- **Allowlist, not blocklist.** `API_FIELDS` in `src/db/schema.ts` lists the only
  fields that may be sent:
  `firstName, company, country, language, contactType, serviceHistory, notes, whereMet`
  (`whereMet` added deliberately for the post-event email).
- These never leave the browser: `lastName, email, phone`, any field in
  `settings.withheldFields`, and any field added to the schema in future unless
  it is explicitly added to `API_FIELDS`. New fields default to withheld.
- `settings.withheldFields` is **global** (a checkbox per API field in Settings).
  No per-contact field marking.
- The `notes` checkbox carries a visible warning: withholding notes means drafts
  cannot reference anything specific about the contact.
- When notes are unavailable (withheld **or** empty), the model must set
  `personalizationUsed` to a plain statement of that fact, and the Review card
  shows it as a **warning badge**, not normal text.
- The model writes placeholders (`{{lastName}}`, `{{email}}`, `{{signature}}`,
  `{{calendlyLink}}`, ...). Real values are substituted locally after the
  response arrives.
- Unit tests must prove excluded fields cannot appear in the payload.
- **AI column matching never sees contact data.** For each column it gets only the
  heading and a value *shape* computed locally ("email-like", "short text (avg 12
  chars)", "empty"), never a cell value, through `buildMappingRequest` in
  `src/ai/mapColumns.ts` (an allowlist, tested with sentinel cells). Contact ID is
  never offered as a field. No feature may send row-level contact data for import.
- PRIVACY.md explains this in plain language; Settings shows a two-sentence version.

## Language resolution

Per contact, first match wins (`resolveLanguage` in `src/lib/language.ts`):

1. `contact.language` if set explicitly (`null` means "automatic").
2. `settings.countryLanguageOverrides[contact.country]` — user-editable map,
   empty by default, edited in Settings.
3. Built-in country default: **only FR and MC → fr**. Every other country has no
   built-in default. Do not add more (CA, CH, BE, LU are multilingual; defaults
   there would encode one user's situation).
4. `settings.defaultLanguage` (default `'en'`).

`language` is a mappable column in the CSV import mapper.

## Stack

Vite + React 18 + TypeScript, Tailwind v4, Dexie (+ dexie-react-hooks), PapaParse,
@anthropic-ai/sdk (`dangerouslyAllowBrowser`), react-i18next, zod, Vitest,
fflate (zip). No state library, no component library, no router library.

Model: `claude-sonnet-5`, one exported constant (`MODEL` in `src/ai/model.ts`).
README notes that swapping models is a one-line change.

## Generation rules (shared prompt context)

- Write in the contact's language; never mix languages in one email.
- Under 150 words, short paragraphs.
- Open with something specific from the notes. If notes are empty or withheld,
  say so in `personalizationUsed` rather than inventing a detail.
- Never invent facts, shared history, statistics or names. State only facts written
  in notes or serviceHistory; reword but never add motive, cause, feeling, outcome,
  circumstance or context. `personalizationUsed` quotes, exactly and in double
  quotes, every source phrase used. The snapshot's "Source check" verifies each
  quote exists in the contact's data; fixture fx-11 is bait for embellishment.
- No stated or implied claim that a fact caused, changed or will change the
  contact's plans, priorities, situation, work or circumstances, hedged or not.
  Mild remarks about a fact's ordinary character ("that must be a busy time") are
  allowed: cold drafts fail the tool's purpose. The prompt shows the line with
  permitted/forbidden examples in EN and FR. The snapshot separates "Inferred
  consequences" (should be 0) from "Mild acknowledgements" (reported only).
- Feelings recorded in notes guide tone and subject only; never stated back,
  paraphrased or alluded to. Snapshot checks "Hedged guesses" and "Feelings
  stated back" measure both.
- No pressure, no artificial urgency, no "just following up" / "circling back" /
  "I wanted to reach out".
- End with a low-commitment invitation, not a meeting request.
- **Agreement for the sender** comes from `settings.senderGender`
  (unspecified | feminine | masculine; default unspecified), sent only with drafts
  in a gendered language (`GENDERED_LANGUAGES`: fr, es, it, pt). Unspecified = wording that needs no agreement. Dual forms like « ravi(e) »
  make a reply malformed (retried once); the snapshot counts them.
- The model gets `today` (YYYY-MM-DD). All relative time references are worked out
  from it; no year number unless the year is in the contact's data; no "last
  year"/"this year" without a dated fact to anchor it. The snapshot uses a pinned
  date, recorded in its header.
- Strict JSON `{subject, body, language, personalizationUsed}`, zod-validated.

## Batch generation is per-card fault tolerant (build in Phase 3, not later)

- If draft 14 of 30 fails, the batch continues; that card shows an error state
  with the reason and a retry button; no other drafts are lost or rolled back.
- Each draft is written to Dexie independently as it completes.
- Handle at minimum: network failure, 401 bad key, 429 rate limit, malformed JSON
  after the one retry. 429 backs off and retries automatically before surfacing.
- A 401 should stop starting new requests (every one would fail) and point the
  user to the API key setting; already-finished drafts stay.

## Phases (stop after each for owner review)

1. Scaffold, Dexie schema, Contacts screen, CSV import with column mapper,
   sample data, i18n wiring. No AI, no export.
2. Templates with placeholder substitution; .eml export from a static template.
   Useful without an API key.
3. Generation layer: redactForApi + tests, Anthropic call, zod, shared prompt,
   per-card fault tolerance, one template end to end.
4. Review screen: inline editing, regeneration with instructions, batch ops.
5. Schedule rules and Due Now screen.
6. Settings (incl. withheldFields, defaultLanguage, country override editor),
   template editor, French UI, first-run flow, JSON backup/restore.
7. Docs, GitHub Pages workflow, polish of empty/loading/error states.

## Working rules

- Six screens only (Overview, Contacts, Templates, Due now, Review, Settings) plus
  first-run flow. (Was four; Overview and then Templates added at the owner's
  request, see "Look and navigation" and "Templates tab" below.)
  The public website pages (home, how it works, privacy, guide, about) are separate
  from the app; see "Redesign" below.
- Schedule rules are `{ month, minGapDays }`. No cron parser.
- User-facing docs: plain language, no jargon, no "simply", no assumed context.
- Run `npm test` and `npm run build` before calling a phase done.

## Decisions log (small calls made where the spec was silent)

- **Contact.language is nullable.** `null` = automatic, resolved at use time, so
  changing settings later re-routes every automatic contact. The table shows
  "Automatic (English)" so the effective language is always visible.
- **Hash navigation** (`#/contacts`) instead of paths, so GitHub Pages never
  404s on refresh. Vite `base: './'` so the build works under any sub-path.
- **CSV import**
  - Column names are never assumed. The mapper *suggests* a field from common EN/FR
    header names; the user confirms or changes every column before import.
  - "First row contains column names" is a checkbox, on by default.
  - Extra target "Full name (split into first and last)": splits at the first space.
  - Delimiter auto-detected (Excel in French locales exports `;`).
  - Encoding: UTF-8, falling back to Windows-1252, so accented names from older
    Excel exports are not garbled.
  - Rows without a first name are skipped and counted in the result.
  - Duplicates: a row **without a Contact ID** whose email matches an existing
    contact (case-insensitive) is skipped and counted, never merged or
    overwritten. Rows without an email are always added.
  - **Contact ID** (`externalId`, never sent to the AI) makes re-import an update:
    same ID (case-insensitive) → update; new ID whose email belongs to a contact
    with no ID → link and update; email belongs to a contact with another ID, or
    the ID repeats within the file → skipped as duplicate. Updates write only
    non-empty cells, keep the later last-contacted date, and keep the stored type
    when the row's type is only the default (no type column, blank or
    unrecognised cell). Matched rows with nothing new count as
    "already up to date". "Export contacts (CSV)" writes headings that map
    automatically on re-import (fixed English, like the sample CSV).
  - Country accepts ISO-2 codes or English/French country names; unrecognised
    values are left blank and counted.
  - Dates: ISO or day/month/year. Month-first is used only when a value in
    the column proves it (second number > 12). Invalid dates → blank.
  - Contact type: recognised values mapped; anything else gets the "type for
    rows without one" choice on the mapping screen (default: client).
  - Choosing an .xlsx file shows a friendly "save as CSV first" message.
- **Sample data** is fictional: made-up people and companies, `example.com`/
  `example.org` addresses, no industry-specific content. "Load sample contacts"
  imports it directly (duplicate check makes it safe to click twice).
- **Sample dates are relative** (`src/lib/sample.ts`): last-contacted dates are days
  before today and years in the text are "last year"/"two years ago" numbers, worked
  out at load time; four contacts are never contacted. Their notes, work done, where
  met and left open are in the interface language at load time (EN or FR); loaded
  contacts are the user's data and aren't rewritten when the language changes later.
  Demo drafts' "used" line follows the interface language even after a switch
  (`demoUsedIn`, display only). The example CSV download is
  generated from the same rows (UTF-8 with BOM, for Excel). No year is hardcoded in
  anything a user sees; examples like the "where you met" hint use a recent month.
- **Fixture dates are relative to the snapshot date** (`{year-2}`, `{date-30}`,
  `{date-17:fr}` in fixtures/contacts.json, resolved by `scripts/fixture-dates.ts`).
  With the pinned date they resolve to exactly the old values, so snapshots stay
  comparable.
- **Deleting a contact also deletes its drafts**, and both go to "Recently deleted"
  (see Multi-tab rules).
- **Bulk actions act on the selected rows that are currently visible**; changing
  the search or filter narrows the selection.
- **Inline editing**: type, language and last-contacted are edited in the table;
  everything else in the contact form.
- **Unsaved form changes** ask "Discard changes?" before closing.
- **"Save and add another"** (Add contact only) saves, clears every field, keeps the
  dialog open with "<name> is saved", and puts the cursor back in First name. It is a
  plain button, so Enter in a field still means Save (and close).
- **Dialogs start in the field marked `data-autofocus`**, focused by `Modal` right
  after `showModal()`. React's `autoFocus` runs before the dialog is shown and
  silently lost to the close button, so the Add contact form used to open with the
  cursor on ✕.
- **UI language** starts from the browser language (fr* → French, else English)
  and is stored in settings. A small EN/FR switch sits in the header.
- **Persistent storage** is requested once, after the first contacts are added
  (so the browser is less likely to clear them). Never before a user action.
- **Placeholder screens**: Due now, Review and Settings exist in the nav from
  Phase 1 with a translated "not built yet" note, so the layout doesn't shift later.
- **Country list** is the explicit ISO 3166-1 alpha-2 list (+ XK) in
  `src/lib/country.ts`, not derived from Intl (which also accepts legacy codes
  like FX and UK). Names come from Intl in the UI language.
- **Automatic language** shows as "French (auto)" in the table and
  "Automatic (currently French)" in the form.
- **Inline date edit** saves on Enter or blur only, never per keystroke (browsers
  fire change events with half-typed years like 0002). Dates before 1900 are
  rejected, inline and in the form.
- **Bulk actions sit in the search/filter row** so selecting a row never
  shifts the table.
- **Backdrop click, Escape and ✕ all close dialogs**; the contact form asks
  before discarding unsaved changes.
- **Inline help** (`HelpTip`): a 24 px "?" button next to "Left open" (contact form),
  "What the AI sees" (Settings), the Language column header ("(auto)") and "Mark …
  as contacted today" (export). One or two sentences each (`help.*` keys) that add
  to the visible hint rather than repeat it. Uses the browser's popover (top layer,
  so never clipped inside a scrolling dialog; Escape and clicking elsewhere close it,
  and Escape inside a dialog closes only the popover). Without popover support it
  falls back to an inline toggle. The button sits outside the `<label>`, so it isn't
  read as part of the field's name.
- **Layout width** is `max-w-screen-2xl` so the dense table fits on a laptop.
  Narrower screens scroll the table horizontally.
- **Scroll containers are `relative`** (contacts table, column mapper): an absolutely
  positioned child (the table's sr-only "Actions" header) otherwise escapes
  `overflow-x-auto` and widens the whole page, which pushed the header's EN/FR switch
  and "Add contact" off-screen between about 820 and 1100 px.
- **The nav wraps** onto a second line on narrow screens instead of scrolling
  sideways, so every item stays visible.
- **Wide selects get `max-w-full`**: country names like « Géorgie du Sud-et-les Îles
  Sandwich du Sud » otherwise size the picker wider than a phone.

### Phase 2 decisions
- **Draft lifecycle** adds `pending` and `failed` to the four review statuses, so a
  card can exist while it is being written or after it failed. Drafts also carry
  `source` (ai / demo / template), `notesAvailable`, `payloadJson`, `usage`,
  `costEur`, `error`, `instruction`, `exportedAt`, `updatedAt`.
- **Templates** gain `appliesTo` (contact types; empty = everyone) so
  "Re-engagement" targets prospects, "Post-event" leads and prospects, etc.
- **Built-ins are seeded once** (`settings.templatesSeeded`), so a user who
  deletes one doesn't get it back on reload. Settings will offer "restore
  built-in templates".
- **French template wording is gender-neutral** for both sender and recipient
  ("je reprendrais volontiers" rather than "je serais heureux").
- **`{{signature}}` falls back to the sender name** when no signature is set.
- **A line whose placeholders are all empty is removed** (e.g. the booking-link
  line when there is no Calendly link). Unknown placeholders are left visible
  and flagged on the card.
- **Export can mark contacts as contacted today**, **unticked by default**
  (changed after deploy): a wrong date silently hides people from Due now, and
  drafts are often sent days after export. The help line says when to tick it. Exported drafts keep their status and show
  "Exported <date>".
- **.eml has no From or Date header** and sets `X-Unsent: 1`, so Outlook opens it
  as an editable new message from the user's own account.
- **Brevo CSV columns**: EMAIL, FIRSTNAME, LASTNAME, SUBJECT, BODY.
- **Backup** excludes the API key. Restore "merge" keeps current settings and adds
  missing records (newest `updatedAt` wins; same email under another id is
  skipped). "Replace" swaps everything but keeps the API key. Both are undoable.
- **Backup reminder** shows on Contacts above 50 contacts with no backup in 30
  days; "Remind me in a week" snoozes 7 days.
- **Undo window** is 10 s; deleted rows live only in the toast's closure.
  Toasts sit above the Review screen's bottom export bar.

### Phase 3 decisions
- **Structured output via a forced tool** (`save_draft`, `tool_choice`), then zod.
  A reply in the wrong language counts as malformed (retried once).
- **SDK retries off** (`maxRetries: 0`); the engine owns retries so they are
  tested. 429/529/5xx: up to 4 automatic retries, Retry-After honoured, else
  2 s → 4 s → 8 s → 16 s (+ jitter), capped at 30 s.
- **Network failures** (timeout, reset, dropped connection, DNS; any error with
  no HTTP status) are retried up to 3 times, about 2 s → 4 s → 8 s, before the card
  fails. The SDK's timeout is a plain `Error("Request timed out.")`, so the classifier
  matches the message and `cause.code`, not the class name.
- **Offline pauses the batch.** If `navigator.onLine` is false, queued drafts
  don't start and in-flight ones wait for the `online` event without using up
  retries; the batch banner says so. A rejected key still stops the batch.
- **Concurrency 3.** A 401/403 stops further calls in the batch; remaining cards
  are marked "key not accepted" with Retry. A 400 about credit → "billing".
- **SDK is lazy-loaded** on first generation, so it never slows the first page.
- **The sender's own details are never sent**: signature, Calendly link and
  sender name are placeholders filled locally, like the recipient's surname.
- **`personalizationUsed` is written in the UI language** (`reportLanguage`),
  because it's for the user, not the recipient.
- **Payload panel** stores the exact request (`payloadJson`). The on-screen view
  expands the message's JSON text and puts the message first for readability;
  Copy gives the exact bytes sent. Failed calls that reached the API still show
  their payload (it was sent); cards stopped before any call show none.
- **Pricing** (corrected after deploy): published USD rates in
  `USD_PER_MILLION_INPUT_TOKENS` / `USD_PER_MILLION_OUTPUT_TOKENS` (Sonnet 5:
  $2 / $10), one separate `EUR_PER_USD` (0.86, set 2026-09-28) for display.
  `EST_TOKENS_PER_DRAFT` 2200 in / 300 out, from the first real drafts. Settings
  says costs are estimates converted at a fixed rate and links to Anthropic's
  pricing. Malformed replies' tokens count toward the real cost.
- **Demo mode** is simply "no API key". Demo drafts are marked `source: 'demo'`,
  labelled "Example" on the card, free, and use a 0.35–0.85 s delay. Sample
  contacts get note-based openings; anyone else gets a generic opening with a
  warning badge ("demo mode: notes not used").
- **API key check** uses the free models-list endpoint, never a generation.
- **Voice samples** go in the payload only when present; the Settings hint will
  ask users to remove names and private details before pasting.
- **Docs links** point to the guides built into the site (`docUrl()`), never to GitHub.

### Phase 4 decisions
- **"Rewrite"**, not "Regenerate", in the UI (plainer). `r` rewrites at once
  with no instruction; the instruction box is one click away. Every rewrite is
  undoable from its toast (previous text and metadata kept in memory).
- **Bulk actions act on the drafts in the current filter** (no per-card
  checkboxes, which are fiddly on a phone): approve all, try failed again,
  remove all.
- **Approving from "To review" makes the next card active** (inbox style).
- **Undoing an approval returns the draft to "New"** (`generated`); the
  "Edited" marker isn't restored. Minor, and keeps the model simple.
- **Contacts on phones**: a stacked list below 768 px (tap to edit, checkbox to
  select). Inline table editing is desktop-only.

### Phase 5 decisions
- **Built-in schedules** (revised after deploy): Spring check-in April / 90 days /
  clients; Late-summer planning **August** / 60 days / clients + prospects; Holiday
  greeting **November** / 0 days / everyone; Re-engagement February / 180 days /
  prospects; Post-event: no schedule (manual only). They are a starting point,
  not advice: docs/templates.md tells users to set their own. The v3 schema
  upgrade moves unchanged built-ins from Sep/Dec to Aug/Nov; edited ones are kept.
- **Due only in the rule's month.** Nothing carries over from last month; the
  "Coming up" list shows what the next scheduled templates will catch.
- **Everyone due is pre-ticked**; untick to leave someone out.
- **An open draft blocks a second one** for the same contact and template family
  (open = not exported and not skipped). Exporting or skipping frees it.
- **Days are whole calendar days** in the user's time zone.
- **Manual mode** reuses the Write emails dialog (any template, any contacts).
- **When nobody is due**, Due now leads with the next batch ("Next: … in November,
  12 contacts, as things stand" + its rule), then the full Coming up list, then
  "Choose contacts yourself" with a primary button. The reason (no template this
  month / everyone recent or missing a detail) is a plain line, not a heading. The
  headline is the soonest batch that will include someone, else the soonest.
- **Coming up counts use the same checks as Due now** (type, gap, and the template's
  required details), evaluated on the 1st of that month; a test checks all twelve
  months against the sample contacts.

### Phase 6 decisions
- **Settings is one long page with a jump list**, not tabs: easier to scan and
  to find with the browser's search.
- **Settings fields save themselves** ~0.4 s after typing stops (and on blur);
  there is no Save button to forget.
- **Privacy checkboxes are phrased as "sent"** (ticked = sent) so the default,
  all ticked, reads naturally. Unticking notes turns its warning bold.
- **Country overrides** are a small list with add/remove; FR and MC stay
  built-in (shown as a note), and an override can change them.
- **Voice samples** are capped by the textarea itself (maxLength 2000); the
  counter turns amber at the limit.
- **Voice comparison** (Settings → Your writing style): one contact, one template,
  written twice in parallel with the same request except `voiceSamples`. Not saved
  as drafts (it's a demonstration, not something to send), so there is no payload
  panel for it; both calls go through `buildRequest`/`redactForApi` like any draft.
  Estimate + confirmation first; both costs go into the running total, failures
  included. Unavailable, with the reason shown, without saved samples, without an
  API key (demo drafts ignore samples), or without contacts. Defaults to the first
  contact with notes.
- **Templates**: either language version may be omitted; drafts for the missing
  language fall back to the other version (the write dialog says so). Custom
  families get `custom-<id>`. Built-ins stay `isBuiltIn` even when edited, so
  "restore" never duplicates them.
- **Delete everything** deletes the IndexedDB database outright (including the
  API key) and reloads. The confirmation word follows the interface language.
- **First run** stores the key typed there; "Skip the introduction" on every step.
- **Language names**: pickers use endonyms (English / Français, never
  translated); sentences use `languagesInline` ("anglais" in French text).
- **Guided tour** (`src/tour/`, hand-written, no dependency): a highlight ring and a
  non-modal card (`role="dialog"`, `aria-modal="false"`); the page underneath stays
  fully usable. Steps follow the workflow: [sample contacts, only if there are none] →
  contacts (notes) → Due now (schedule + Coming up) → generating → the review card →
  export: seven numbered steps (Overview first), eight with the sample offer. The review
  step shows its two parts in turn (the "Used" line, then the payload panel), and each
  part has its own number (`stepPosition`), so "Step n of total" never repeats.
  - Example drafts use the template due this month, else the next batch Due now
    headlines (`pickTourExamples`), so a December tour doesn't write spring check-ins.
  - Starts once by itself after the welcome is **completed**; "Skip the introduction"
    doesn't queue it. `settings.tourState` remembers skipped/finished, so it never
    auto-starts again. "Show me around" in the header's ? menu always restarts it.
  - With no drafts, the generating step offers "Write 3 example drafts": the demo
    writer, forced even when an API key is set (`forceDemo`), so the tour never spends
    or sends anything. Sample contacts are used first. They are ordinary drafts
    labelled Example.
  - **Clearing the tour's leftovers** is the header's "Clear sample contacts" (see
    "Clearing sample data"). The Contacts banner that used to offer it was removed in
    the polish sweep: with the header strip and the example-drafts banner it made
    three stacked banners on phones. Clearing deletes the samples (recognised by the
    bundled addresses) with all their drafts and the tour's other examples
    (`settings.tourExampleIds`), bypasses Recently deleted (made-up data), and its
    Undo re-adds only what is missing. The user's own contacts and drafts are never
    touched.
  - Keys: Escape skips (unless a dialog or popover is open, which gets it first);
    → or Enter moves on and ← goes back, only while focus is on the card or nowhere,
    never while typing in a field. Focus moves to the step's heading and returns to
    where it was when the tour ends. The last step has Finish instead of Skip.
  - The card sits beside narrow targets and below/above wide ones, so it never covers
    what it explains; on phones it is a bottom sheet.
- - **Testing** must use its own origin (e.g. `vite preview --port 4174`) when the
  owner may have the app open: same-origin tabs share one IndexedDB.

### Phase 7 decisions
- **Docs are bilingual**: every user-facing guide has an `.fr.md` twin; the
  developer sections stay English only.
- **Screenshots are real** (production build on an isolated port). Third-party
  screens (Outlook, Anthropic Console) are TODO placeholders for the owner.
- **.eml guidance is honest about clients**: classic Outlook for Windows opens
  it as a new message; Apple Mail needs "Send Again"; Thunderbird "Edit as New".
- **Licence holder** is "The Relance contributors" (MIT, 2026).
- **Deploy**: GitHub Pages via Actions from `main`; Node 22 in CI.
- **Contact data first** in the prompt JSON so the payload panel leads with it.
- **Tab counters**: Review = drafts not yet approved or skipped; Due now =
  people due and not already drafted.

### Multi-tab rules (after the Phase 6 data-loss investigation)
- **Never read a collection or record into memory, change it, and write it back
  whole.** Write only the fields that changed (`changedFields`, field-scoped
  `updateContact`), or change lists and maps inside a transaction on the latest row
  (`modifySettings`, Dexie `modify`).
- **Deletes are recoverable from any tab**: contacts and their drafts go to the
  `trash` table (schema v2) in the same transaction, kept 30 days (`purgeTrash` at
  start-up). Undo = restore from trash; restore only adds missing records.
- **Undo of a restore is a record-level inverse** (`undoRestore`): it never clears a
  table, so records another tab created meanwhile survive.
- **Live sync between tabs** is Dexie 4's built-in BroadcastChannel propagation.
  `OtherTabsNotice` tells the user when another tab is open.
- Any new write path needs a case in `src/db/multitab.test.ts`.

### Export decisions (after deploy)
- **Plain-text fallback export**: one `.txt` per approved draft in a zip, named
  after the contact, address and subject on top, UTF-8 with BOM and CRLF.
- **.eml is unverified in Outlook**; docs/eml-compatibility.md holds the manual
  checklist and what to change in `buildEml` for each failure. Users are told
  to "Extract All" on Windows before opening.

### Mark as sent (after deploy)
- **"Last contacted" moves when the user marks a draft as sent** (Review → "Exported,
  not sent"), with a date that defaults to today. The export checkbox remains but
  its help points to Mark as sent.
- **A later last-contacted date is kept** (marking as sent never moves it back);
  `sentAt` is still recorded.
- **An exported draft blocks a second one until it is marked as sent or skipped.**
  Skipping still frees it. Drafts exported before v8 start as "not sent", so they
  show up in the new tab once; Mark as sent or Skip clears them.
- **Undo is field-level**: it restores `sentAt` and the previous date only where
  they still hold the value Mark as sent wrote.
- **A sent draft is never exported again** (`exportableItems`); exported but unsent
  drafts still can be (a lost file). Undoing Mark as sent makes it exportable again.

### Snapshot decision (after deploy)
- `fixtures/drafts-snapshot.md` is **committed** and generated only from the
  fictional `fixtures/contacts.json`; the script refuses fixtures with emails
  outside example.com/.net/.org. It needs a key, prints the estimated cost,
  and asks before calling the API (`-- --yes` to skip).

### Deployment decisions (after deploy)
- **Private repo, GitHub Pages kept.** Needs GitHub Pro (Student Developer Pack);
  when that lapses the site stops. Fallbacks in docs/deployment.md: make the repo
  public again, or Cloudflare Pages (free, builds from private repos).
- **`BASE_PATH`** in vite.config.ts is the single host-dependent value ('./').
- **Guides are built into the site** (`scripts/docs-plugin.ts` → `dist/docs/*.html`,
  with screenshots), and in-app links use `docUrl()` → `./docs/<name>.html`, so help
  still works when the repository is private.
- The README keeps its public open-source framing, licence and contributing guide.
- **Handover sheet** (`docs/handover.md` / `.fr.md`): one side of A4, for the person
  who uses Relance day to day, written to "you". The docs pages have print styles
  (A4, 10 pt, no back link or images); a test caps the handover's length, and it was
  checked by printing to PDF (one page in each language). "Who to contact" is a
  blank line to fill in by hand: the guides are on a public site, so no personal
  contact details go in the repository.
- **Guides index**: `docs/README.md` (GitHub's folder view) is also built as
  `docs/index.html` on the site, since a private repository hides GitHub from the user.
  deployment.md is **not** published (it is about GitHub hosting; the owner keeps
  GitHub details off the site). It stays in the repository.

### Template purposes and "where you met" (snapshot review)
- Every template has a `purpose` (its one job) sent to the model, plus
  `otherTemplates` (the other families' names and purposes) so it can keep them
  apart. Shared rule 8 spells out check-in vs re-engagement vs post-event vs greeting.
- Contacts have `whereMet` and `openThread` ("Left open"): form fields, import
  columns, allowlisted API fields.
- **Template gating** is one mechanism: `requiresAnyOf` (fields; empty = anyone),
  checked by `canUseTemplate`, which ignores fields withheld from the AI.
  Post-event needs `whereMet`; re-engagement needs `openThread`, `serviceHistory`
  or `whereMet`. Unavailable templates are disabled with an explanation in the
  write dialog and skipped in Due now and the snapshot (not gaps). A note-only
  open thread can't be detected reliably in code, so it goes in "Left open".
  Schema v4/v6 migrate older data.

### Openings and templates (snapshot review)
- **The model never sees a template's email text.** It paraphrased it into every
  draft (22 of 50 drafts in the first snapshot shared their first six words with
  another draft of the same template). It gets `purpose` + `instructions`, a brief of
  what the email must achieve, contain and avoid. `body` stays the finished email
  for the no-AI "template text" mode.
- **Openers**: with notes, the first sentence after the greeting must come from the
  contact's own data; generic seasonal or "why I'm writing" framing is banned there,
  as are the stock phrases seen in the first snapshot. Without notes, the code picks
  an `openingApproach` per contact + template (stable hash) from five approaches,
  skipping those that need empty or withheld fields.
- The snapshot's "Repeated openings" check is the owner's metric for this.

### Unknown values → visible placeholders (second snapshot review)
- Shared rule 1, which outranks every other: when the data shows something exists
  but not what it is (a book, name, date, figure, title, place, the answer to the
  contact's question, anything about the sender's own services), never supply a
  value. Write a [PLACEHOLDER IN CAPITALS] in the email's language instead.
- `src/lib/needsInput.ts` finds them. A draft containing one shows "Needs your
  input", can't be approved (button, bulk, `a` key), is un-approved if edited to
  contain one, and is never exported. The batch summary and the snapshot count them.
- **Source check** treats contact fields as data, skips no-notes self-quotes, and
  accepts in-order word subsequences; any remaining flag is a quote containing
  words that are not in the contact's notes, serviceHistory, whereMet or openThread.
- **Cross-language quoting** (normal: notes are often in the other language):
  personalizationUsed quotes each source phrase exactly, in its original language,
  then "→ rendering" when the email's language differs; "No source:" when nothing
  from the data is used. The checker verifies only the source phrase against the
  contact's data. The email itself stays in one language; the snapshot's "Mixed
  languages" check flags everyday words of the other language in the email body.
- **"Left open" gaps are intended.** Re-engagement without `openThread` returns a
  [WHAT WAS LEFT OPEN] placeholder; never relax this into guessing. The dialogs
  count such drafts before generating (`missingOpenThread`).

### Smart import (recognised formats and AI column matching)
- **Recognised format** (`isRecognisedFormat`): every non-empty heading maps via
  `suggestMapping` and a name column is mapped. Then the column screen is skipped:
  a confirmation with the ready/missing-name counts, an Import button and "Adjust
  columns". Relance's own field labels (EN and FR), the sample CSV and the contacts
  export are all recognised. Import always needs the click.
- **AI column matching** is offered above the mapper when the format isn't
  recognised. Only columns still unmatched are sent, with only the fields not yet
  used; local matches are kept. The reply only pre-fills the mapper ("Suggested by
  AI" label while unchanged); never auto-imported.
- **Privacy guards on headings**: a heading that looks like an email, phone, date
  or number, or is over 60 characters, is sent as null; if any heading looks like
  an email/phone/date, the heading row is treated as a row of contacts and every
  heading is withheld. No heading row = no headings.
- **Shapes**: a kind (email-like, phone-like, date, country code/name, language,
  contact type, number) when 80 % of filled values agree, else short/long text
  (60+ chars) with the average length; "empty" when nothing is filled.
- **Same retry engine as drafts** (`callWithRetries`, which `generateWithRetries`
  now wraps). Offline fails at once instead of waiting (it's an interactive
  click). No key = nothing sent, button disabled with a link to the API key guide.
- **Cost**: estimated from the request size (~3 chars/token) at the draft prices,
  shown before (always "less than €0.01" in practice) and after; added to the
  running total, failures included.
- **CSP unchanged**: the call goes to the same Anthropic endpoint.

### Look and navigation (owner request)
- **Overview** is the first tab (`#/overview`). A plain visit (no hash) lands on
  Overview when there are contacts, else on Contacts (`landingRoute`); first run
  still shows the welcome. Overview is computed by `overviewData()` from local data:
  setup checklist (API key, your name, contacts, a backup; hidden when complete),
  tiles (total, per type with a CSS bar, without notes), due this month + next batch
  (same logic as Due now), drafts to review / approved not exported, recent activity
  (`settings.lastImportAt`, set after an import that adds or updates someone;
  `lastBackupAt`; AI cost), quick actions. No chart library.
- **Links carry parameters**: `#/contacts?type=client|notes=missing|country=FR|
  language=fr` pre-filter Contacts; `?action=import|add` opens the dialog once (then
  removed from the URL); `#/settings?section=<id>` scrolls to a section.
- **Header**: "Demo mode" / "AI connected" badge (key present, not verified; hidden
  under 640 px where the demo banner says it; see "Clearing sample data" for when the
  no-key badge shows), EN/FR, and a "?" Help menu (Show me
  around, Getting started guide, Privacy). `Menu` is a disclosure (not an ARIA menu):
  Escape/outside click/tabbing away close it and focus returns to its button.
  Selected tab = neutral grey background; focus ring only on `:focus-visible`.
- **One content width** (`CONTAINER` in `src/components/layout.ts`) for header,
  banners, screens, bottom bars and footer. Screens no longer centre a narrower
  column; Review cards are `max-w-4xl`, left-aligned, below 1280 px (see Walkthrough fixes).
- **Contacts**: Type is a coloured badge and Language a short "EN/FR" badge ("auto"
  marked); click turns either into a drop-down (`BadgeSelect`), Escape/blur puts it
  back. Notes take the spare width, clamped to two lines (title on hover, full text
  on keyboard focus). Columns menu shows Email, Phone, Contact ID, Where you met
  (`settings.contactColumns`, changed with `modifySettings`); without the Email
  column the email sits under the name. "Due" and "No notes" row badges. Country
  and language filters (language = the one drafts would use). Sticky header: the
  table scrolls inside its own box.
- **Due now**: "Coming up" is one card per template and month with a "Write these
  N emails" button (opens Write emails with those contacts and that template;
  `Upcoming.contactIds`). The manual section is headed "Write to someone else";
  its button is still "Choose contacts yourself".
- **Review empty state**: a three-step guide (due, write, review and export).
- **Settings**: grouped AI / Your emails / Data, sticky side menu from `lg`,
  anchor links below it; status pills (key, your name); the saved key shows only
  its last four characters (`maskApiKey`) until Show.
- **Tour placement** (`placeCard`): beside targets up to 60 % of the screen wide
  (so it sits next to a table column, not on it), else below/above, else a corner
  that doesn't overlap. Steps can name `avoid` areas the card must also keep clear
  (the first contact row, the draft card, its buttons) and `prefer: 'above'` (Contacts:
  the card goes over the toolbar so no notes are hidden); failing that, the spot
  covering least of the target wins. The ring snaps (no animation) and stays inside
  the window. On phones the sheet moves to the top when the target is in the lower
  half (the export bar). Tested, and checked at 1280, 1366, 1440 and 390 px.
- **Contrast**: secondary grey text is `stone-600` (not 400/500), placeholders
  `stone-500`.

### Walkthrough fixes (owner walkthrough of the live site)
- **Solid teal is for the one primary action per screen** (Review: Export; Overview:
  Open Review when drafts wait, else Write emails, `overviewPrimary`; Due now:
  Generate, or Choose contacts yourself when idle). Selected tabs, nav, sort headers
  and chosen options are neutral grey; links are dark grey with a grey underline;
  bars are grey; "Approved" is a green toggle (`done` button variant); destructive
  secondary actions use `dangerOutline` (red outline). Focus rings, the tour ring and
  checkboxes stay teal. The "used" line is light blue with a "From your notes:" label
  (omitted on "No source:"); the selected Review card has a dark border and left bar;
  nav counts are filled dark grey.
- **Review from 1280 px**: the cards take the free width and a sticky side panel
  shows the selected draft's contact (type, country, last contacted, notes, where
  met, left open, work done, earlier drafts). Below 1280 px, one column as before.
- **Review filters**: To review, Approved, Exported not sent up front; Skipped and
  All in a "More" menu, counts kept (`filterCounts`). They are toggle buttons
  (`aria-pressed`), no longer ARIA tabs (a menu inside a tablist isn't valid). Under
  640 px the third reads "Not sent"; only one label is rendered (`filterLabelKey`,
  `useMediaQuery`), so screen readers never hear both.
- **Settings** is centred (max 63rem with its side menu); the side menu marks the
  section being read (`activeSection`, `aria-current`). The "AI" group label is
  hidden next to the side menu (duplicate); the interface language is set only by
  the header's EN/FR switch.
- **Export**: "Mark … as contacted today" sits behind "More options".
- **Contact form**: Notes come right after Company (full width).
- **Due now, nobody due**: the "Next" headline has its own "Write these N emails"
  button and is not repeated in Coming up (`comingUpWithout`).
- **Overview**: "Without notes" ends with "Add notes for N people". A filter link
  opened while Contacts is already showing replaces the filters (`linkFilterKey`).
- **First run**: the card sits a fixed distance from the top, so steps don't jump.

### Redesign (owner request, Dec 2026)
- **Look**: black and greys with one accent, orange `--color-signal` (#ff6b45), plus green
  for done/approved. Inter Variable for headings (`font-display`), Geist for text, Geist
  Mono for small labels and numbers, all self-hosted (`@fontsource-variable/*`, CSP
  `font-src 'self'`). Square buttons, 12 px cards, round chips. The token is called
  "signal", never a mail-service name: `guards.test.ts` blocks those words.
- **Dark by default, light available** (`settings.theme`, sun/moon button in the header).
  Theming remaps Tailwind's palette variables under `:root[data-theme="dark"]` in
  `src/index.css`, so components keep using `stone-*`/`accent-*`/`white`/`black`. In dark,
  `white` and `black` swap (the primary button becomes white with dark text). Older saved
  settings have no `theme` and fall back to the default (dark). `applyTheme` in
  `src/lib/theme.ts` sets `data-theme` and the theme-color meta.
- **The website is always dark** and uses literal colours (`text-[#fff]`, `bg-[#000]`),
  never `white`/`black` utilities, which flip in dark mode.
- **Website routes** live in the same app: `#/home`, `#/how`, `#/privacy`, `#/guide`,
  `#/about` (`SITE_ROUTES`). In-page sections use `#/guide?section=<id>`, never a bare
  `#id` (that would break hash routing). The site code is lazy-loaded (`src/site/`), so
  people who go straight to the app never download it.
- **Entry rule** (`entryRoute`): a plain visit goes to the app (Overview, or Contacts when
  empty) for anyone with contacts or a finished welcome; first-time visitors see `#/home`.
  "Open Relance" goes to `#/overview`, where the welcome shows while `firstRunDone` is
  false. Checked by loading data with the previous live build and reopening the same
  origin with this one: every contact, draft and setting kept, lands on Overview.
- **Free, plainly**: no "demo", "trial" or "free demo" wording anywhere a user reads.
  Without a key, Relance writes "Example drafts" (header label and banner). The
  only cost ever mentioned is the user's own AI key, under a cent per draft.
- **No GitHub, no open-source talk on the site or in the app.** The About page shows
  the maker (photo, LinkedIn) and never names a company, an employer or a user.
- **Welcome is one screen**: "Show me with sample contacts" loads the samples, writes
  three example drafts and opens Review (no tour; the start-fresh banner is queued);
  "Use my own contacts" opens the import, then the tour; "Start with an empty list"
  goes to Contacts. The API key is added later in Settings (no key step).
- **Motion** is gated on `prefers-reduced-motion: no-preference`. App screens only fade
  in (a transform would break the fixed export bar and the tour ring); the website uses
  rise/settle and scroll-driven reveals where `animation-timeline` is supported. No
  glows, orbs or pulsing dots.
- **Art**: `public/art/hero.jpg` and `cta.jpg` (a letter drawn in characters), `owen.jpg`
  (About), `public/og.jpg` (1200×630 link preview; `og:` and Twitter tags in index.html
  use absolute URLs on the current domain). Favicon: the envelope mark.
- **Phones**: nav tabs are 13 px below 640 px (in a 3×2 grid since the Templates tab); the Review export bar shows only its button there.
- **Guide screenshots** were retaken in the dark look (1280×720 at 1.25×) with the clock
  fixed to an April morning so Due now has people in it; the key check was answered
  locally, so no key was used.

### More motion, cursor, 80% website (owner request, Dec 2026)
- **Live art** (`src/site/LiveArt.tsx`): the hero and closing pictures are a soft glow
  image (`public/art/<name>-glow.jpg`) plus the characters drawn on two canvases from
  `src/site/art/<name>-grid.json`, both made by the render script (`hero_live.py`, from
  the original hero script). The characters decode into place, the letter types itself
  out with a cursor, the field shimmers with lookalike characters of the same weight and
  the odd spark flares. The grid is bundled (dynamic import), never fetched: the guard
  test forbids `fetch`. Pauses off screen; reduced motion draws the finished frame; if
  anything fails the old still image (`hero.jpg`, `cta.jpg`) is shown. On screens under
  640 px the letter is centred so its words aren't cut. The hero drifts with the mouse.
- **The three steps are a film** (`src/site/Film.tsx`): Due → Draft → Review play by
  themselves when in view, each panel drawn from one clock (seconds into the step), with
  a progress line under the tab and a Play/Pause button. Reduced motion: no autoplay,
  each panel's finished frame. It reuses existing strings (welcome preview, review
  labels) so only Play/Pause are new.
- **Website reveals work in every browser**: `.reveal` (whole section) and `.stagger`
  (children one after another) get `.shown` from an IntersectionObserver in `Site.tsx`;
  the hidden start state only applies under `.js-reveal`, set by that same effect, so
  nothing stays invisible without it. Bars inside grow once shown. Metric numbers decode
  (`Decode.tsx`, real text for screen readers). Small cards lift on hover (`LIFT`,
  using `translate`, which doesn't fight the `transform` keyframes).
- **App motion** stays calm and never moves an ancestor of a fixed element: the tab
  underline slides between tabs (`useNavIndicator` in App.tsx, measured from the link),
  count badges bump when they change, dialogs and toasts ease in, lists fade in one after
  another (`fade-list`; opacity only where the tour measures rows and cards, `rise-list`
  for Overview tiles), Overview numbers count up (`CountUp` rewrites only its own text
  node, so tests and screen readers see the real value), drafts being written shimmer,
  and a finished draft fades in. All under `prefers-reduced-motion: no-preference`.
- **Hand cursor**: Tailwind v4 dropped `cursor: pointer` on buttons; a base rule in
  index.css restores it for buttons, summaries, selects, checkboxes, radios and their
  labels (disabled ones keep the arrow).
- **The website is drawn at 80% from 1024 px up** (`.site-zoom`, CSS `zoom`), the way
  the owner preferred it with browser zoom at 80%. Viewport heights inside it divide by
  `--site-z` so the hero still fills the screen. Phones and the app are unchanged.

### For everyone (owner request, Dec 2026)
- **Open in email**: an approved draft has an "Open in email" menu (the user's mail
  program, Gmail, Outlook.com, Outlook work/school). It opens a compose link,
  marks the draft exported (not contacted), and the toast points to Mark as sent.
  Hidden once a draft is sent. Long bodies are fine: drafts stay under 150 words.
- **Pause or stop** per contact: `pausedUntil` (ISO date) keeps someone off Due now
  until that day; `doNotContact` leaves them out of Due now and of any multi-contact
  write (a banner counts them). Schema v9 fills both on contacts and on trash.
  `isOnHold` in `src/lib/schedule.ts`.
- **Calendar reminders**: Due now's "Add these dates to my calendar" downloads an
  .ics (`src/lib/ics.ts`, RFC 5545 escaping and folding) with an all-day event on the
  1st of each month in Coming up. Built locally, never fetched.
- **Imports that just work**: LinkedIn connections, Google Contacts and Outlook
  CSV exports are detected by their headings (`detectSource`) and mapped without the
  column screen; LinkedIn's note lines before the header are skipped. `.vcf` contact
  cards are parsed locally (`src/lib/vcard.ts`) into the same CSV path.
- **Draft languages vs interface languages**: drafts can be en, fr, de, es, it, pt,
  nl (`LANGUAGES`); the interface and templates stay EN/FR (`UI_LANGUAGES`,
  `UiLang`). A draft in a non-UI language is written from the template's version in
  the interface language, else English, and the write dialog says so. Built-in
  country defaults are still only FR and MC.
- **What Relance is for** (`settings.useCase`: business, networking, jobSearch,
  freelance, nonprofit): chosen on the welcome screen or in Settings. It names the
  three groups (`groupName`; the stored type stays client/prospect/lead, so filters,
  schedules and imports don't change) and adds that use's templates
  (`src/db/packs.ts`). Choosing on the welcome screen with no drafts yet swaps out
  untouched built-ins of other uses; later choices only add. `typeLabels` lets the
  user rename each group; the AI gets the group's name (`groupForAi`) instead of
  the raw type, still through the `contactType` allowlisted field.
- **Drafting with the user's own AI chat** (no API key needed; the default method
  without a key): `src/ai/chat.ts` builds one copyable prompt per 10 people from the
  same `redactForApi` payloads, and reads the pasted JSON back through the same zod
  schema, language check and dual-form check. Relance makes no network call for it.
  Failed people get a smaller retry prompt. Drafts are `source: 'chat'`; Rewrite is
  hidden for them without a key.
- **The default writing method follows settings once loaded**: the dialogs keep the
  user's pick in state and derive the default (`chosen ?? defaultMethod(demo)`),
  because `useSettings` returns defaults on the first render.
- **The film**: a 15-second promo in the site's look (EN and FR, with the owner's
  music) in `public/film/`, about 1.9 MB each, poster frames beside them. The home
  hero has "Watch the film" (a full-screen `<dialog>` with the browser's own
  controls, Escape/✕/outside click close, pauses on close); How it works has an
  inline player with `preload="none"`. Served from the same origin, so the CSP is
  unchanged. Its source page and render script live outside the repo.
- **Website copy for everyone**: three more home cards (open in email, no AI key
  needed, use cases), seven languages in the language card and metrics, Gmail,
  Google Contacts and .vcf in the tools strip, and a How it works intro that names
  more than clients.

### Templates tab (owner request, Dec 2026)
- **Templates is its own tab** (`#/templates`, between Contacts and Due now), no
  longer a section of Settings. `#/settings?section=templates` (old links and
  bookmarks) redirects there. The page: title, the guide link, "Set up for: <use>"
  with a link to Settings → What Relance is for, Restore and New template (the
  primary action), then one card per template: name, languages, purpose, schedule.
- **Cards are in schedule order** (`inScheduleOrder`): this month's first, then the
  coming months, unscheduled last.
- **Purposes are shown without code names** (`readablePurpose`): a bracket holding
  only `(whereMet)` goes, and other code names become the contact form's labels.
  The stored purpose, which the AI gets, is unchanged.
- **Due now links to Templates** under Coming up, to change months and audiences.
- **Phones**: the six tabs sit in a 3×2 grid below 640 px (they no longer fit one
  line); the underline already follows the current tab's row.

### Clearing sample data (owner request, Dec 2026)
- **"Clear sample contacts" stays in view** while sample contacts (or the tour's
  example drafts) are in Relance: a chip at the top right of the header from
  1280 px, and below that a strip under the header. It can't be dismissed (nobody
  keeps made-up contacts), hides during the tour, uses the same
  `clearTourLeftovers` as the Contacts banner (own contacts untouched, Undo toast)
  and opens Contacts. `useSampleLeftovers` is computed once in App.
- **Header room**: tab gaps are tighter below 1280 px, and with no key the
  "Example drafts" badge shows only from 1536 px and never beside the Clear chip
  (the banner under the header already says it), so the header stays one row in
  English and French from 1024 px.

### Polish sweep (owner request, Dec 2026)
- **Sent drafts have their own filter** (Review → More → Sent). "Approved" means
  approved and not sent yet; a sent draft shows no Approve, Skip or Rewrite.
- **Rewrite is offered only where it helps** (`canRewriteDraft`): never on a sent or
  pending draft, and without a key only on Example drafts (it used to turn a
  template-text or chat draft into an Example draft).
- **A failed rewrite keeps the text**: the earlier draft is restored and a toast gives
  the reason. It used to replace the user's edited draft with a failed card.
- **Same email in the contact form** shows a warning naming the other contact; saving
  still works (two people can share an address).
- **"Added N templates"** counts templates (families), not language versions.
- **No key is a normal way to work**: the setup checklist no longer needs a key to be
  complete (`SETUP_REQUIRED`), and the no-key wording says drafts go through the
  user's own AI chat. The website copy names seven languages, Open in email and the
  free chat option.
- **Website on phones**: the hero letter sits higher so it doesn't run under the
  headline, and the Due timeline drops its bar column so the table isn't cut off.

