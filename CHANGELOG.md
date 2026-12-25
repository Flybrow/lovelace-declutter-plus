# Changelog

🇫🇷 **[Version française](CHANGELOG.fr.md)**

## 2.0.5 — 25 December 2026

### Home Assistant 2026.11 and later

- **Add card** works again in a template: the card picker no longer opened, and a
  card then added to the dashboard could be written to the template.
- **Copy** really copies a card of the template (the *Card copied* message was
  shown for nothing), **Cut** works again, and **Paste**, new in Home Assistant,
  adds the copied card after the chosen one.
- The thumbnails of *Manage templates* show every native card again (button,
  gauge, Markdown… were empty).

### Card editor

- Closing the editor of a template's card with Escape, a click outside or the Back
  button returns to the Declutter Plus card, like **Cancel** (everything closed,
  and the old window could come back later). This also applies to a template
  inside a template and inside a Bubble Card pop-up.
- Escape in *Manage templates* or *Import a section* only closes that window (the
  card editor closed too).
- Declutter Plus card placed in a stack: editing a card of the template after
  changing a variable no longer replaces the whole stack (the other cards were
  lost), and creating a template there works.
- A card that could not be added (connection lost…) is no longer added twice when
  you try again; the error is also shown for a suggested card.
- In YAML mode, **Save as template** links the card to the new template.
- The pasted card (`paste`) is removed from the configuration once the template is
  created by its name.
- Deleting the only card of a decluttering-card template explains why it is not
  possible (nothing happened).

### Variables

- A variable set on a list row (entities card, glance…) follows its row when
  another one is added, removed or moved (it slid to the next row). If its row is
  removed, a message names the variable.
- The label and picker of a variable used only in `grid_options` are no longer
  lost when the template is edited.
- The title of an older `vertical-stack` template is kept when it is converted to
  the grid.

### Manage templates

- **Trash**: an import or a restore always keeps the version it replaces (it was
  lost if the template had just been edited). The last 20 **operations** are kept:
  an import that replaces more than 20 templates loses none of them.
- If the trash cannot be saved, the template is neither changed nor deleted, and a
  message tells you (it was deleted without a copy).
- Editing or deleting a template still stored in a dashboard puts its version in
  the trash, even if the system storage has one with the same name.
- **Restore** puts a template back into the library it came from (`library`
  option), not into the one of the open card.
- **Import a file**: saving a template left open in the list afterwards no longer
  erases the imported version.
- **Renaming** updates every card of very large dashboards (the last ones were
  skipped, without a message). Dashboards that could not be updated are named, and
  nothing is renamed if their list cannot be read.
- **Uses**: a count that failed or is incomplete is reported (it showed 0), and a
  customized default dashboard is no longer counted twice.
- **Move to the new storage** (1.x templates), started again from another tab, no
  longer empties the templates already moved.

### Display

- While the connection is lost, cards keep the templates already read. If none
  could be read, they say so instead of showing *Template not found*, then recover
  on their own.
- Connection errors are readable (*[object Object]* was shown).
- A template that contains itself shows a message (the page froze).
- A card whose `library` option is changed follows the changes of its new library.

## 2.0.4 — 23 October 2026

### Fixes

- **Move to the new storage** (1.x templates) no longer deletes a regular
  dashboard. When the `library` option pointed to a dashboard holding 1.x
  templates, that whole dashboard and its views were deleted once the copy was
  checked. The dashboard is now deleted only if it is the storage dashboard
  created by Declutter Plus 1.x (hidden from the sidebar, a single view with
  only the generated cards); otherwise, or when in doubt, only the
  `declutter_plus_templates` key is removed. Thanks to @frenck for the report.
- When nothing could be removed, the message no longer suggests deleting the
  dashboard: it tells where the 1.x templates remain.

## 2.0.3 — 26 September 2026

### New in Manage templates

- **Trash**: the last 20 deleted templates and replaced versions (the version
  before each editing session) can be restored. Shared by all administrators.
- **Duplicate** a template (`<name>_copy`).
- **Used in**: the dashboards and views where a template is used, with links.
- **Renaming** updates the Declutter Plus cards using the template on every
  dashboard and inside other templates (decluttering-card cards are never
  changed); dashboards that cannot be updated are reported.
- **Export** one template or all of them to a JSON file, and **Import a file**
  (Declutter Plus export or `decluttering_templates`), with the choice to
  replace existing templates or import them under a new name.

### Changes

- In the preview of the card editor, the cards of a template can be reordered
  by dragging them, as in a section (mouse, or long press on touch screens).
  Variables follow their card.
- Update detection: after an update in HACS, the editor shows **Reload** as soon
  as the new version is installed (it compares the Lovelace resource with the
  loaded file). The **Reload without cache** link is removed.

### Fixes

