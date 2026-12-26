# Declutter Plus

[![English](https://img.shields.io/badge/lang-English-blue)](README.md) [![Français](https://img.shields.io/badge/lang-Fran%C3%A7ais-lightgrey)](README.fr.md)

Reusable Lovelace card templates for Home Assistant — a modern, visual successor
to [decluttering-card](https://github.com/custom-cards/decluttering-card).

![Declutter Plus card editor](https://raw.githubusercontent.com/Flybrow/lovelace-declutter-plus/main/assets/editor.png)

## Features

- **Build a template once, place it anywhere**: a Declutter Plus card only holds
  a template name (and optional variable values). Edit the template from any
  card that uses it: every card follows.
- **Guided editor**: a new card opens a home screen to create a template or use
  an existing one; an existing card only shows its own settings.
- **Everything is done with the mouse, no YAML to write**: you create and edit
  your templates with the same windows and menus as any Home Assistant card,
  right in the preview on the right. No code is needed.
  - **Add card**: pick a card from Home Assistant's usual list, then set it up
    with its menus. Any card works, including custom cards such as Bubble Card.
  - **Import a section** copies every card and container of a dashboard section,
    except its Declutter Plus cards.
  - Each card of the template has Home Assistant's edit toolbar: edit,
    duplicate, copy, cut, delete (and paste from Home Assistant 2026.11). Drag a
    card to reorder the template's cards, as in a section.
- **Several cards per template**, side by side on a 12-column grid like a
  section. Set each card's width and height in the *Layout* tab of its editor (for a
  one-card template, this is the size of the template).
- **Manage templates** pop-up: each template with its preview, rename (the cards
  using it follow on every dashboard), duplicate, description, variables,
  delete, where it is used (links to the views, other templates), export / import,
  and a **trash** to restore deleted or changed templates.
- **Templates stored in Home Assistant's system data**: usable on every
  dashboard, no hidden dashboard, included in Home Assistant backups, plus an
  automatic backup.
- **Optional variables** with real pickers (entity, icon, area…), to reuse one
  template with different values.
- **Bubble Card pop-ups** stay hidden until opened. In the Declutter Plus editor
  they appear as a small placeholder, and fully only in their own editor. On the
  dashboard in edit mode, cards hidden outside edit mode (closed pop-ups, unmet
  visibility conditions) are left out and summed up by a small note such as
  "+3 hidden card(s)".
- **Compatible** with decluttering-card: `[[variable]]` syntax, `default`,
  `card` / `element`, and existing `decluttering_templates`.
- English and French. No dependency, no build.

## Requirements

- Home Assistant **2026.6** or later.
- Creating and editing templates requires an **administrator**; every user can
  display them.

## Installation

**HACS**: *HACS › ⋮ › Custom repositories* → `https://github.com/Flybrow/lovelace-declutter-plus`
(type *Dashboard*), install, then reload the browser.

**Manual**: copy `declutter-plus.js` to `/config/www/` and add the resource
`/local/declutter-plus.js` (type *JavaScript module*).

The loaded version and build number are shown at the bottom of the Declutter
Plus editor (and in the browser console). After an update in HACS, the editor
shows **Reload** (same as F5) as soon as the new version is installed.

## Quick start

1. Edit a dashboard › *Add card* › **Declutter Plus**. The home screen explains
   the plugin and offers two choices.
2. **Create a template**: give it a name (letters, digits, `_`, `-`) and an
   optional description.
3. As soon as the name is valid, fill it from the preview on the right: **Add
   card** (card picker) or **Import a section** (every card and container of a
   section). Click **Save** to finish: it creates the template, even empty, and
   saves the card. Edit a card later with its edit button in the preview.
4. Reuse it: add another Declutter Plus card and choose **Use an existing
   template**.

You can also copy a card (card menu › *Copy*), then choose
**Declutter Plus: paste copied card** in *Add card*: the creation screen opens
and the copied card becomes the first card of the new template.

**The original cards are never changed**: a template is a copy. Delete the
original cards yourself if you only want to keep the Declutter Plus version.

## Editor

| Screen | When | What |
| --- | --- | --- |
| Home | new card | explanations, **Create a template**, **Use an existing template**, **Manage templates**; offers to copy decluttering-card templates or 1.x templates when found |
| New template | from Home | name, description, how to fill the template; cards are added from the preview and **Save** creates the template |
| Choose a template | from Home or **Change template** | gallery with thumbnails and search |
| This card | existing card | the template used, a **Manage my templates** button, and **this card's variable values only** (collapsed *Variables (optional)* block); **Change template**, **Manage templates** |
| Manage templates | pop-up, from Home or This card | every template with its preview, number of cards and uses: rename, duplicate, export, description, variables, where it is used, delete; **Export all**, **Import a file**, **Trash**; **Move to the system storage** for templates still stored in a dashboard |

Once a template is chosen, or a valid name is entered on the New template
screen, the preview on the right holds **Add card**, **Import a section** and
the edit toolbar of each card; drag a card to move it (mouse, or long press on
touch screens). On the home, choose and manage screens, nothing
is offered there and Home Assistant's **Save** button is hidden: they act like a
menu. Changes to a template's cards are saved immediately; in *Manage templates*,
name, description and variables are saved with the **Save** button that appears
when a value has changed; the *Save* button of Home Assistant saves this card
(template choice and variable values), after waiting for a change to the template that
is still being saved.

If a template changes in another tab, or by another administrator, while you are
editing it, both changes are combined. When that is not possible (same card, same
variables, deleted template), a question is asked before saving, and the replaced
version goes to the trash. If the template is renamed there, the open card takes the new
name.

The card is saved in its place in the current version of the dashboard, even if the
dashboard was changed elsewhere or the card moved there in the meantime. If it was deleted or
changed there, a question offers to add it again or to combine both changes; if both changed
the same setting, yours is kept.

Home Assistant replaces the whole dashboard, or all the templates: when two people save at
the same moment, the last one erases the other. The editor therefore checks for a few seconds
that your change is still there, and makes it again if not; keep the page open during that
time.

If the connection drops while saving, the editor waits for it to come back, checks
whether the change was made, and makes it if not. After 15 seconds, a message tells
you.

### Deleting

| Action | Effect |
| --- | --- |
| Delete the Declutter Plus card from the dashboard (card menu) | Only this card is removed (Home Assistant offers *Undo*). The template is kept. |
| In the preview, delete or cut a card of the template | Removes it from the template, **for every card using it** (confirmation). |
| In the preview, delete the last card, or **Delete** in *Manage templates* | Deletes the **template** (confirmation with the number of cards using it and the templates that contain it). It goes to the trash. For a template still stored in this dashboard, the one with the same name in the system storage is kept. |

Renaming a template asks for confirmation: the Declutter Plus cards using it are
updated to the new name on every dashboard (and inside other templates, including
those of other libraries).
decluttering-card cards and `decluttering_templates` are never changed, nor are the
cards of a dashboard that has its own template with that name (see
[Upgrading from 1.x](#upgrading-from-1x)). A dashboard in YAML mode (the question names it),
or one that cannot be read at that moment (a message says so afterwards), cannot be updated:
once the page is reloaded, its cards show *Template not found* until the template is chosen
again.

### Trash

The **Trash** block at the bottom of *Manage templates* keeps the deleted
templates and replaced versions of the last 20 operations. An import that
replaces several templates counts as one operation.

- Several quick changes keep only the version from before them. The replaced version
  is always kept for an import, a restore, or when you agree to replace another
  template or a change made elsewhere.
- If a template is renamed and changed at the same time, its previous version is kept
  under the new name.
- **Restore** puts a template back into the library it came from, or into the
  dashboard it was stored in (earlier versions). If a template with that name exists,
  it is replaced after confirmation and the current version goes to the trash. A message
  tells you when this dashboard keeps its own template with that name.
- If the trash cannot be saved (connection lost…), the template is neither
  changed nor deleted, and a message tells you.
- It is stored in Home Assistant's system data, shared by all administrators.
  Beyond about 1 MB, the oldest versions are removed earlier, except those of the
  last operation.

### Export and import

- **Export** (one template) and **Export all** download a JSON file
  (`declutter-plus-….json`), also readable as YAML.
- **Import a file** reads a Declutter Plus export, a JSON object
  `{ "decluttering_templates": { … } }`, or a JSON object `{ name: template }`.
  Invalid entries are ignored. For names that already exist with a different
  content, you choose: replace them (the current versions go to the trash) or
  import them under a new name (`_import` suffix), which the templates of the file
  that contain them follow.
- **Duplicate** creates a copy named `<name>_copy`.

## Variables

Variables are **optional**. Without them, a template always shows the same
cards. They are useful to reuse one template with different values, for example
one card per room with only the entity and the name changing.

- In *Manage templates › Edit*, **Make a setting variable…** turns a setting of
  the template's cards into a variable; its current value becomes the default.
  ✕ removes a variable.
- Each Declutter Plus card sets its own values in *This card*, in the
  *Variables (optional)* block, collapsed by default.
- In the editor of a template's card, a setting linked to a variable shows its
  default value, and that is what you change. If the variable is also used elsewhere
  in the template, a question asks whether to change the value everywhere or only for
  this setting, which is then no longer linked to the variable. Without a default
  value, the value of this Declutter Plus card is changed.
- Variables follow their setting, even if the rows of a list change place, and a
  duplicated card keeps its own. A variable no longer used, because its setting or its
  card was removed, is removed too and a message names it.

## Template storage

Templates are stored in **Home Assistant's system data**
(`.storage/frontend.system_data`): usable on every dashboard, read once when
the page loads then updated live, and included in Home Assistant backups. There
is no storage to choose.

- Templates are also **backed up automatically** in the administrator's user
  data. If they are ever erased, the editor offers **Restore templates**, even if
  others have been created since.
- Deleted templates and replaced versions go to the **trash** (system data too),
  restorable from *Manage templates* (see [Trash](#trash)).
- **Templates still stored in a dashboard** (earlier versions) keep working. In
  *Manage templates*, **Move to the system storage** moves them; editing one
  moves it too. A template stays where it is if cards use it with the `library`
  option, or if a dashboard that cannot be read makes it impossible to check.
- **decluttering-card templates** (`decluttering_templates`) are never changed:
  moving or editing one copies it to the system storage, and the copy is used
  from then on. If cards of another dashboard show a different decluttering-card
  template with the same name, a question is asked first, as they would show the copy.
  The same goes for a template created, renamed, imported or restored under that name.
  A template that only exists in decluttering-card cannot be deleted from Declutter
  Plus.

### Upgrading from 1.x

Versions 1.x stored templates in a hidden dashboard. Nothing is converted
automatically: those templates keep working from that dashboard (they can still
be edited) as long as you want.

When you are ready, the home screen and *Manage templates* offer **Move to the
new storage**. The templates are copied to Home Assistant's system data, the
copy is read back and checked, and only then is the old storage removed. If the
check fails, nothing is removed and a message tells you.

- The dashboard is deleted only if it is the storage dashboard created by
  Declutter Plus 1.x (hidden from the sidebar, a single view holding only the
  generated cards).
- Otherwise, for example when the `library` option points to a regular
  dashboard, only the `declutter_plus_templates` key is removed: the dashboard
  and its views are kept, and its cards that used these templates get the `library`
  option.
- If the move is interrupted (connection lost…), **Finish the move** appears in the
  same place.
- As long as a dashboard has its own template, its cards show that one, not the one
  with the same name in the system storage.

## Card options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `template` | string | — | Template name |
| `variables` | object or list | `{}` | Variable values (list form is decluttering-compatible) |
| `library` | string | `declutter-plus` | Name of a separate template library (system data key `declutter_plus_<name>`) |
| `paste` | card config | — | Set by the paste entry, removed once the template is created |

```yaml
type: custom:declutter-plus-card
template: light_tile
variables:
  entity: light.kitchen
```

Also available: `custom:declutter-plus-element` (picture-elements),
`custom:declutter-plus-row` (entities card rows) and `custom:declutter-plus-grid`
(the 12-column grid used by templates: `cards:` list, optional `title:`, width and
height from each card's `grid_options`).

## Template format

Templates live in the system data key `declutter_plus` (`{ version: 1,
templates: { name: template }, writes: […], renames: […] }`, where `writes` numbers
the last writes and `renames` lists the renames they made, for the other open
pages); templates of earlier versions stored in a dashboard live under
`declutter_plus_templates` in its configuration. Each template has the format below
(the same in exports); the editor writes it for you:

```yaml
declutter_plus_templates:
  light_tile:
    description: Tile with brightness slider
    default:                # optional: variable default values
      entity: light.kitchen
      name: "[[entity]]"    # a default can use another variable
    fields:                 # optional: editor pickers
      entity:
        label: Light
        selector:
          entity:
            domain: light
    grid_options:           # optional: size of the Declutter Plus card
      columns: 6
    card:                   # or `element:` / `row:`
      type: custom:declutter-plus-grid
      cards:
        - type: tile
          entity: "[[entity]]"
          name: "[[name]]"
          grid_options:
            columns: 6      # and `rows` for the height
```

- A value that is exactly `"[[var]]"` is replaced by the raw value (list,
  object, number, boolean); inside text it is inserted as text.
- A variable can have any name without brackets: accents, spaces and dots are
  accepted, as with decluttering-card.
- A default value can cite other variables, but not itself: it is then shown as it
  is.
- Variables without `fields` get a guessed picker (`entity`, `icon`, `area`,
  booleans, numbers, objects → YAML).
- Older multi-card templates stored as `vertical-stack` are shown on the grid
  when a card has a width, and converted when a card is added, edited or
  removed. Their title is kept.
- A template can hold Declutter Plus cards that use other templates, but not
  itself: the card then shows a message.
- A template without `card`, `element` or `row` is reported as unreadable; it can be
  deleted in *Manage templates*.
- A template with an entity picker is suggested in Home Assistant's card picker
  when you select a matching entity.

## Migrating from decluttering-card

**Automatic offer**: each time an administrator opens the Declutter Plus editor,
the plugin looks for `decluttering_templates` in every dashboard. If some are not
in Declutter Plus yet, it offers to **Copy into Declutter Plus** (system storage, main
library even if the open card has the `library` option).

- Nothing is changed on the decluttering-card side: its templates and cards keep
  working. Delete them yourself if you wish.
- A template whose name already exists in Declutter Plus with a different
  content, or that differs from one dashboard to another, is copied with the
  `_decluttering` suffix.
- Templates already copied are not offered again, even if you edit the copy,
  unless the original decluttering-card template changes. This is shared by all
  administrators (Home Assistant system data).
- **Later** asks again next time; tick **Don't ask again** to stop the offer
  (saved in your Home Assistant user data, on every device).
- To use a copy, add a Declutter Plus card and choose the template.

Templates left in a dashboard's `decluttering_templates` are also readable
directly by Declutter Plus cards of that dashboard (shown as *This dashboard
(decluttering-card)*).
