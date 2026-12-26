# Changelog

🇫🇷 **[Version française](CHANGELOG.fr.md)**

## 2.0.8 — 26 December 2026

- **Overlapping cards** in a template with several cards: the height set in a template placed
  among them is now a minimum, the card grows if its content is taller (bug introduced in 2.0.7).
- **Decimal heights** (2.4 rows, with Bubble Card) are respected: they were rounded, and the card
  overflowed onto the next one.

## 2.0.7 — 26 December 2026

### Saving

- **Two saves at the same moment** (two tabs, two administrators): cards, templates and
  the trash keep both changes, even if the connection drops right after (the last one erased
  the other). A question is asked if they affect the same card.
- **Card moved** to another section or view while it is open or being saved: it is saved in
  its new place (a message said it was no longer there).
- **Card deleted** or **changed** elsewhere while it is open: a question offers to add it
  again, or to combine both changes, variable by variable and, in a stack, card by card
  (nothing was saved).
- **Section deleted** elsewhere while one of its cards is open: the card is no longer put in
  another section of the same kind, where it could replace an identical card; a message says
  so.
- **Card in the header of a view**: another card placed there in the meantime is no longer
  replaced; a message says so.
- **Home Assistant's ↶** removes the card that was just saved, and nothing else (it
  sometimes took several presses, a refused card could come back, or a change made elsewhere
  be erased). After a rename, cards still show their template (*Template not found* was
  shown).
- **Native card** added or edited right after a Declutter Plus card: what changed elsewhere
  in the meantime is kept (it was erased, and the card could replace another one).
- **Cancel** while saving: *Saved* is only shown once the card is saved (it was shown right
  away, even if the server then refused).
- A failed change requested from another card no longer prevents saving the one that is open.

### Templates

- **Rename**: the question names the dashboards in YAML mode, which cannot be updated, and
  the shared templates that will show another one with the same name.
- **Template renamed elsewhere** (another tab, another administrator): an open card follows
  it and can be saved, you can go on editing it, and a screen that is already open (tablet)
  still shows its cards, without waiting for *Refresh* (*Template not found* was shown, and
  nothing was saved). Pages left open since an earlier version must be reloaded first.
- **Restore** a template deleted from the open card: the card finds it again, with its
  values (it had to be chosen again).
- **Create a template** while the connection is lost, then try again: it is only created
  once, even if it was changed elsewhere in the meantime (an error said its name was taken,
  or it was created twice).
- A variable cited only by the value a card gives to another one keeps its default value,
  and stays set when you change template (the card showed `[[variable]]`).
- The **height** set in a template is applied when it is placed among the cards of another
  template.
- **Bubble Card** pop-up: its cards follow a template renamed from one of them, even if
  another template then takes the old name (they showed that one).

## 2.0.6 — 26 December 2026

### Saving

- **Connection lost** while saving: the editor waits for it to come back, checks
  whether the change was made, and makes it if not (an error was shown, and trying
  again could add a card, a section or a template twice).
- **Save** or **Cancel** clicked while a change to the template is still being saved: the
  change is completed and the card keeps its settings (they could be lost). If it fails,
  the window stays open with the message; if it is already closed, a notification says
  so.
- **Another card opened** in the meantime: the window keeps that card and what you type in
  it (the previous one could take its place).
- **Another dashboard opened**: a change in progress is completed in its own dashboard,
  and the editor only offers the templates of the current one (those of the previous
  dashboard stayed in the list).
- **Dashboard changed elsewhere** (another tab, another administrator) while the editor
  is open: the card is saved in its place, and the rest of the dashboard is kept (the
  other change was erased). If that card was deleted, moved or replaced in the meantime, a
  message says so and nothing is saved.
- **Dashboard changed with Home Assistant** (card added, moved or deleted) while a card is
  being saved, or a template changed or renamed: both changes are kept (one erased the
  other).
- **Card opened again** while it is still being saved: the window shows its latest settings
  (the previous ones came back, and Save kept them). A preview button clicked in the
  meantime is ignored.