- Deleting a template no longer removes the decluttering-card original from the
  dashboard: decluttering-card templates are never modified. A template that
  only exists in decluttering-card can no longer be deleted from Declutter Plus.
- The preview behaves like a native card: resizing a single-card template now
  works, the remaining card keeps its width when the others are removed, and an
  imported section keeps the width and visibility of every card (the first one
  no longer sets the width of the whole template).
- Copying or adding a card no longer leaves a hidden element in the page when
  the Home Assistant card editor cannot be prepared.
- Template thumbnails shown after scrolling now follow entity states like the
  others; the thumbnail cache is limited.
- Save, Import and the preview actions are disabled while a template is being
  written (no double write on a double click).
- In YAML mode, a save error from the preview is shown as a Home Assistant
  notification (it was not shown).
- When the system storage is emptied from another tab or device, open tabs now
  follow (they kept the old templates until reloaded).
- decluttering-card templates already copied are remembered for all
  administrators (system data) instead of per user: another administrator is no
  longer offered the copy again (duplicates `_decluttering_2`).
- An `element` template (picture-elements) no longer keeps the position styles
  of the previous template when the template changes.
- Texts no longer mention a storage choice: templates are in the system storage.

### Performance

- Typing a template name no longer rebuilds every Declutter Plus card of the
  dashboard: only the cards concerned are refreshed, and saving to a dashboard
  only redraws the cards that changed.
- Usage counts (confirmations) are reused for 30 seconds instead of reading
  every dashboard each time.

## 2.0.2 — 19 September 2026

### Fixes

- In YAML mode, the code editor now shows the opened card's code, and the
  Declutter Plus card's code again when going back (it kept the previous code).

## 2.0.1 — 19 September 2026

### Fixes

- In YAML mode of the card editor, clicking a card of the template in the
  preview now opens that card's editor, instead of the error *no Declutter Plus
  editor*.

### Documentation

- The READMEs switch language with badges at the top.

## 2.0.0 — 17 September 2026

### Storage in Home Assistant's system data

- Templates are now stored only in **Home Assistant's system data** (readable
  by every user, written by administrators, updated live, included in Home
  Assistant backups), usable on every dashboard. There is no storage to choose
  anymore and no hidden dashboard.
- Templates still stored in a dashboard keep working; *Manage templates* offers
  **Move to the system storage**, and editing one moves it too.
  decluttering-card templates are never changed: they are copied, and the copy
  is used from then on.
- **Move from 1.x, never automatic**: templates of the old hidden dashboard keep
  working there (read and edited) as long as you want. The home and *Manage
  templates* screens offer **Move to the new storage**: the templates are
  copied, the copy is read back and checked, and only then is the old dashboard
  deleted (kept, with a message, if the check fails).
- The `library` option now names a separate template library.

### Guided editor

- **Home screen** for a new card: what the plugin does, **Create a template**,
  **Use an existing template**, **Manage templates**. The preview offers no
  *Add card* or *Import a section* until a template is chosen or created.
- **New template screen**: name, description, and how to fill the template. As soon as the name is valid, cards can be added from the preview
  (*Add card*, *Import a section*); the first card creates the template. There
  is no separate create button: Home Assistant's **Save** creates the template
  (even empty) and saves the card. Pasting a copied card opens this screen with
  the card as first card.
- Home Assistant's **Save** button is hidden while the card has no template
  (home, choose, manage, name not valid yet): these screens act like a menu.
- **This card**: an existing card only shows the template it uses and its own
  variable values, with a **Manage my templates** button next to the template
  name, and **Change template** / **Manage templates** links.
- **Manage templates**, in a pop-up above the card editor: every template with
  its preview, number of cards and uses;
  rename (with a warning for other cards), description, variables, delete
  (with confirmation). Changes are kept as a draft and written with a **Save**
  button, shown only when a value has changed.
- Variables are collapsed by default and marked *(optional)*, on the card and in
  *Manage templates*.

### decluttering-card

- Each time an administrator opens the editor, `decluttering_templates` of every
  dashboard that are not in Declutter Plus yet are offered for copy into the
  shared templates. The originals are never changed.
- **Later** asks again next time; **Don't ask again** stops the offer (saved in
  the user's Home Assistant data).
- A name already used by a different template gets the `_decluttering` suffix.
- Copied templates are remembered: they are not offered again, even if the copy
  is edited afterwards, unless the original decluttering-card template changes.

### Fixes

- **Copy** in the edit toolbar of a template card now copies through Home
  Assistant itself, so the card can be pasted anywhere in Home Assistant right
  away (Home Assistant keeps its card clipboard in memory).

### Dashboard in edit mode

- Cards hidden outside edit mode (closed Bubble Card pop-ups, cards whose
  visibility conditions are not met) are no longer shown; a small note tells how
  many are hidden ("+3 hidden card(s)"). The editor preview is unchanged.