- **Add to dashboard** from a device page: what changed in that dashboard in the meantime
  is kept.
- Declutter Plus card in the header of a view: a save that fails is reported, even if the
  view was deleted in the meantime.
- Adding a card: **Save** no longer brings back the 1.x templates deleted, renamed or
  moved from the same window.
- A template changed at the same time in another tab, or by another administrator,
  keeps both changes (the last one erased the other). When they cannot be combined
  (same card, deleted template…), a question is asked before saving, and the replaced
  version goes to the trash.
- A template created elsewhere in the meantime with the same name is no longer
  overwritten without asking (create, rename, duplicate, import a section).
- **Automatic backup**: after the storage is erased, creating a template no longer
  replaces it. The lost templates are offered even if others have been created since,
  and you choose to restore or discard them. It is only rewritten when a template
  changed, no longer each time a page is opened.

### Cards of a template

- Several Declutter Plus cards in a stack: the preview buttons act on the right card
  (they changed, or deleted, the template of the first one).
- The **height** chosen in the *Layout* tab of a template's card is now applied, and so
  are the **visibility conditions** of a stack or a grid.
- Removing a card and keeping only one preserves the variable width, the title and the
  visibility conditions (they were lost, and a variable title could damage the
  template).
- **Duplicate** on a card of the template keeps its variables (the copy got fixed
  values).
- **Map**, **Webpage**, **Calendar** and **Activity** cards have the same height in a
  template as directly in a section (they were almost flat).
- The size of a one-card template is shown, changed and reset in the *Layout* tab of
  its card's editor; copying that card keeps its size.
- **Import a section** keeps the size of the cards of older dashboards, and mentions the
  Declutter Plus cards that were not copied. The phone's *Back* button also closes its
  window.
- Card, or list of cards, given by a variable: the preview buttons say which variable to
  change (they could damage the template).
- Deleting in the preview a card already removed elsewhere no longer offers to delete
  the whole template.
- In YAML mode, copying a card or importing a section reports the result.

### Creating a template

- **Add card** then Cancel, or a visit to the *Visibility* tab, returns to the creation
  screen with the name and description ("Template not found" was shown and the input was
  lost).
- Saving while a section is being imported waits for the import to finish (an empty
  template was created).
- When saving or importing fails, the creation screen stays open and the message says
  why (the screen closed, or the message was empty).
- Adding a Declutter Plus card to a template being created no longer makes that template
  contain itself.
- Two templates created in the same stack are both saved.
- Pasted card: **Edit**, **Duplicate** and **Delete** work in the preview, and **Save as
  template** links the card to the new template and keeps its visibility conditions (it
  was left without a template).
- Card whose template is missing: opening **Create a template** then going back no longer
  empties it.
- **Choose a template**: Home Assistant's *Save* button is hidden, as on the home screen.

### Variables

- Changing a setting linked to a variable without a default value only changes this card
  (every card changed, or the value was lost). If the default value is an object, or
  cites another variable, the setting now stays linked too.
- Changing a setting linked to a variable also used elsewhere in the template: a
  question asks whether to change its value everywhere or only for this setting (the
  change applied everywhere, or was lost, without a message).
- If this card has its own value, a message says that only the default value changed.
- Removing the setting linked to a variable still cited in a text no longer loses its
  default value (the text showed `[[variable]]`). The same goes for typing
  `[[variable]]` in place of its value.
- Removing or cutting a card: the variables that leave with it are named.
- Variable names with an accent, a space or a dot work, as with decluttering-card.
- A variable used only in `grid_options`, or in the default value of another one, can be
  set on each card, and a width typed in a text field is applied.
- A variable deliberately left empty on a card stays empty when you change another one;
  clearing a field gives it back its default value.
- **Manage templates** shows every variable, even those without a value.

### Manage templates

- The window opens even without any template, to import a file or restore from the trash.
- Templates whose name has an accent, a space or a dot (from decluttering-card) can be
  edited, exported and imported again.
- **Rename**, even several times in a row, also updates the other cards of the stack, or
  of the dashboard while a card is being added (Save gave them back the old name).
- **Rename** no longer changes the cards of dashboards that have their own template with
  the same name, and refuses a new name already used by one of them.
- **Rename** never changes `decluttering_templates` any more: if it holds a Declutter Plus
  card, a message says so.
- **Rename** also updates the templates of other libraries (`library`) that contain this
  one. If a dashboard could not be updated, its cards are when you save one of them.
- **Trash**: restoring the templates of a large import one by one no longer makes others
  disappear. The previous version is also kept when a template is renamed and changed at
  the same time, replaced by another one with the same name, or changed in another tab in
  the meantime.
- **Import a file** under a new name: the templates of the file that contain that one
  follow. If the import stops halfway, the message says what was imported.
- A double click on **Rename**, **Delete** or **Restore** only counts once (the question
  was shown twice).
- **Usage**: the other templates that contain the template are listed (it was reported
  as unused), and cards placed in the options of a dashboard strategy are counted. Those
  that show another template with the same name (another library, or their dashboard's
  own) no longer are. The numbers are recounted after each change (they could be 30
  seconds old).
- Every template has its thumbnail (there were none after the 24th).
- A template without a card (written by hand) is listed and can be deleted; its card says
  why nothing is shown.
- Typing is no longer interrupted when the usage count finishes or a template changes
  elsewhere.

### 1.x and decluttering-card templates

- A 1.x template edited from its own storage dashboard stays there (it disappeared). The
  same goes for one used elsewhere with the `library` option, also when it is imported or
  restored.
- A deleted 1.x template is restored to the dashboard it was in.
- A 1.x template that is edited, moved or renamed is still shown by every card of its
  dashboard, even those that name another library.
- **Delete** on a 1.x template no longer deletes the one with the same name in the system
  storage.
- **Move to the new storage**: the result is reported, an interrupted move can be
  finished, and the cards of the original dashboard still find their templates.
- **Restore** or **Import a file** when a 1.x template with the same name is still stored
  in this dashboard: the restored or imported version is used (the old one was still
  shown), and the old one goes to the trash. If the system storage has another, different
  one, a question is asked before replacing it. If the one of this dashboard has to stay,
  the template is restored for the other dashboards, and a message says so.
- Creating a template while the old storage cannot be read no longer hides the 1.x
  templates.
- A decluttering-card template copied by **Move** or by an edit is no longer offered
  again, **Later** only offers it again next time, and the offer stays when the copy
  fails.
- Different decluttering-card templates with the same name on several dashboards: all of
  them are copied, and a question is asked before a change, an import or a restore affects
  what the cards of another dashboard show. The same goes for a template saved in a 1.x
  library (`library`) that would take the place of another one on its dashboard. A name
  chosen automatically avoids those already used this way.
- Copy offer accepted from a card that has the `library` option: the templates go to the
  main library, where the other cards find them.
- With **Don't ask again**, the editor no longer reads every dashboard each time it opens.

### Bubble Card and card-mod

- Template changed or renamed from a card of a **Bubble Card pop-up**: all the cards of the
  pop-up follow when you save it (they showed "Template not found", or the old template
  came back).
- **Cancel** while the card of a pop-up is being saved no longer closes the pop-up, whose
  other changes were lost.
- A Declutter Plus card keeps its **card-mod** style when you change its template from the
  preview.

### Display

- A template whose variables cite one another in a chain, or themselves, no longer
  freezes the page: if the content is too large, a message says so.
- A custom card that is slow to load gets its size, and the section follows when a
  template is resized elsewhere.
- A `picture-elements` element has the right position from the first display.
- Dashboard in edit mode: a card alone in its template and hidden by its visibility
  conditions is replaced by "+1 hidden card(s)", as in a grid (it stayed visible).
- *Add card* › entity: a template is only suggested if its picker accepts the entity
  (class, integration, list).
- The editor follows a change of the `library` option made in the card's code, and a
  library named `trash` no longer erases the trash.
- File declared twice in the resources: a single entry in *Add card*, and a warning in the
  browser console.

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