### Updates and cache

- A build number is shown next to the version (editor footer and browser
  console), to check which file is loaded when the version does not change.
- When the editor opens, the plugin re-reads its file bypassing the cache: if a
  newer build exists, it offers **Reload**. A **Reload without cache** link is
  always available at the bottom of the editor. Reloading also removes the file
  from the service worker caches; on some devices (mobile app) clearing the app
  cache may still be needed.

### Documentation

- README rewritten for 2.0.0, stating clearly that everything is done
  graphically, with no YAML to write.

## 1.8.2 — 13 September 2026

### Documentation

- README rewritten to match the current plugin (editor, deleting, optional
  variables, storage, Bubble Card pop-ups, requirements); removed features
  that no longer exist (one-click decluttering-card import, starting from a card
  of the dashboard).
- New README illustration of the current editor.
- Minimum Home Assistant version set to **2026.6.0** in `hacs.json`: the plugin
  relies on editor features of recent Home Assistant releases.

## 1.8.1 — 13 September 2026

### Fixes

- After editing a card of the template, the **Save** button of the Declutter Plus
  editor stayed greyed out (the change was already saved in the template, so
  Home Assistant saw nothing to save). It is now enabled and saves normally;
  **Cancel** still closes without a "discard changes" prompt.

## 1.8.0 — 13 September 2026

### Protection of shared templates

- The storage dashboard is renamed **⚠ Declutter Plus – Templates (do not
  delete)** so the warning shows in *Settings › Dashboards*.
- Deleting a dashboard that stores Declutter Plus templates asks for
  confirmation, with the number of templates. Best effort: only in a browser tab
  where Declutter Plus is loaded.
- Shared templates are backed up automatically in the administrator's Home
  Assistant user data. When the storage dashboard is missing, the editor offers
  **Restore templates** (the dashboard is recreated and filled again).

### Performance

- Much lighter editor: template thumbnails are built only when visible, reused
  between renders and refreshed at most once a minute instead of on every state
  change (measured: 300 → 0 thumbnail redraws for 100 state changes, 12 → 3
  cards built for 3 editor refreshes). The editor no longer redraws when the
  templates did not change, and at most 24 thumbnails are shown.

## 1.7.0 — 13 September 2026

### Changes

- **No automatic variables anymore**: adding a card, importing a section or
  pasting a card keeps values as they are. Variables are optional and only
  created on demand with **Make a setting variable…**. Existing variables are
  kept; remove them with ✕ if you do not need them.
- The editor opens with the **Template** panel expanded and **Variables**
  collapsed, and remembers which panels you open or close.

## 1.6.1 — 13 September 2026

### Fixes

- Bubble Card pop-ups in a template now behave like in a section:
  - dashboard in edit mode: shown minimized (Bubble's own placeholder) instead
    of being hidden, since edit mode is now passed on to the cards of the
    template;
  - Declutter Plus editor: shown as a minimized placeholder (hash and hint)
    instead of the full pop-up; the full pop-up only appears in its own editor,
    when you edit that card.

## 1.6.0 — 13 September 2026

- **Import a section**: a new button under **Add card** in the preview lists the
  sections of the dashboard and copies all the cards of the chosen one into the
  template (or creates a template named after the section), keeping card widths.
  Each card's entity becomes a variable. The original section is not changed.

## 1.5.6 — 13 September 2026

### Fixes

- Adding a Bubble Card pop-up to a template hid the whole Declutter Plus card
  once saved: a closed pop-up hides its nearest card container, which was the
  Declutter Plus card itself. Each card of a template now gets its own Home
  Assistant card container (like in a section), so the pop-up only hides its
  own cell. Per-card `visibility` conditions now work too.
- Shared templates are always reloaded from storage (no stale template until the
  cache is cleared), and the editor reloads them each time it opens.
- The loaded version is shown at the bottom of the editor, to spot an old file
  kept by the browser cache.

## 1.5.5 — 13 September 2026

### Fixes

- Templates stored as `vertical-stack` whose cards have a width
  (`grid_options.columns`) are now always displayed on the grid, in the editor
  and on dashboards, without having to edit them first. Stacks without any card
  width (for example from decluttering-card) keep their stacked layout.

## 1.5.4 — 13 September 2026

### Fixes

- Cards of templates created in 1.3.0 (stored as `vertical-stack`) stayed
  stacked even after setting their width. Editing or resizing one of their
  cards now converts the template to the grid, so widths apply.

## 1.5.3 — 13 September 2026

### Fixes

- Regression in 1.5.1: saving, closing or cancelling a card's editor also closed
  the Declutter Plus editor behind it. It is now reopened only once Home
  Assistant has fully closed the card editor.

## 1.5.2 — 13 September 2026

### Fixes

- Regression in 1.5.1: in a sections dashboard, the card editor preview lost the
  per-card edit toolbars and the "Add card" button (the preview is rendered
  inside a section, which was mistaken for the dashboard).

## 1.5.1 — 13 September 2026

### Fixes

- Editing a card from the preview could do nothing (reported on mobile). The
  card editor is now opened directly with Home Assistant's current editor
  parameters, without the hidden proxy section it depended on.
- Adding a card falls back to opening the card picker directly when the proxy
  section is unavailable.
- When the editor cannot be opened, a Home Assistant notification now gives the
  reason (the left panel may be off screen on mobile).
- Detection of the editor preview is refreshed on every render.

## 1.5.0 — 13 September 2026

- The shared storage dashboard now shows every shared template: one section per
  template with its name, description and the card rendered with its default
  values. It is rebuilt whenever templates change, and brought up to date when
  an administrator opens Declutter Plus (existing empty dashboards get filled).

## 1.4.0 — 13 September 2026

### New

- **Cards side by side**: multi-card templates use a 12-column grid, like a
  section. Each card takes its own width (its default size, or the *Layout* tab
  of its editor, or the resize handles of the edit toolbar).
- New `custom:declutter-plus-grid` card, used to store multi-card templates.
  Existing `vertical-stack` templates are converted when a card is added,
  duplicated, removed, edited or resized (1.5.4).

### Fixes

- Editing the second card of a template opened the first one: the edit overlay
  of the first card covered all cards.
- On the dashboard in edit mode, Declutter Plus cards showed the "Add card"
  button and per-card edit toolbars; they now only appear in the card editor
  pop-up.

## 1.3.0 — 13 September 2026

- **Several cards per template**: **Add card** now stays under the cards in the
  preview and adds a card to the displayed template. Each card has its own edit
  toolbar: edit, duplicate, copy, delete.
- Multi-card templates are stored as a native `vertical-stack` (still
  decluttering-card compatible); back to a single card, the stack is removed.
- The entity of each added card becomes a new variable (`entity_2`, `entity_3`…).
- Deleting the last card deletes the template.
- Clearer confirmations: deleting a template, or removing a card from it, says
  it is a Declutter Plus template, where it is stored, and how many Declutter
  Plus cards use it across all dashboards, since they are affected too.

### Fixes

- A deleted template could stay in the gallery when another copy with the same
  name existed (shared copy and original decluttering-card template): deleting
  now removes the name from every storage.
- Moving a template now fails with an error, instead of leaving a duplicate,
  when its previous copy cannot be removed from the dashboard.

## 1.2.0 — 13 September 2026

### Editor redesigned, Bubble Card style

- The left panel now only holds the card's settings: template gallery, name,
  storage, description, variable values and variable settings.
- All actions moved to the preview on the right:
  - **Add card** opens Home Assistant's **card picker pop-up**, then the chosen
    card's editor; saving creates the template.
  - The card shows Home Assistant's **edit toolbar**: edit opens the card's
    own editor (visual or code) and saving updates the template; the menu also
    duplicates, copies or deletes the template.
- Imported templates (for example Bubble Card templates from decluttering-card)
  can now be reworked in their own editor.
- Renaming a template or changing its storage is applied immediately.

### Removed

- The "Create or edit a template" panel and the separate template editor.

### Fixes

- Home Assistant's card clipboard is also read from `sessionStorage`.

## 1.1.0 — 13 September 2026

### New

- **Add a card** under the preview now opens Home Assistant's **card picker**,
  then the chosen card's **own visual editor**, with the live preview on the
  right. Choose which settings become variables (the entity is suggested
  automatically).
- **Storage per template**: *This dashboard* or *Shared* with every dashboard.
  Local templates win over shared ones with the same name; changing the storage
  moves the template.

### Changes

- "Library" renamed **Template storage**, with an explanation in the editor. The
  hidden storage dashboard is now titled *Declutter Plus – Templates*.
- Shared storage is optional: templates can be created without it.

### Fixes

- The editor did not see the current dashboard (local decluttering-card
  templates and the "copy a card of this dashboard" list were empty).

## 1.0.0 — 13 September 2026

First release.

- Reusable card, picture-element and entities-row templates.
- Shared library stored in a dedicated dashboard, reloaded live on change.
- Visual editor: collapsible option panels, template gallery with live
  thumbnails, variable form with pickers, YAML template editor whose draft is
  shown in Home Assistant's preview, **Add a card** button under the preview.
- Paste a copied native card from *Add card*, or start from any card of the
  current dashboard (`entity` becomes `[[entity]]`).
- decluttering-card compatibility and one-click import.
- Typed variables, defaults referencing other variables, sections view sizing.
- Template suggestions in the card picker (Home Assistant 2026.6+).
- English and French.
