/*
 * Declutter Plus — templates de cartes Lovelace réutilisables, stockés dans les
 * données système de Home Assistant (tous les dashboards), édités avec les popups
 * natives de Home Assistant. Compatible avec la syntaxe de decluttering-card.
 */
(function () {
  "use strict";

  const VERSION = "2.0.8";
  // repère de build, changé à chaque publication d'une même version (cache navigateur)
  const BUILD = "2026-12-26.1";
  const CARD_TAG = "declutter-plus-card";
  const PASTE_TAG = "declutter-plus-paste-card";
  const ELEMENT_TAG = "declutter-plus-element";
  const ROW_TAG = "declutter-plus-row";
  const GRID_TAG = "declutter-plus-grid";
  const GRID_TYPE = "custom:" + GRID_TAG;
  const GRID_COLUMNS = 12;
  const GRID_REFRESH_MS = [50, 300, 1000];
  const EDITOR_TAG = "declutter-plus-card-editor";
  const SHARED_DASHBOARD = "declutter-plus"; // ancien dashboard caché, identifiant de la bibliothèque
  const DEFAULT_DASHBOARD = "lovelace";
  const SYSTEM_KEY = "declutter_plus";
  const PREFS_KEY = "declutter_plus_prefs";
  const DECL_COPIED_KEY = "declutter_plus_decluttering_copied";
  const DECLUTTERING_SUFFIX = "_decluttering";
  const COPIES_KEPT = 20; // originaux copiés dont on se souvient, par nom
  const SCAN_TTL_MS = 300000;
  const USAGE_TTL_MS = 30000;
  const TRASH_KEY = "declutter_plus_trash";
  const TRASH_MAX = 20; // opérations gardées (un import qui remplace 30 templates en est une)
  const TRASH_MAX_CHARS = 1000000; // HA refuse les messages de plus de 4 Mo
  const TRASH_SESSION_MS = 600000; // une seule version précédente par template et par session
  const EXPORT_FORMAT = "declutter-plus";
  const BACKUP_KEY = "declutter_plus_backup_";
  const TEMPLATES_KEY = "declutter_plus_templates";
  const LEGACY_KEY = "decluttering_templates";
  const SCOPE_LOCAL = "local";
  const SCOPE_LEGACY = "legacy";
  const SCOPE_SHARED = "shared";
  const KINDS = ["card", "element", "row"];
  // variable : tout nom sans crochet, comme decluttering-card (accents, espaces, points)
  const VAR_RE = /\[\[([^[\]]+)\]\]/g;
  const EXACT_VAR_RE = /^\[\[([^[\]]+)\]\]$/;
  const PLAIN_VAR_RE = /^[\p{L}\p{N}_.-]+$/u;
  const NAME_RE = /^[A-Za-z0-9_-]+$/;
  const ENTITY_RE = /^[a-z0-9_]+\.[a-z0-9_]+$/;
  const CLIPBOARD_KEY = "dashboardCardClipboard";
  const TEMPLATE_TYPES = [CARD_TAG, PASTE_TAG, ELEMENT_TAG, ROW_TAG].map((tag) => "custom:" + tag);
  const MAX_VAR_PASSES = 10;
  const VALUES_MAX_CHARS = 10000000; // texte ajouté à un template par ses variables
  const THUMB_CACHE_MAX = 60;
  const PREVIEW_REFRESH_MS = 60000;
  const DOM_GUARD = 20000;
  // HA réinitialise son suivi « modifié » après un chargement asynchrone
  const DIRTY_TICKS = 40;
  const DIRTY_TICK_MS = 50;
  const YAML_SYNC_TICKS = 6;
  const UPDATE_CHECK_MS = 60000;
  const SHOW_TICKS = 100;
  const DIRTY_MARKER = "__declutter_plus_saved";
  const CHAIN_KEY = "__declutter_plus_chain";
  const SAVE_HIDE_ID = "declutter-plus-hide-save";
  const NOTICE_DELAY_MS = 1200;
  const ERR_CONNECTION_LOST = 3; // code de la bibliothèque WebSocket de HA
  const RECONNECT_MS = 15000;
  const WRITES_KEPT = 20; // numéros des dernières écritures, gardés avec les templates
  const SAVE_ATTEMPTS = 5;
  const ERASED_MS = 5000; // après un enregistrement, une autre page peut encore envoyer la version qu'elle avait lue avant
  const FALLBACK_LANG = "en";

  const STRINGS = {
    en: {
      cardName: "Declutter Plus",
      cardDescription: "Reusable card templates, available on every dashboard and edited with Home Assistant's own card editors.",
      pasteName: "Declutter Plus: paste copied card",
      pasteDescription: "Turn the card you copied (card menu > Copy) into a reusable template.",
      templateNotFound: "Template not found: {name}",
      templateUnreadable: "Unreadable template (it contains no card): {name}",
      templatesUnavailable: "Declutter Plus templates cannot be read for now: {message}",
      templateLoop: "Template \"{name}\" contains itself: remove this card from the template.",
      tooLarge: "Template \"{name}\" cannot be shown: its variables refer to one another and produce too much content.",
      kindMismatch: "Template \"{name}\" is a {kind} template.",
      addCard: "Add card",
      saveAsTemplate: "Save as template",
      importSection: "Import a section",
      importTitle: "Import the cards of a section",
      importHelp: "The cards are copied into the template; the original section is not changed. Its Declutter Plus cards are not copied.",
      importEmpty: "No section with cards to copy on this dashboard.",
      importCount: "{count} card(s)",
      imported: "{count} card(s) imported.",
      importedSkipped: "{count} Declutter Plus card(s) of the section not copied.",
      homeTitle: "Declutter Plus",
      homeIntro: "A template groups one or more cards that you build once and reuse on as many pages as you want. Edit it from any card that uses it: they all follow.",
      homePoint1: "Fill a template from the preview: pick a card, paste a copied card, or import a whole section with its containers.",
      homePoint2: "Templates are stored in Home Assistant's system data and available on every dashboard.",
      homePoint3: "Optional variables let you reuse a template with other entities.",
      homePoint4: "Original cards are never changed: a template is a copy.",
      homeCount: "{count} template(s) available",
      createTemplate: "Create a template",
      createTemplateHint: "Name it, then add cards from the preview.",
      useTemplate: "Use an existing template",
      manageTemplates: "Manage templates",
      manageMine: "Manage my templates",
      save: "Save",
      optional: "(optional)",
      updateAvailable: "Declutter Plus v{version} (build {build}) is installed. Reload the page to use it.",
      reloadNow: "Reload",
      back: "Back",
      cancel: "Cancel",
      createTitle: "New template",
      namePlaceholder: "living_room_menu",
      nameNeeded: "Enter a name to add cards from the preview.",
      nameHint: "Letters, digits, _ and - only. Cards use this name to find the template.",
      nameTaken: "A template named \"{name}\" already exists.",
      createHelpTitle: "How to fill it",
      createHelp: "Add cards from the preview on the right: \"Add card\" opens Home Assistant's card picker and \"Import a section\" copies every card and container of a section; a card copied from its menu can also be added with \"Declutter Plus: paste copied card\". Original cards are not changed. Click Save to create the template. You can then edit it from any page where a card uses it: changes apply everywhere.",
      pasteIntoCreate: "The copied card will be the first card of the template.",
      pickTitle: "Choose a template",
      manageTitle: "Manage templates",
      manageHelp: "Changes apply to every Declutter Plus card using the template.",
      cardsInTemplate: "{count} card(s)",
      unreadable: "unreadable: it contains no card",
      usedBy: "used by {count} card(s)",
      usageLoading: "counting uses…",
      usageFailed: "uses unknown",
      usagePartial: "{count} dashboard(s) could not be read.",
      usedInTemplates: "in {count} other template(s)",
      edit: "Edit",
      remove: "Delete",
      useInCard: "Use in this card",
      templateLabel: "Template",
      editHint: "Edit the cards of this template in the preview on the right: changes apply wherever it is used.",
      noVariablesCard: "This template has no variables. Add some from \"Manage templates\".",
      changeTemplate: "Change template",
      confirmRename: "Rename template \"{old}\" to \"{name}\"? {usage}\nThe Declutter Plus cards using it are updated to the new name on every dashboard.",
      renameYaml: "These dashboards are in YAML mode and cannot be updated: {names}. Their cards will keep the old name: correct it in their file.",
      renameUnmasks: "It is also contained in: {templates}. On this dashboard, a different template with the same name will take its place there.",
      renameTaken: "Nothing was changed. These dashboards already have their own template named \"{name}\" (older storage), which their cards would show instead of this one: {dashboards}. Choose another name.",
      renameUnsure: "Connection lost while renaming. Click Save again to finish: until then, cards may show \"Template not found\".",
      legacyFound: "{count} shared template(s) are still in the old storage dashboard (Declutter Plus 1.x). They keep working there.",
      legacyCopyHelp: "You can move them to Home Assistant's system data, the new storage: usable on every dashboard, updated live, included in backups. Once the copy is checked, the old storage dashboard is deleted.",
      legacyCopy: "Move to the new storage",
      moveToSystem: "Move to the system storage",
      localTemplateHelp: "This template is still stored in this dashboard (older storage). Move it to the system storage to use it on every dashboard; it will be removed from this dashboard. Editing it moves it too.",
      legacyTemplateHelp: "This template comes from decluttering-card. Moving it copies it to the system storage; the decluttering-card original is not changed.",
      legacyNotDeleted: "Templates copied to the new storage: {count}. Nothing was removed from the dashboard \"{path}\": the copy could not be checked, its templates were changed meanwhile, or the dashboard could not be changed (YAML mode?). Its 1.x templates are kept under the declutter_plus_templates key; delete the dashboard only if it is the old Declutter Plus storage dashboard.",
      legacyCopied: "Templates moved to the new storage: {count}. The copy was checked and the old storage dashboard has been deleted.",
      legacyCleaned: "Templates moved to the new storage: {count}. The copy was checked and the templates were removed from the dashboard \"{path}\"; its views were kept.",
      legacyAlready: "These templates have already been moved, from another tab or by another administrator. Nothing was changed.",
      legacyGone: "The old storage dashboard no longer exists or no longer contains templates. Nothing was changed.",
      legacyLeft: "{count} template(s) are still in the dashboard \"{path}\": they were copied to the new storage, but the move was interrupted.",
      legacyFinish: "Finish the move",
      notMoved: "Nothing was moved: other cards use this template with the option \"library: {path}\". To move all the templates of this dashboard at once, open one of those cards, then Manage templates.",
      notMovedUnread: "Nothing was moved: some dashboards could not be read, and their cards may use this template with the option \"library: {path}\". Try again later.",
      declFound: "{count} decluttering-card template(s) found in {dashboards} dashboard(s). Copy them into Declutter Plus?",
      declHelp: "They are copied to Declutter Plus templates (system storage). The original decluttering-card templates and cards are not changed and keep working; delete them yourself if you wish.",
      declCopy: "Copy into Declutter Plus",
      declLater: "Later",
      declNever: "Don't ask again",
      neverFailed: "\"Don't ask again\" could not be saved: {message}",
      declCopied: "{count} decluttering-card template(s) copied into Declutter Plus. Your decluttering-card cards still use decluttering-card: to use a copy, add a Declutter Plus card and choose the template.",
      declNotDeleted: "This card cannot be deleted from here: it is the only card of a decluttering-card template, which Declutter Plus never changes. Delete the template from the dashboard code (decluttering_templates).",
      hiddenCards: "+{count} hidden card(s)",
      hiddenCardsHint: "Hidden outside edit mode (closed pop-ups, visibility conditions).",
      popupNoHash: "Pop-up without hash",
      backupFound: "No shared template found, but a backup of {count} template(s) from {date} exists.",
      backupLost: "{count} template(s) of your backup are no longer in the storage: {names}.",
      backupRestore: "Restore templates",
      backupDiscard: "Discard them",
      confirmBackupDiscard: "Discard {count} template(s) of your backup? They can no longer be restored: {names}.",
      restored: "{count} template(s) restored.",
      confirmDeleteLocal: "This dashboard stores {count} Declutter Plus template(s). Deleting it removes them.\n\nDelete it anyway?",
      deleteCancelled: "Deletion cancelled.",
      popupHidden: "Pop-up content is hidden in edit mode. Edit this card to see it.",
      sectionLabel: "Section {index}",
      panelVariables: "Variables",
      search: "Search templates",
      noTemplates: "No template yet.",
      scopeLocal: "This dashboard",
      scopeLegacy: "This dashboard (decluttering-card)",
      scopeShared: "Shared",
      noPreview: "No preview for {kind} templates",
      fieldName: "Template name",
      fieldDescription: "Description",
      storageShared: "Stored in Home Assistant's system data: usable on every dashboard and included in Home Assistant backups.",
      defaultValue: "Default: {value}",
      templateVars: "Variable settings of the template",
      templateVarsHelp: "These card settings can be changed on each Declutter Plus card.",
      addVariable: "Make a setting variable…",
      removeVar: "Remove variable {name}",
      nonCardHelp: "This {kind} template is edited in YAML (code editor of this card).",
      cardIsVariable: "This whole card is the value of the variable \"{name}\": change that value instead.",
      confirmDelete: "Delete the Declutter Plus template \"{name}\"?\n\nIt is stored {where} and may be used by other Declutter Plus cards. {usage}\nThose cards will show \"Template not found\" once it is deleted.\n\nIt can be restored from the trash (Manage templates).",
      confirmRemoveCard: "Remove this card from the Declutter Plus template \"{name}\"?\n\nThe template is stored {where}: the change applies to every Declutter Plus card using it. {usage}",
      whereShared: "in the system storage (all dashboards)",
      whereLocal: "in this dashboard (old storage)",
      usageCount: "It is currently used by {cards} card(s) on {dashboards} dashboard(s).",
      usageTemplates: "It is also contained in {count} other template(s): {names}.",
      usageUnknown: "Its use on other dashboards could not be checked.",
      confirmOverwrite: "Another template named \"{name}\" already exists. Replace it?",
      confirmDeleteOwn: "Delete the Declutter Plus template \"{name}\" stored in this dashboard (old storage)?\n\n{usage}\nThe system storage also has a template named \"{name}\": those cards will show it instead.\n\nThe deleted template can be restored from the trash (Manage templates).",
      goesToTrash: "The replaced template goes to the trash.",
      confirmShadow: "Cards show a different template with the same name ({names}) on these dashboards: {dashboards}. They will now show this one.\n\nContinue?",
      confirmConflict: "Template \"{name}\" was changed or deleted elsewhere (another tab or another administrator) since you opened it, and the two changes cannot be combined.\n\nOK: keep your version; the other one goes to the trash.\nCancel: save nothing.",
      confirmSharedVar: "Variable \"{name}\" is also used by other settings of this template.\n\nOK: change its value everywhere.\nCancel: change only this setting, which is then no longer linked to the variable.",
      saved: "Template saved.",
      saving: "Saving…",
      notSaved: "Nothing was saved.",
      saveUnsure: "Connection lost while saving: the change may or may not have been saved. Check before trying again.",
      cardGone: "This card or its section is no longer in the dashboard: it was deleted, moved or replaced in the meantime. Nothing was saved.",
      cardOverwritten: "This card has just been changed elsewhere again: your changes are no longer in it. Refresh the page, then make them again if needed.",
      confirmAddAgain: "This card is no longer in the dashboard: it was deleted or replaced in the meantime.\n\nOK: add it again.\nCancel: save nothing.",
      confirmCardChanged: "This card was changed or replaced elsewhere (another tab or another administrator) since you opened it.\n\nOK: save your changes to it as well; if both changed the same setting, yours is kept.\nCancel: save nothing.",
      templateNeeded: "Choose or create a template first.",
      ownValueKept: "Default value changed for: {names}. This card keeps its own value, set under Variables.",
      varsRemoved: "Variable(s) removed along with their setting: {names}.",
      varsLeaving: "Variable(s) used only by this card, removed with it: {names}.",
      notLinked: "Template \"{name}\" saved, but this card could not be linked to it: set \"template: {name}\" in its code.",
      deleted: "Template deleted.",
      copied: "Card copied.",
      copiedReload: "Card copied, but Home Assistant will only offer to paste it once the page is reloaded.",
      pasteEmpty: "Nothing to paste: no card has been copied.",
      invalidName: "The name may only contain letters, digits, _ and -.",
      adminOnly: "Only administrators can edit templates.",
      dialogUnavailable: "Declutter Plus: the Home Assistant card editor could not be opened ({reason}).",
      dashboardUnavailable: "This dashboard cannot be modified from here (YAML mode?).",
      error: "Error: {message}",
      trashFailed: "Nothing was changed: the current version could not be put in the trash ({message}).",
      duplicate: "Duplicate",
      duplicated: "Template duplicated as \"{name}\".",
      exportOne: "Export",
      exportAll: "Export all",
      importFile: "Import a file",
      importDone: "{count} template(s) imported.",
      importSkipped: "{count} invalid entry(ies) ignored.",
      importNone: "No Declutter Plus or decluttering-card template found in this file.",
      importPartly: "Import incomplete: {count} template(s) imported, but not those kept in this dashboard, which could not be saved: {names} ({message}).",
      importConflict: "{count} template(s) already exist with a different content: {names}.\n\nOK: replace them (the current versions go to the trash).\nCancel: import them under a new name.",
      usedIn: "Used in",
      usedNowhere: "Not used on any dashboard.",
      placeTemplate: "Template \"{name}\"",
      defaultDashboard: "Overview",
      renamedCards: "Template renamed: {cards} card(s) updated on {dashboards} dashboard(s).",
      renameFailed: "{failed} dashboard(s) could not be read or updated (connection lost, YAML mode?): {names}. Their cards using this template show \"Template not found\": correct the name in these cards, or give the template its old name back.",
      trashTitle: "Trash",
      trashHelp: "Deleted templates and versions replaced by a change (the version before each editing session), an import or a restore can be restored. The last {max} operations are kept, shared by all administrators.",
      trashLibrary: "library {name}",
      trashDashboard: "dashboard {name}",
      trashEmpty: "The trash is empty.",
      trashDeleted: "deleted",
      trashModified: "previous version",
      restore: "Restore",
      restoredOne: "Template \"{name}\" restored.",
      restoredIn: "Template \"{name}\" restored on the \"{dashboard}\" dashboard, where it was deleted.",
      restoredBeside: "Template \"{name}\" restored for the other dashboards. This one keeps its own template of that name.",
      confirmRestore: "A template named \"{name}\" exists. Replace it with this version?\n\nThe current version goes to the trash.",
      trashClear: "Empty the trash",
      confirmTrashClear: "Empty the trash? Its templates can no longer be restored.",
      close: "Close"
    },
    fr: {
      cardName: "Declutter Plus",
      cardDescription: "Templates de cartes réutilisables, disponibles sur tous les dashboards et édités avec les éditeurs de cartes de Home Assistant.",
      pasteName: "Declutter Plus : coller la carte copiée",
      pasteDescription: "Transforme la carte copiée (menu de la carte > Copier) en template réutilisable.",
      templateNotFound: "Template introuvable : {name}",
      templateUnreadable: "Template illisible (il ne contient aucune carte) : {name}",
      templatesUnavailable: "Les templates Declutter Plus sont illisibles pour l'instant : {message}",
      templateLoop: "Le template « {name} » se contient lui-même : retirez cette carte du template.",
      tooLarge: "Le template « {name} » ne peut pas être affiché : ses variables se citent entre elles et produisent trop de contenu.",
      kindMismatch: "Le template « {name} » est de type {kind}.",
      addCard: "Ajouter une carte",
      saveAsTemplate: "Enregistrer comme template",
      importSection: "Importer une section",
      importTitle: "Importer les cartes d'une section",
      importHelp: "Les cartes sont copiées dans le template ; la section d'origine n'est pas modifiée. Ses cartes Declutter Plus ne sont pas copiées.",
      importEmpty: "Aucune section avec des cartes à copier sur ce dashboard.",
      importCount: "{count} carte(s)",
      imported: "{count} carte(s) importée(s).",
      importedSkipped: "{count} carte(s) Declutter Plus de la section non copiée(s).",
      homeTitle: "Declutter Plus",
      homeIntro: "Un template regroupe une ou plusieurs cartes, créées une fois et réutilisées sur autant de pages que vous voulez. Modifiez-le depuis n'importe quelle carte qui l'utilise : toutes suivent.",
      homePoint1: "Remplissez un template depuis l'aperçu : choisissez une carte, collez une carte copiée ou importez une section entière avec ses conteneurs.",
      homePoint2: "Les templates sont stockés dans les données système de Home Assistant et disponibles sur tous les dashboards.",
      homePoint3: "Des variables facultatives permettent de réutiliser un template avec d'autres entités.",
      homePoint4: "Les cartes d'origine ne sont jamais modifiées : un template est une copie.",
      homeCount: "{count} template(s) disponible(s)",
      createTemplate: "Créer un template",
      createTemplateHint: "Nommez-le, puis ajoutez des cartes depuis l'aperçu.",
      useTemplate: "Utiliser un template existant",
      manageTemplates: "Gérer les templates",
      manageMine: "Gérer mes templates",
      save: "Enregistrer",
      optional: "(facultatif)",
      updateAvailable: "Declutter Plus v{version} (build {build}) est installé. Rechargez la page pour l'utiliser.",
      reloadNow: "Recharger",
      back: "Retour",
      cancel: "Annuler",
      createTitle: "Nouveau template",
      namePlaceholder: "menu_salon",
      nameNeeded: "Saisissez un nom pour ajouter des cartes depuis l'aperçu.",
      nameHint: "Lettres, chiffres, _ et - uniquement. Les cartes retrouvent le template grâce à ce nom.",
      nameTaken: "Un template nommé « {name} » existe déjà.",
      createHelpTitle: "Comment le remplir",
      createHelp: "Ajoutez des cartes depuis l'aperçu à droite : « Ajouter une carte » ouvre le sélecteur de cartes de Home Assistant et « Importer une section » copie toutes les cartes et conteneurs d'une section ; une carte copiée depuis son menu s'ajoute aussi avec « Declutter Plus : coller la carte copiée ». Les cartes d'origine ne sont pas modifiées. Cliquez sur Enregistrer pour créer le template. Vous pourrez ensuite le modifier depuis n'importe quelle page où une carte l'utilise : les changements s'appliquent partout.",
      pasteIntoCreate: "La carte copiée sera la première carte du template.",
      pickTitle: "Choisir un template",
      manageTitle: "Gérer les templates",
      manageHelp: "Les modifications s'appliquent à toutes les cartes Declutter Plus qui utilisent le template.",
      cardsInTemplate: "{count} carte(s)",
      unreadable: "illisible : il ne contient aucune carte",
      usedBy: "utilisé par {count} carte(s)",
      usageLoading: "comptage des utilisations…",
      usageFailed: "utilisations inconnues",
      usagePartial: "{count} dashboard(s) n'ont pas pu être lus.",
      usedInTemplates: "dans {count} autre(s) template(s)",
      edit: "Modifier",
      remove: "Supprimer",
      useInCard: "Utiliser dans cette carte",
      templateLabel: "Template",
      editHint: "Modifiez les cartes de ce template dans l'aperçu à droite : les changements s'appliquent partout où il est utilisé.",
      noVariablesCard: "Ce template n'a pas de variable. Ajoutez-en depuis « Gérer les templates ».",
      changeTemplate: "Changer de template",
      confirmRename: "Renommer le template « {old} » en « {name} » ? {usage}\nLes cartes Declutter Plus qui l'utilisent passent au nouveau nom sur tous les dashboards.",
      renameYaml: "Ces dashboards sont en mode YAML et ne peuvent pas être mis à jour : {names}. Leurs cartes garderont l'ancien nom : corrigez-le dans leur fichier.",
      renameUnmasks: "Il est aussi contenu dans : {templates}. Sur ce dashboard, un autre template du même nom y prendra sa place.",
      renameTaken: "Rien n'a été modifié. Ces dashboards ont déjà leur propre template « {name} » (ancien stockage), que leurs cartes afficheraient à la place de celui-ci : {dashboards}. Choisissez un autre nom.",
      renameUnsure: "Connexion coupée pendant le renommage. Cliquez de nouveau sur Enregistrer pour le terminer : d'ici là, des cartes peuvent afficher « Template introuvable ».",
      legacyFound: "{count} template(s) partagé(s) sont encore dans l'ancien dashboard de stockage (Declutter Plus 1.x). Ils continuent d'y fonctionner.",
      legacyCopyHelp: "Vous pouvez les déplacer dans les données système de Home Assistant, le nouveau stockage : utilisables sur tous les dashboards, mis à jour en direct, inclus dans les sauvegardes. Une fois la copie vérifiée, l'ancien dashboard de stockage est supprimé.",
      legacyCopy: "Déplacer vers le nouveau stockage",
      moveToSystem: "Déplacer vers le stockage système",
      localTemplateHelp: "Ce template est encore stocké dans ce dashboard (ancien stockage). Déplacez-le vers le stockage système pour l'utiliser sur tous les dashboards ; il sera retiré de ce dashboard. Le modifier le déplace aussi.",
      legacyTemplateHelp: "Ce template vient de decluttering-card. Le déplacer le copie dans le stockage système ; l'original decluttering-card n'est pas modifié.",
      legacyNotDeleted: "Templates copiés dans le nouveau stockage : {count}. Rien n'a été retiré du dashboard « {path} » : la copie n'a pas pu être vérifiée, ses templates ont changé entre-temps, ou le dashboard n'a pas pu être modifié (mode YAML ?). Ses templates 1.x restent sous la clé declutter_plus_templates ; ne supprimez ce dashboard que s'il s'agit de l'ancien dashboard de stockage de Declutter Plus.",
      legacyCopied: "Templates déplacés dans le nouveau stockage : {count}. La copie a été vérifiée et l'ancien dashboard de stockage a été supprimé.",
      legacyCleaned: "Templates déplacés dans le nouveau stockage : {count}. La copie a été vérifiée et les templates ont été retirés du dashboard « {path} » ; ses vues sont conservées.",
      legacyAlready: "Ces templates ont déjà été déplacés, depuis un autre onglet ou par un autre administrateur. Rien n'a été modifié.",
      legacyGone: "L'ancien dashboard de stockage n'existe plus, ou ne contient plus de templates. Rien n'a été modifié.",
      legacyLeft: "{count} template(s) sont encore dans le dashboard « {path} » : ils ont été copiés dans le nouveau stockage, mais le déplacement a été interrompu.",
      legacyFinish: "Terminer le déplacement",
      notMoved: "Rien n'a été déplacé : d'autres cartes utilisent ce template avec l'option « library: {path} ». Pour déplacer en une fois tous les templates de ce dashboard, ouvrez une de ces cartes, puis Gérer les templates.",
      notMovedUnread: "Rien n'a été déplacé : des dashboards n'ont pas pu être lus, et leurs cartes utilisent peut-être ce template avec l'option « library: {path} ». Réessayez plus tard.",
      declFound: "{count} template(s) decluttering-card trouvé(s) dans {dashboards} dashboard(s). Les copier dans Declutter Plus ?",
      declHelp: "Ils sont copiés dans les templates de Declutter Plus (stockage système). Les templates et cartes decluttering-card d'origine ne sont pas modifiés et continuent de fonctionner ; supprimez-les vous-même si vous le souhaitez.",
      declCopy: "Copier dans Declutter Plus",
      declLater: "Plus tard",
      declNever: "Ne plus demander",
      neverFailed: "« Ne plus demander » n'a pas pu être enregistré : {message}",
      declCopied: "{count} template(s) decluttering-card copié(s) dans Declutter Plus. Vos cartes decluttering-card utilisent toujours decluttering-card : pour utiliser une copie, ajoutez une carte Declutter Plus et choisissez le template.",
      declNotDeleted: "Cette carte ne peut pas être supprimée d'ici : c'est la seule d'un template decluttering-card, que Declutter Plus ne modifie jamais. Supprimez le template dans le code du dashboard (decluttering_templates).",
      hiddenCards: "+{count} autre(s) carte(s) masquée(s)",
      hiddenCardsHint: "Masquées hors mode édition (pop-ups fermées, conditions de visibilité).",
      popupNoHash: "Pop-up sans hash",
      backupFound: "Aucun template partagé trouvé, mais une sauvegarde de {count} template(s) du {date} existe.",
      backupLost: "{count} template(s) de votre sauvegarde ne sont plus dans le stockage : {names}.",
      backupRestore: "Restaurer les templates",
      backupDiscard: "Les abandonner",
      confirmBackupDiscard: "Abandonner {count} template(s) de votre sauvegarde ? Ils ne pourront plus être restaurés : {names}.",
      restored: "{count} template(s) restauré(s).",
      confirmDeleteLocal: "Ce dashboard stocke {count} template(s) Declutter Plus. Le supprimer les efface.\n\nLe supprimer quand même ?",
      deleteCancelled: "Suppression annulée.",
      popupHidden: "Le contenu de la pop-up est masqué en mode édition. Modifiez cette carte pour le voir.",
      sectionLabel: "Section {index}",
      panelVariables: "Variables",
      search: "Rechercher un template",
      noTemplates: "Aucun template pour l'instant.",
      scopeLocal: "Ce dashboard",
      scopeLegacy: "Ce dashboard (decluttering-card)",
      scopeShared: "Partagé",
      noPreview: "Pas d'aperçu pour un template {kind}",
      fieldName: "Nom du template",
      fieldDescription: "Description",
      storageShared: "Stocké dans les données système de Home Assistant : utilisable sur tous les dashboards et inclus dans les sauvegardes Home Assistant.",
      defaultValue: "Défaut : {value}",
      templateVars: "Réglages variables du template",
      templateVarsHelp: "Ces réglages de la carte peuvent changer sur chaque carte Declutter Plus.",
      addVariable: "Rendre un réglage variable…",
      removeVar: "Retirer la variable {name}",
      nonCardHelp: "Ce template {kind} se modifie en YAML (éditeur de code de cette carte).",
      cardIsVariable: "Cette carte entière est la valeur de la variable « {name} » : changez plutôt cette valeur.",
      confirmDelete: "Supprimer le template Declutter Plus « {name} » ?\n\nIl est stocké {where} et peut être utilisé par d'autres cartes Declutter Plus. {usage}\nCes cartes afficheront « Template introuvable » une fois le template supprimé.\n\nIl pourra être restauré depuis la corbeille (Gérer les templates).",
      confirmRemoveCard: "Retirer cette carte du template Declutter Plus « {name} » ?\n\nLe template est stocké {where} : la modification s'applique à toutes les cartes Declutter Plus qui l'utilisent. {usage}",
      whereShared: "dans le stockage système (tous les dashboards)",
      whereLocal: "dans ce dashboard (ancien stockage)",
      usageCount: "Il est actuellement utilisé par {cards} carte(s) sur {dashboards} dashboard(s).",
      usageTemplates: "Il est aussi contenu dans {count} autre(s) template(s) : {names}.",
      usageUnknown: "Son utilisation sur les autres dashboards n'a pas pu être vérifiée.",
      confirmOverwrite: "Un autre template nommé « {name} » existe déjà. Le remplacer ?",
      confirmDeleteOwn: "Supprimer le template Declutter Plus « {name} » de ce dashboard (ancien stockage) ?\n\n{usage}\nLe stockage système a aussi un template « {name} » : ces cartes afficheront celui-là.\n\nLe template supprimé pourra être restauré depuis la corbeille (Gérer les templates).",
      goesToTrash: "Le template remplacé va dans la corbeille.",
      confirmShadow: "Des cartes affichent un autre template du même nom ({names}) sur ces dashboards : {dashboards}. Elles afficheront désormais celui-ci.\n\nContinuer ?",
      confirmConflict: "Le template « {name} » a été modifié ou supprimé ailleurs (autre onglet ou autre administrateur) depuis que vous l'avez ouvert, et les deux changements ne peuvent pas être réunis.\n\nOK : garder votre version ; l'autre va dans la corbeille.\nAnnuler : ne rien enregistrer.",
      confirmSharedVar: "La variable « {name} » sert aussi à d'autres réglages de ce template.\n\nOK : changer sa valeur partout.\nAnnuler : changer seulement ce réglage, qui ne sera plus lié à la variable.",
      saved: "Template enregistré.",
      saving: "Enregistrement en cours…",
      notSaved: "Rien n'a été enregistré.",
      saveUnsure: "Connexion coupée pendant l'enregistrement : la modification a peut-être été enregistrée. Vérifiez avant de recommencer.",
      cardGone: "Cette carte ou sa section n'est plus dans le dashboard : elle a été supprimée, déplacée ou remplacée entre-temps. Rien n'a été enregistré.",
      cardOverwritten: "Cette carte vient d'être de nouveau modifiée ailleurs : vos changements n'y sont plus. Actualisez la page, puis refaites-les si besoin.",
      confirmAddAgain: "Cette carte n'est plus dans le dashboard : elle a été supprimée ou remplacée entre-temps.\n\nOK : l'ajouter de nouveau.\nAnnuler : ne rien enregistrer.",
      confirmCardChanged: "Cette carte a été modifiée ou remplacée ailleurs (autre onglet ou autre administrateur) depuis que vous l'avez ouverte.\n\nOK : y enregistrer aussi vos changements ; si le même réglage a changé des deux côtés, le vôtre est gardé.\nAnnuler : ne rien enregistrer.",
      templateNeeded: "Choisissez ou créez d'abord un template.",
      ownValueKept: "Valeur par défaut changée pour : {names}. Cette carte garde sa propre valeur, réglée dans Variables.",
      varsRemoved: "Variable(s) retirée(s) avec leur réglage : {names}.",
      varsLeaving: "Variable(s) utilisée(s) par cette carte seulement, retirée(s) avec elle : {names}.",
      notLinked: "Template « {name} » enregistré, mais cette carte n'a pas pu y être reliée : indiquez « template: {name} » dans son code.",
      deleted: "Template supprimé.",
      copied: "Carte copiée.",
      copiedReload: "Carte copiée, mais Home Assistant ne proposera de la coller qu'après un rechargement de la page.",
      pasteEmpty: "Rien à coller : aucune carte n'a été copiée.",
      invalidName: "Le nom ne peut contenir que lettres, chiffres, _ et -.",
      adminOnly: "Seuls les administrateurs peuvent modifier les templates.",
      dialogUnavailable: "Declutter Plus : impossible d'ouvrir l'éditeur de cartes de Home Assistant ({reason}).",
      dashboardUnavailable: "Ce dashboard ne peut pas être modifié d'ici (mode YAML ?).",
      error: "Erreur : {message}",
      trashFailed: "Rien n'a été modifié : la version actuelle n'a pas pu être mise dans la corbeille ({message}).",
      duplicate: "Dupliquer",
      duplicated: "Template dupliqué sous le nom « {name} ».",
      exportOne: "Exporter",
      exportAll: "Tout exporter",
      importFile: "Importer un fichier",
      importDone: "{count} template(s) importé(s).",
      importSkipped: "{count} entrée(s) invalide(s) ignorée(s).",
      importNone: "Aucun template Declutter Plus ou decluttering-card dans ce fichier.",
      importPartly: "Import incomplet : {count} template(s) importé(s), mais pas ceux qui restent dans ce dashboard, dont l'enregistrement a échoué : {names} ({message}).",
      importConflict: "{count} template(s) existent déjà avec un contenu différent : {names}.\n\nOK : les remplacer (les versions actuelles vont dans la corbeille).\nAnnuler : les importer sous un nouveau nom.",
      usedIn: "Utilisé dans",
      usedNowhere: "Utilisé sur aucun dashboard.",
      placeTemplate: "Template « {name} »",
      defaultDashboard: "Aperçu",
      renamedCards: "Template renommé : {cards} carte(s) mise(s) à jour sur {dashboards} dashboard(s).",
      renameFailed: "{failed} dashboard(s) n'ont pas pu être lus ou mis à jour (connexion coupée, mode YAML ?) : {names}. Leurs cartes qui utilisent ce template affichent « Template introuvable » : corrigez le nom dans ces cartes, ou redonnez son ancien nom au template.",
      trashTitle: "Corbeille",
      trashHelp: "Les templates supprimés et les versions remplacées par une modification (la version d'avant chaque session de modifications), un import ou une restauration peuvent être restaurés. Les {max} dernières opérations sont gardées, communes à tous les administrateurs.",
      trashLibrary: "bibliothèque {name}",
      trashDashboard: "dashboard {name}",
      trashEmpty: "La corbeille est vide.",
      trashDeleted: "supprimé",
      trashModified: "version précédente",
      restore: "Restaurer",
      restoredOne: "Template « {name} » restauré.",
      restoredIn: "Template « {name} » restauré sur le dashboard « {dashboard} », où il avait été supprimé.",
      restoredBeside: "Template « {name} » restauré pour les autres dashboards. Celui-ci garde son propre template du même nom.",
      confirmRestore: "Un template nommé « {name} » existe. Le remplacer par cette version ?\n\nLa version actuelle va dans la corbeille.",
      trashClear: "Vider la corbeille",
      confirmTrashClear: "Vider la corbeille ? Ses templates ne pourront plus être restaurés.",
      close: "Fermer"
    }
  };

  // ---------------------------------------------------------------------------
  // i18n

  function resolveLang(hass) {
    let lang = "";
    try {
      lang = (hass && ((hass.locale && hass.locale.language) || hass.language)) || navigator.language || "";
    } catch (e) {}
    lang = String(lang).toLowerCase().split(/[-_]/)[0];
    return STRINGS[lang] ? lang : FALLBACK_LANG;
  }

  function t(lang, key) {
    const table = STRINGS[lang] || STRINGS[FALLBACK_LANG];
    return key in table ? table[key] : STRINGS[FALLBACK_LANG][key] || key;
  }

  function tSub(lang, key, subs) {
    return t(lang, key).replace(/\{(\w+)\}/g, function (m, k) {
      return subs && k in subs ? String(subs[k]) : m;
    });
  }

  // Libellé natif de HA quand il existe (même texte que le reste de l'interface)
  function haLabel(hass, key, lang, fallbackKey) {
    try {
      const text = hass && hass.localize && hass.localize(key);
      if (text) return text;
    } catch (e) {}
    return t(lang, fallbackKey);
  }

  // ---------------------------------------------------------------------------
  // Utilitaires

  function isObject(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
  }

  function clone(v) {
    if (v === undefined) return undefined;
    try {
      return JSON.parse(JSON.stringify(v));
    } catch (e) {
      return v;
    }
  }

  function listToObject(v) {
    // decluttering-card : liste de { nom: valeur } ; on accepte aussi un objet
    if (Array.isArray(v)) {
      const out = {};
      v.forEach(function (item) {
        if (isObject(item)) Object.assign(out, item);
      });
      return out;
    }
    return isObject(v) ? Object.assign({}, v) : {};
  }

  function hasVar(vars, name) {
    return Object.prototype.hasOwnProperty.call(vars, name);
  }

  function ownValue(object, key) {
    return hasVar(object, key) ? object[key] : undefined;
  }

  function valueToText(v) {
    return typeof v === "object" && v !== null ? JSON.stringify(v) : String(v);
  }

  function getPath(node, path) {
    let cur = node;
    for (let i = 0; i < path.length; i++) {
      if (cur === null || typeof cur !== "object") return undefined;
      cur = cur[path[i]];
    }
    return cur;
  }

  function setPath(node, path, value) {
    let cur = node;
    for (let i = 0; i < path.length - 1; i++) {
      if (cur === null || typeof cur !== "object") return false;
      cur = cur[path[i]];
    }
    if (cur === null || typeof cur !== "object") return false;
    cur[path[path.length - 1]] = value;
    return true;
  }

  // Copie de root où la valeur à cet endroit est remplacée. Tout le reste est le même, pas une copie.
  function withPath(root, path, value) {
    if (!path.length) return value;
    const list = Array.isArray(root) || (root === undefined && typeof path[0] === "number");
    const copy = list ? (root || []).slice() : Object.assign({}, root);
    copy[path[0]] = withPath(copy[path[0]], path.slice(1), value);
    return copy;
  }

  function samePath(a, b) {
    return a.length === b.length && a.every(function (k, i) {
      return String(k) === String(b[i]);
    });
  }

  // Même config, quel que soit l'ordre des clés.
  function sameConfig(a, b) {
    if (a === b) return true;
    if (a === null || b === null || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = function (o) {
      return Object.keys(o).filter(function (k) {
        return o[k] !== undefined;
      });
    };
    const own = keys(a);
    return own.length === keys(b).length && own.every(function (k) {
      return hasVar(b, k) && sameConfig(a[k], b[k]);
    });
  }

  // Chemin de target dans root : cet objet lui-même, sinon le premier qui lui est égal (deux
  // cartes d'une pile peuvent être identiques), de préférence un qui n'était pas déjà au même
  // endroit dans before. [] si c'est root, null si absent.
  function findConfigPath(root, target, before) {
    const stack = [{ node: root, path: [] }];
    let equal = null;
    let added = null;
    while (stack.length) {
      const item = stack.pop();
      if (item.node === null || typeof item.node !== "object") continue;
      if (item.node === target) return item.path;
      if ((!equal || (before && !added)) && sameConfig(item.node, target)) {
        equal = equal || item.path;
        if (before && !sameConfig(getPath(before, item.path), target)) added = item.path;
      }
      // dans l'ordre du document : le premier est lu en premier
      Object.keys(item.node)
        .reverse()
        .forEach(function (key) {
          stack.push({ node: item.node[key], path: item.path.concat(Array.isArray(item.node) ? Number(key) : key) });
        });
    }
    return added || equal;
  }

  // Même chose pour une carte telle qu'un éditeur l'a reçue : card-mod lui cache sa clé
  function findCardPath(root, shown) {
    const bare = function (config) {
      const copy = clone(config);
      walkConfig(copy, function (node) {
        delete node.card_mod;
      });
      return copy;
    };
    return findConfigPath(root, shown) || findConfigPath(bare(root), bare(shown));
  }

  // Copie de config avec ce qui a changé de before à after, trois versions de la même carte. Un réglage changé des
  // deux côtés est celui de after ; variables, taille et cartes contenues sont comparées une à une.
  function withChanges(config, before, after) {
    return mergeKeys(config, before, after, function (key, theirs, old, ours) {
      if (key === "variables" || key === "grid_options") {
        const next = mergeKeys(listToObject(theirs), listToObject(old), listToObject(ours));
        return ours === undefined && !Object.keys(next).length ? undefined : next;
      }
      if (key === "cards" && [theirs, old, ours].every(Array.isArray)) return mergeCards(theirs, old, ours);
      return key === "card" ? mergeCard(theirs, old, ours) : ours;
    });
  }

  // merge(clé, valeurs de config, de before et de after) : pour une clé changée des deux côtés
  function mergeKeys(config, before, after, merge) {
    const next = Object.assign({}, config);
    Object.keys(Object.assign({}, before, after)).forEach(function (key) {
      const [theirs, old, ours] = [config, before, after].map((x) => ownValue(x, key));
      if (sameConfig(old, ours)) return;
      const value = merge && !sameConfig(theirs, old) ? merge(key, theirs, old, ours) : ours;
      if (value === undefined) delete next[key];
      else next[key] = value;
    });
    return next;
  }

  // Carte contenue dans une autre. D'un autre type d'un côté : celle de ours
  function mergeCard(theirs, old, ours) {
    const isSame = isObject(old) && [theirs, ours].every((x) => isObject(x) && x.type === old.type);
    return isSame ? withChanges(theirs, old, ours) : ours;
  }

  // Cartes d'une pile. Ce que ours a changé, retiré ou déplacé l'est ; celles ajoutées d'un côté ou de l'autre
  // restent, après celle qui les précédait.
  function mergeCards(theirs, old, ours) {
    const [inTheirs, inOurs] = [matchRows(old, theirs, true), matchRows(old, ours, true)];
    const merged = old.map(function (card, i) {
      const [a, b] = [theirs[inTheirs[i]], ours[inOurs[i]]]; // undefined : retirée
      if (a === undefined) return sameConfig(b, card) ? undefined : b;
      return b === undefined || sameConfig(a, card) ? b : sameConfig(b, card) ? a : mergeCard(a, card, b);
    });
    const order = inOurs.filter((at) => at !== -1);
    const isMoved = order.some((at, i) => i > 0 && at < order[i - 1]);
    const [list, inList, other, inOther] = isMoved ? [ours, inOurs, theirs, inTheirs] : [theirs, inTheirs, ours, inOurs];
    // at : place dans l'autre liste
    const rows = list.map(function (card, k) {
      const i = inList.indexOf(k);
      return i === -1 ? { card: card, at: null } : { card: merged[i], at: inOther[i] };
    });
    other.forEach(function (card, k) {
      if (rows.some((row) => row.at === k)) return;
      const i = inOther.indexOf(k);
      // la même, ajoutée des deux côtés
      const same = i === -1 && rows.find((row) => row.at === null && sameConfig(row.card, card));
      if (same) same.at = k;
      else rows.splice(k ? rows.findIndex((row) => row.at === k - 1) + 1 : 0, 0, { card: i === -1 ? card : merged[i], at: k });
    });
    return rows.map((row) => row.card).filter((card) => card !== undefined);
  }

  // Passe une fois sur chaque objet d'une config, sans limite de taille.
  function walkConfig(root, visit) {
    const stack = [root];
    const seen = new Set();
    while (stack.length) {
      const node = stack.pop();
      if (node === null || typeof node !== "object" || seen.has(node)) continue;
      seen.add(node);
      visit(node);
      Object.keys(node).forEach(function (k) {
        stack.push(node[k]);
      });
    }
  }

  // Même chose pour un dashboard, ou une partie, sauf decluttering_templates, jamais modifié :
  // visit(objet, inTemplate), inTemplate = dans un template 1.x de ce dashboard.
  function walkDashboard(config, visit) {
    if (config === null || typeof config !== "object") return;
    visit(config);
    Object.keys(config).forEach(function (key) {
      if (key !== LEGACY_KEY) walkConfig(config[key], (node) => visit(node, key === TEMPLATES_KEY));
    });
  }

  function isTemplateCard(node) {
    return TEMPLATE_TYPES.indexOf(node.type) !== -1 && typeof node.template === "string";
  }

  // Nom choisi ici : lettres, chiffres, _ et -. Un template copié ou importé garde le sien.
  function isValidName(name) {
    return NAME_RE.test(name) && isStorableName(name);
  }

  function isStorableName(name) {
    return !!name.trim() && name !== "__proto__";
  }

  // Le même nom peut exister dans plusieurs bibliothèques.
  function templateId(library, name) {
    return (library || SHARED_DASHBOARD) + "/" + name;
  }

  // Cartes Declutter Plus d'une config qui ont un template
  function templateCards(root) {
    const found = [];
    walkConfig(root, function (node) {
      if (isTemplateCard(node) && node.template) found.push(node);
    });
    return found;
  }

  // Leur nombre par template : { id: nombre }
  function countTemplateCards(root) {
    const found = Object.create(null);
    templateCards(root).forEach(function (card) {
      const id = templateId(card.library, card.template);
      found[id] = (found[id] || 0) + 1;
    });
    return found;
  }

  // Ajoute à found (Set) les bibliothèques que nomment les cartes Declutter Plus d'une config
  function addLibraries(root, found) {
    walkConfig(root, function (node) {
      if (isTemplateCard(node)) found.add(node.library || SHARED_DASHBOARD);
    });
  }

  // Feuilles scalaires d'une config (hors clés « type »), candidates aux variables.
  function leafPaths(node, path, out) {
    out = out || [];
    path = path || [];
    if (Array.isArray(node)) {
      node.forEach(function (item, i) {
        leafPaths(item, path.concat(i), out);
      });
    } else if (isObject(node)) {
      Object.keys(node).forEach(function (key) {
        if (key === "type") return;
        leafPaths(node[key], path.concat(key), out);
      });
    } else if (path.length && (typeof node === "string" || typeof node === "number" || typeof node === "boolean")) {
      out.push({ path: path, value: node });
    }
    return out;
  }

  // Compte le texte ajouté par les variables : trente variables qui citent chacune deux fois la
  // suivante en donneraient un milliard, et la page se bloquerait.
  function valueCounter() {
    let left = VALUES_MAX_CHARS;
    return function (text) {
      left -= text.length;
      if (left < 0) throw new Error("variables produce too much content");
      return text;
    };
  }

  // Remplace les [[variables]]. Une chaîne réduite à « [[x]] » reprend la valeur
  // brute (objet, nombre, booléen) ; sinon la valeur est insérée comme texte. count : voir
  // valueCounter.
  function substitute(node, vars, count) {
    if (typeof node === "string") {
      const exact = node.match(EXACT_VAR_RE);
      if (exact) {
        const value = hasVar(vars, exact[1]) ? vars[exact[1]] : node;
        return value === undefined ? value : JSON.parse(count(JSON.stringify(value)));
      }
      return node.replace(VAR_RE, function (m, name) {
        return hasVar(vars, name) && vars[name] !== undefined ? count(valueToText(vars[name])) : m;
      });
    }
    if (Array.isArray(node)) {
      return node.map(function (item) {
        return substitute(item, vars, count);
      });
    }
    if (isObject(node)) {
      const out = {};
      Object.keys(node).forEach(function (key) {
        out[substitute(key, vars, count)] = substitute(node[key], vars, count);
      });
      return out;
    }
    return node;
  }

  function collectVars(node, set) {
    set = set || new Set();
    if (typeof node === "string") {
      let m;
      VAR_RE.lastIndex = 0;
      while ((m = VAR_RE.exec(node))) set.add(m[1]);
    } else if (Array.isArray(node)) {
      node.forEach(function (item) {
        collectVars(item, set);
      });
    } else if (isObject(node)) {
      Object.keys(node).forEach(function (key) {
        collectVars(key, set);
        collectVars(node[key], set);
      });
    }
    return set;
  }

  // Variables dont se servent ces parties d'un template, y compris par les valeurs que des cartes donnent aux
  // siennes : given, liste de { nom : valeur }
  function usedVars(parts, given) {
    const used = collectVars(parts);
    let size;
    do {
      size = used.size;
      given.forEach(function (values) {
        Object.keys(values).forEach((name) => used.has(name) && collectVars(values[name], used));
      });
    } while (used.size > size);
    return used;
  }

  // Un texte saisi cite une variable : une de celles du template (names), ou un nom qui en a
  // l'air. Le JavaScript de button-card, [[[ … ]]], n'en cite pas.
  function citesVariable(value, names) {
    return Array.from(collectVars(value)).some(function (name) {
      return PLAIN_VAR_RE.test(name) || names.indexOf(name) !== -1;
    });
  }

  // Variables qui se citent elles-mêmes, directement ou par une autre.
  function selfCiting(vars) {
    const cited = Object.create(null);
    Object.keys(vars).forEach(function (name) {
      cited[name] = Array.from(collectVars(vars[name])).filter(function (other) {
        return hasVar(vars, other);
      });
    });
    return Object.keys(vars).filter(function (name) {
      const seen = new Set();
      const next = cited[name].slice();
      while (next.length) {
        const other = next.pop();
        if (other === name) return true;
        if (seen.has(other)) continue;
        seen.add(other);
        next.push.apply(next, cited[other]);
      }
      return false;
    });
  }

  // Défauts + valeurs données, puis résolution des variables qui en citent d'autres. Une
  // variable qui se cite elle-même reste telle quelle : la remplacer n'aurait pas de fin.
  function resolveVariables(defaults, given, count) {
    count = count || valueCounter();
    let merged = Object.assign({}, defaults, given);
    const loops = selfCiting(merged);
    for (let i = 0; i < MAX_VAR_PASSES; i++) {
      const before = JSON.stringify(merged);
      const known = Object.assign({}, merged);
      loops.forEach(function (name) {
        delete known[name];
      });
      merged = substitute(merged, known, count);
      if (JSON.stringify(merged) === before) break;
    }
    return merged;
  }

  function normalizeTemplate(raw) {
    if (!isObject(raw)) return null;
    let kind = null;
    for (let i = 0; i < KINDS.length; i++) {
      if (isObject(raw[KINDS[i]])) {
        kind = KINDS[i];
        break;
      }
    }
    if (!kind) return null;
    return {
      kind: kind,
      config: raw[kind],
      defaults: listToObject(raw.default),
      fields: isObject(raw.fields) ? raw.fields : {},
      description: typeof raw.description === "string" ? raw.description : "",
      grid_options: isObject(raw.grid_options) ? raw.grid_options : null
    };
  }

  // Lève une exception si les variables produisent trop de contenu
  function renderTemplate(tpl, given) {
    const count = valueCounter();
    const vars = resolveVariables(tpl.defaults, given, count);
    return {
      config: substitute(tpl.config, vars, count),
      grid_options: tpl.grid_options ? substitute(tpl.grid_options, vars, count) : null
    };
  }

  function validateConfig(config) {
    if (!isObject(config)) throw new Error("Invalid configuration");
    if (config.paste !== undefined && !(isObject(config.paste) && typeof config.paste.type === "string")) {
      throw new Error("'paste' must be a card configuration");
    }
    if (config.template === undefined && !config.paste) throw new Error("'template' is required");
    if (config.template !== undefined && typeof config.template !== "string") {
      throw new Error("'template' must be a string");
    }
    if (config.variables !== undefined && config.variables !== null) {
      const v = config.variables;
      const ok = isObject(v) || (Array.isArray(v) && v.every(isObject));
      if (!ok) throw new Error("'variables' must be an object or a list of objects");
    }
    if (config.library !== undefined && typeof config.library !== "string") {
      throw new Error("'library' must be a string");
    }
  }

  function fireEvent(node, type, detail) {
    const ev = new Event(type, { bubbles: true, composed: true });
    ev.detail = detail;
    node.dispatchEvent(ev);
  }

  function isAdmin(hass) {
    return !!(hass && hass.user && hass.user.is_admin);
  }

  // Connexion coupée : la bibliothèque de HA rejette avec { error: { code, message } }.
  // Déjà coupée, elle rejette avec le seul code.
  function errorMessage(err) {
    const e = err && isObject(err.error) ? err.error : err;
    return e === ERR_CONNECTION_LOST ? "Connection lost" : (e && (e.message || e.code)) || String(err);
  }

  function isConnectionLost(err) {
    const e = err && isObject(err.error) ? err.error : err;
    return e === ERR_CONNECTION_LOST || !!(e && e.code === ERR_CONNECTION_LOST);
  }

  // Heure arrêtée pendant une coupure de connexion (RECONNECT_MS au plus) : rien n'est alors annoncé, et ce qui est
  // surveillé pendant ERASED_MS doit l'être encore à son retour
  let clock = null; // connexion suivie
  let cutAt = null; // début de la coupure en cours
  let cutTime = 0; // durée des précédentes

  function onlineTime() {
    const now = Date.now();
    return now - cutTime - (cutAt === null ? 0 : Math.min(now - cutAt, RECONNECT_MS));
  }

  function watchConnection(conn) {
    if (conn === clock || typeof conn.addEventListener !== "function") return;
    clock = conn;
    conn.addEventListener("disconnected", function () {
      if (cutAt === null) cutAt = Date.now();
    });
    conn.addEventListener("ready", function () {
      cutTime = Date.now() - onlineTime();
      cutAt = null;
    });
  }

  // Résout true au retour de la connexion, ou false après RECONNECT_MS.
  function connectionBack(hass) {
    const conn = hass.connection;
    if (!conn || conn.connected !== false || typeof conn.addEventListener !== "function") return Promise.resolve(true);
    return new Promise(function (resolve) {
      const done = function () {
        clearTimeout(timer);
        conn.removeEventListener("ready", done);
        resolve(conn.connected !== false);
      };
      const timer = setTimeout(done, RECONNECT_MS);
      conn.addEventListener("ready", done);
    });
  }

  // Résout fn(), refaite au retour de la connexion si elle était coupée (left essais). Une écriture
  // qui passe par ici doit pouvoir être faite deux fois : la première a peut-être abouti.
  function retry(hass, fn, left) {
    const tries = left || SAVE_ATTEMPTS;
    return fn().catch(function (e) {
      if (tries < 2 || !isConnectionLost(e)) throw e;
      return connectionBack(hass).then(function (back) {
        if (!back) throw e;
        return retry(hass, fn, tries - 1);
      });
    });
  }

  // Écriture ratée (error). Connexion coupée : seule la réponse s'est peut-être perdue ; résout, au
  // retour de la connexion, check() : true si l'écriture a été faite. Impossible à savoir : le dire.
  function wasWritten(hass, error, check) {
    if (!isConnectionLost(error)) throw error;
    return connectionBack(hass)
      .then(function (back) {
        if (!back) throw error;
        return retry(hass, check);
      })
      .catch(function () {
        throw Object.assign(readableError(t(resolveLang(hass), "saveUnsure")), { code: ERR_CONNECTION_LOST, unsure: true });
      });
  }

  // Erreur dont le texte s'affiche tel quel
  function readableError(text) {
    return Object.assign(new Error(text), { readable: true });
  }

  function errorText(lang, err) {
    const msg = errorMessage(err);
    if (msg === "dashboard unavailable") return t(lang, "dashboardUnavailable");
    if (err && err.readable) return msg;
    return tSub(lang, err && err.trashFailed ? "trashFailed" : "error", { message: msg });
  }

  // ---------------------------------------------------------------------------
  // Dashboard courant

  let rootHost = null;

  function isLovelace(obj) {
    return !!(obj && isObject(obj.config) && typeof obj.saveConfig === "function");
  }

  function bfsFind(root, test) {
    const queue = [root];
    let head = 0;
    while (head < queue.length && head < DOM_GUARD) {
      const el = queue[head++];
      if (!el) continue;
      try {
        if (test(el)) return el;
      } catch (e) {}
      if (el.shadowRoot) queue.push.apply(queue, el.shadowRoot.children);
      if (el.children) queue.push.apply(queue, el.children);
    }
    return null;
  }

  // Remonte depuis l'élément (shadow roots compris), sinon cherche hui-root :
  // l'éditeur vit dans une boîte de dialogue hors de l'arbre du dashboard.
  function findLovelace(start) {
    let el = start;
    let guard = 0;
    while (el && guard < 200) {
      guard++;
      try {
        if (isLovelace(el.lovelace)) return el.lovelace;
      } catch (e) {}
      el = el.parentNode || el.host;
    }
    if (rootHost && rootHost.isConnected && isLovelace(rootHost.lovelace)) return rootHost.lovelace;
    rootHost = bfsFind(document.body, function (node) {
      return node.localName === "hui-root" && isLovelace(node.lovelace);
    });
    return rootHost ? rootHost.lovelace : null;
  }

  // Presse-papiers de cartes de HA (menu « Copier ») : sessionStorage, puis localStorage.
  function readHaClipboard() {
    const stores = [];
    try {
      stores.push(window.sessionStorage, window.localStorage);
    } catch (e) {}
    for (let i = 0; i < stores.length; i++) {
      try {
        const raw = stores[i] && stores[i].getItem(CLIPBOARD_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        if (isObject(parsed) && typeof parsed.type === "string") return parsed;
      } catch (e) {}
    }
    return null;
  }

  // Copie faite par Home Assistant : il garde son presse-papiers en mémoire et ne relit
  // le stockage du navigateur qu'au chargement de la page. Il y écrit aussitôt sa copie,
  // ce qui permet de la vérifier. Résout false si la carte n'a pu être écrite que dans ce
  // stockage (elle ne sera proposée par HA qu'après rechargement).
  function copyToHaClipboard(hass, card) {
    const stored = function () {
      try {
        return window.sessionStorage.getItem(CLIPBOARD_KEY);
      } catch (e) {
        return null;
      }
    };
    try {
      window.sessionStorage.removeItem(CLIPBOARD_KEY);
    } catch (e) {}
    return askHomeAssistant(hass, fakeLovelace([card]), "ll-copy-card", function () {
      return !!stored();
    }).then(function (copied) {
      if (!copied) writeHaClipboard(card);
      return copied;
    });
  }

  function writeHaClipboard(card) {
    try {
      window.sessionStorage.setItem(CLIPBOARD_KEY, JSON.stringify(card));
    } catch (e) {}
    try {
      window.localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(card));
    } catch (e) {}
  }

  // Sections du dashboard qui contiennent des cartes (hors cartes Declutter Plus).
  function listDashboardSections(config, lang) {
    const out = [];
    if (!config || !Array.isArray(config.views)) return out;
    config.views.forEach(function (view, v) {
      const viewName = view.title || view.path || "#" + (v + 1);
      (Array.isArray(view.sections) ? view.sections : []).forEach(function (section, i) {
        const all = (Array.isArray(section.cards) ? section.cards : []).filter(function (card) {
          return isObject(card) && typeof card.type === "string";
        });
        const cards = all.filter(function (card) {
          return card.type.indexOf("custom:declutter-plus") !== 0;
        });
        if (!cards.length) return;
        const heading = cards.find(function (card) {
          return card.type === "heading" && card.heading;
        });
        const title = (heading && heading.heading) || section.title || tSub(lang, "sectionLabel", { index: i + 1 });
        out.push({ label: viewName + " › " + title, title: title, cards: cards, skipped: all.length - cards.length });
      });
    });
    return out;
  }

  function isBubblePopup(config) {
    return isObject(config) && config.type === "custom:bubble-card" && config.card_type === "pop-up";
  }

  // Encart réduit d'une pop-up Bubble Card, comme Bubble l'affiche en mode édition.
  // Dans l'aperçu de l'éditeur, Bubble afficherait la pop-up complète.
  function createPopupPlaceholder(config, lang) {
    const card = document.createElement(customElements.get("ha-card") ? "ha-card" : "div");
    card.style.cssText = "display:flex;align-items:center;gap:12px;padding:12px 16px;min-height:56px;box-sizing:border-box";
    if (customElements.get("ha-icon")) {
      const icon = document.createElement("ha-icon");
      icon.icon = "mdi:information-outline";
      icon.style.cssText = "color:var(--secondary-text-color);flex:none";
      card.appendChild(icon);
    }
    const info = document.createElement("div");
    const hash = document.createElement("div");
    hash.style.cssText = "font-weight:500;font-size:14px";
    hash.textContent = config.hash || t(lang, "popupNoHash");
    const hint = document.createElement("div");
    hint.style.cssText = "font-size:12px;color:var(--secondary-text-color)";
    hint.textContent = t(lang, "popupHidden");
    info.appendChild(hash);
    info.appendChild(hint);
    card.appendChild(info);
    return card;
  }

  // Place d'une carte facultative laissée vide, dans l'aperçu de l'éditeur.
  function createEmptyCard() {
    const card = document.createElement("div");
    card.style.cssText = "min-height:56px;box-sizing:border-box;border:1px dashed var(--divider-color);border-radius:var(--ha-card-border-radius,12px)";
    return card;
  }

  // Adresse réelle du fichier du plugin (ressource chargée par la page).
  function scriptUrl() {
    try {
      const entry = performance.getEntriesByType("resource").find(function (r) {
        return /declutter-plus\.js(\?|#|$)/.test(r.name);
      });
      return entry ? entry.name : null;
    } catch (e) {
      return null;
    }
  }

  function readVersion(url, init) {
    return fetch(url, init)
      .then(function (response) {
        return response.ok ? response.text() : "";
      })
      .then(function (text) {
        const version = (text.match(/const VERSION = "([^"]+)"/) || [])[1];
        const build = (text.match(/const BUILD = "([^"]+)"/) || [])[1];
        if (!version || !build) return null;
        return version !== VERSION || build !== BUILD ? { version: version, build: build } : null;
      });
  }

  // Mise à jour installée par HACS : la ressource Lovelace pointe vers une autre
  // adresse (?hacstag=…) que le fichier chargé. Sinon, on relit la même adresse
  // hors cache HTTP (republication), ce qui rafraîchit aussi ce cache pour F5.
  let updateCheck = null;
  let updateCheckAt = 0;

  function checkForUpdate(hass) {
    if (updateCheck && Date.now() - updateCheckAt < UPDATE_CHECK_MS) return updateCheck;
    const loaded = scriptUrl();
    if (!loaded || typeof fetch !== "function") return Promise.resolve(null);
    updateCheckAt = Date.now();
    const resources = hass && typeof hass.callWS === "function" ? hass.callWS({ type: "lovelace/resources" }) : Promise.reject();
    updateCheck = resources
      .then(function (list) {
        const entry = (Array.isArray(list) ? list : []).find(function (r) {
          return r && typeof r.url === "string" && /declutter-plus\.js(\?|#|$)/.test(r.url);
        });
        return entry ? new URL(entry.url, location.href).href : null;
      }, function () {
        return null;
      })
      .then(function (registered) {
        if (registered && registered !== loaded) return readVersion(registered);
        return readVersion(loaded, { cache: "reload" });
      })
      .catch(function () {
        return null;
      });
    return updateCheck;
  }

  // ---------------------------------------------------------------------------
  // Helpers de cartes de HA (chargés une fois)

  let helpers = null;
  let helpersPromise = null;

  function loadHelpers() {
    if (helpers) return Promise.resolve(helpers);
    if (!helpersPromise) {
      helpersPromise = Promise.resolve()
        .then(function () {
          if (typeof window.loadCardHelpers !== "function") throw new Error("loadCardHelpers unavailable");
          return window.loadCardHelpers();
        })
        .then(function (h) {
          helpers = h;
          return h;
        })
        .catch(function (e) {
          helpersPromise = null;
          throw e;
        });
    }
    return helpersPromise;
  }

  function createChild(kind, config) {
    if (kind === "element") return helpers.createHuiElement(config);
    if (kind === "row") return helpers.createRowElement(config);
    return helpers.createCardElement(config);
  }

  // Carte dans son propre conteneur hui-card, comme dans une section : les cartes
  // qui masquent leur conteneur (pop-up Bubble Card fermée) ou les conditions de
  // visibilité n'agissent que sur leur case, pas sur toute la carte Declutter Plus.
  function createHuiCard(config, hass, preview) {
    if (!customElements.get("hui-card")) return helpers.createCardElement(config);
    const el = document.createElement("hui-card");
    el.layout = "grid";
    // preview = mode édition du dashboard : Bubble Card y affiche ses pop-ups réduites
    el.preview = !!preview;
    if (hass) el.hass = hass;
    el.config = config;
    if (typeof el.load === "function") el.load();
    return el;
  }

  // ---------------------------------------------------------------------------
  // Popups natives de HA (même principe que Bubble Card)
  //
  // Un élément fantôme de HA, posé sur un dashboard factice, reçoit ll-create-card :
  // HA ouvre son sélecteur puis son éditeur de carte. L'éditeur enfant s'affiche dans
  // la boîte d'édition courante ; à sa fermeture, la popup de la carte Declutter Plus
  // est rouverte avec sa config à jour.

  function haHost() {
    try {
      return document.querySelector("home-assistant");
    } catch (e) {
      return null;
    }
  }

  // Boîte de Home Assistant, ouverte ou non (HA la garde)
  function haDialog(tag) {
    const host = haHost();
    try {
      return host && host.shadowRoot ? host.shadowRoot.querySelector(tag) : null;
    } catch (e) {
      return null;
    }
  }

  function activeEditDialog() {
    return haDialog("hui-dialog-edit-card");
  }

  // Config affichée par la boîte d'édition, avec les réglages pas encore enregistrés
  function dialogConfig() {
    const dialog = activeEditDialog();
    return dialog && dialog._params && isObject(dialog._cardConfig) ? dialog._cardConfig : null;
  }

  // Force l'état « modifié » pour que le bouton Enregistrer de HA reste actif.
  // La référence (« initial ») reçoit un marqueur : l'état diffère de la config
  // courante (Enregistrer actif), et « Annuler » restaure cette référence, donc
  // aucune demande « abandonner les modifications ».
  function forceDialogDirty(dialog) {
    try {
      const slice = dialog._dirtySlices.get("__default__");
      if (!slice || !isObject(slice.current)) return;
      if (isObject(slice.initial) && slice.initial[DIRTY_MARKER]) return;
      const initial = clone(slice.current);
      initial[DIRTY_MARKER] = true;
      slice.initial = initial;
      slice.normalizedInitial = typeof dialog._normalizeEffective === "function" ? dialog._normalizeEffective(clone(initial)) : clone(initial);
      if (typeof dialog._publishContext === "function") dialog._publishContext();
      if (typeof dialog.requestUpdate === "function") dialog.requestUpdate();
    } catch (e) {}
  }

  // Dashboard factice d'une section : HA y applique l'ajout ou la copie d'une carte
  // sans toucher au vrai dashboard.
  function fakeLovelace(cards, saveConfig) {
    return {
      config: { views: [{ path: "declutter-plus", title: "Declutter Plus", sections: [{ type: "grid", cards: cards }] }] },
      editMode: true,
      saveConfig: saveConfig || function () {
        return Promise.resolve();
      },
      showToast: function () {} // copie annoncée par le plugin
    };
  }

  // Fait traiter « ll-create-card » ou « ll-copy-card » par HA sur un dashboard factice.
  // Depuis HA 2026.11, hui-view y répond (hui-section a alors une propriété « path ») ;
  // avant, hui-section. Le second sert de repli. done() dit si HA a réagi.
  function askHomeAssistant(hass, lovelace, type, done) {
    const cardsPath = ["views", 0, "sections", 0, "cards"];
    const onView = function () {
      const host = haHost();
      if (!host || !customElements.get("hui-view")) return false;
      const view = document.createElement("hui-view");
      view.shouldUpdate = function () {
        return false; // seuls ses écouteurs servent : aucune carte à créer
      };
      view.style.display = "none";
      view.hass = hass;
      view.index = 0;
      view.lovelace = lovelace;
      host.appendChild(view);
      // attendre sa première mise à jour : avant elle, HA ne remplace pas un
      // presse-papiers déjà rempli
      return Promise.resolve(view.updateComplete)
        .then(function () {
          view.dispatchEvent(new CustomEvent(type, { detail: { path: type === "ll-copy-card" ? cardsPath.concat(0) : cardsPath } }));
          return done();
        })
        .finally(function () {
          view.remove();
        });
    };
    const onSection = function () {
      return createProxySection(hass, lovelace).then(function (section) {
        if (!section) return false;
        section._layoutElement.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail: { path: [0, 0, 0] } }));
        setTimeout(function () {
          section.remove();
        }, 0);
        return done();
      });
    };
    const ask = function (target) {
      return Promise.resolve()
        .then(target)
        .catch(function (e) {
          console.warn("[declutter-plus] " + type + " failed", e);
          return false;
        });
    };
    const viewFirst = !!customElements.get("hui-section") && "path" in document.createElement("hui-section");
    return ask(viewFirst ? onView : onSection).then(function (ok) {
      return ok || ask(viewFirst ? onSection : onView);
    });
  }

  function createProxySection(hass, lovelace) {
    const host = haHost();
    if (!host || !customElements.get("hui-section")) return Promise.resolve(null);
    const el = document.createElement("hui-section");
    el.style.display = "none";
    el.hass = hass;
    el.index = 0;
    el.viewIndex = 0;
    if ("path" in el) el.path = ["views", 0, "sections", 0]; // HA 2026.11 et plus
    el.config = lovelace.config.views[0].sections[0];
    el.lovelace = lovelace;
    host.appendChild(el);
    return Promise.resolve()
      .then(function () {
        return typeof el._initializeConfig === "function" ? el._initializeConfig() : el.updateComplete;
      })
      .then(function () {
        return el.updateComplete;
      })
      .then(function () {
        if (el._layoutElement) return el;
        el.remove();
        return null;
      })
      .catch(function (e) {
        console.warn("[declutter-plus] proxy section failed", e);
        el.remove();
        return null;
      });
  }

  // Popup native (<dialog> modal) dans parent : passe au-dessus de la boîte de Home Assistant, et
  // se ferme avec elle (bouton Retour du téléphone). onClosed : appelée à la fermeture, quelle
  // qu'en soit la cause. Renvoie { dialog, root (contenu), close }.
  function openPopup(parent, width, onClosed) {
    const page = document.documentElement;
    const dialog = document.createElement("dialog");
    dialog.style.cssText =
      "padding:0;border:none;border-radius:24px;width:" +
      width +
      ";max-height:90vh;overflow:auto;background:var(--card-background-color,#fff);color:var(--primary-text-color);" +
      "font-family:var(--ha-font-family-body,Roboto,sans-serif)";
    const host = document.createElement("div");
    const root = host.attachShadow({ mode: "open" });
    let open = true;
    // Échap ne doit fermer que cette popup : HA écoute la touche sur le document et
    // fermerait aussi sa boîte d'édition. Après un clic sur du texte ou sur un bouton
    // redessiné, le focus retombe sur la page : la touche part alors de body.
    const holdEscape = function (ev) {
      if (ev.key === "Escape" && (ev.target === document.body || ev.composedPath().indexOf(dialog) !== -1)) ev.stopPropagation();
    };
    const onOtherClosed = function (ev) {
      if (ev.detail && ev.detail.dialog === "hui-dialog-edit-card") close();
    };
    const close = function () {
      if (!open) return;
      open = false;
      page.removeEventListener("keydown", holdEscape);
      window.removeEventListener("dialog-closed", onOtherClosed, true);
      try {
        dialog.close();
      } catch (e) {}
      dialog.remove();
      if (onClosed) onClosed();
    };
    dialog.addEventListener("cancel", function (ev) {
      ev.preventDefault();
      close();
    });
    page.addEventListener("keydown", holdEscape);
    window.addEventListener("dialog-closed", onOtherClosed, true);
    dialog.appendChild(host);
    parent.appendChild(dialog);
    try {
      dialog.showModal();
    } catch (e) {
      dialog.setAttribute("open", "");
    }
    return { dialog: dialog, root: root, close: close };
  }

  // Toast natif de HA (visible aussi sur mobile, où le panneau peut être hors écran)
  function showToast(message) {
    try {
      fireEvent(haHost() || window, "hass-notification", { message: message });
    } catch (e) {}
  }

  // Répète fn tant que la boîte affiche ces paramètres : HA la rouvre après un court
  // délai, puis termine ses chargements. Minuteur plutôt que requestAnimationFrame
  // (suspendu en arrière-plan).
  function whileShown(dialog, params, ticks, fn) {
    let shown = 0;
    let waited = 0;
    const timer = setInterval(function () {
      if (dialog._params === params) {
        fn();
        if (++shown >= ticks) clearInterval(timer);
      } else if (shown || ++waited >= SHOW_TICKS) {
        clearInterval(timer);
      }
    }, DIRTY_TICK_MS);
  }

  // En mode YAML, HA garde l'éditeur de code déjà affiché, qui ne relit sa valeur
  // qu'à sa création : on y pousse la config de la carte rouverte.
  function syncDialogYaml(dialog, params) {
    whileShown(dialog, params, YAML_SYNC_TICKS, function () {
      try {
        const editor = bfsFind(dialog, function (el) {
          return el.localName === "hui-card-element-editor" && el.GUImode === false;
        });
        const yaml = editor && editor.shadowRoot && editor.shadowRoot.querySelector("ha-yaml-editor");
        if (yaml && typeof yaml.setValue === "function" && isObject(editor.value)) yaml.setValue(editor.value);
      } catch (e) {}
    });
  }

  // Change la config affichée par la boîte d'édition : change(config) en donne une nouvelle, ou
  // null pour ne rien changer. Renvoie true si elle a été changée.
  function changeDialogConfig(change) {
    const dialog = activeEditDialog();
    const editor =
      dialog && dialog._params
        ? bfsFind(dialog, function (el) {
            return el.localName === "hui-card-element-editor";
          })
        : null;
    const next = editor && isObject(editor.value) ? change(editor.value) : null;
    if (!next) return false;
    editor.value = next;
    syncDialogYaml(dialog, dialog._params);
    return true;
  }

  // Carte sans éditeur graphique (mode YAML, autre onglet d'une pile) : sa nouvelle config
  // passe par l'éditeur d'élément de la boîte. false si la carte n'y est pas retrouvée.
  function pushDialogConfig(previous, next) {
    return changeDialogConfig(function (root) {
      const path = findConfigPath(root, previous);
      return path && withPath(root, path, next);
    });
  }

  // Appelle fn à la prochaine fermeture de la boîte d'édition
  function whenClosed(fn) {
    const onClosed = function (ev) {
      if (!ev.detail || ev.detail.dialog !== "hui-dialog-edit-card") return;
      window.removeEventListener("dialog-closed", onClosed, true);
      fn();
    };
    window.addEventListener("dialog-closed", onClosed, true);
  }

  // Enregistrement à rendre à la boîte d'édition : start(isLeft) le demande. À la fin, HA annonce
  // « Enregistré » et la ferme, quoi qu'elle montre alors ; il ne doit donc pas attendre la fin si elle a
  // été, et reçoit une erreur, dont il n'affiche que le message :
  // - fermée (Annuler reste actif) : il refermerait celle qui serait ouverte. La suite est annoncée ici ;
  // - rouverte sur une autre carte, sans être fermée (Bubble Card : isLeft).
  function untilClosed(hass, start) {
    const dialog = activeEditDialog();
    const params = dialog && dialog._params;
    const lang = resolveLang(hass);
    const done = () => haLabel(hass, "ui.common.successfully_saved", lang, "saved");
    let closed = false;
    const closing = new Promise(function (_resolve, reject) {
      whenClosed(function () {
        closed = true;
        reject(new Error(t(lang, "saving")));
      });
    });
    const isLeft = () => !closed && !!dialog && dialog._params !== params;
    const saved = start(isLeft);
    const tell = (message) => closed && showToast(message);
    saved.then(() => tell(done()), (e) => tell(errorMessage(e)));
    const shown = saved.then(function (result) {
      if (isLeft()) throw new Error(done());
      return result;
    });
    return Promise.race([shown, closing]);
  }

  // Éditeurs enfants ouverts dans la boîte d'édition de HA, du plus ancien au plus récent
  // (templates imbriqués) : seul le dernier réagit à la fermeture de la boîte. Chacun y reste
  // jusqu'au retour à la carte parente.
  const openChildren = [];
  // Ceux dont la carte à ajouter est encore à choisir dans le sélecteur
  const waitingChildren = new Set();

  // opts : { hass, mode: "add" | "edit", card, ownConfig, source (config de cette carte dans la
  // boîte), target (template modifié, voir _target), onSave(card) -> Promise<nouvelle config> }.
  // Résout { ok, reason }.
  function openNativeCardDialog(opts) {
    const dialog = activeEditDialog();
    const host = haHost();
    if (!host) return Promise.resolve({ ok: false, reason: "no home-assistant" });
    if (!dialog) return Promise.resolve({ ok: false, reason: "no hui-dialog-edit-card" });
    if (!dialog._params) return Promise.resolve({ ok: false, reason: "no dialog params" });

    const parent = Object.assign({}, dialog._params);
    // config affichée par la boîte, avec les réglages changés mais pas encore enregistrés
    let rootConfig = isObject(dialog._cardConfig) ? dialog._cardConfig : parent.cardConfig;
    let ownPath = findCardPath(rootConfig, opts.source);
    if (!ownPath && isObject(rootConfig) && rootConfig.type === "custom:" + CARD_TAG) ownPath = [];
    const page = location.pathname;
    const session = dialogSession();
    if (dialog.isDirtyState) session.dirty = true;
    const childSession = newSession(session);
    const before = opts.ownConfig;
    let nextOwnConfig = null;
    let saving = Promise.resolve(); // enregistrement demandé dans l'éditeur enfant
    let otherClose = null; // closeDialog posé par un éditeur parent (Bubble Card)

    // Retour à la carte Declutter Plus. Boîte déjà fermée : HA la rouvre lui-même, ce
    // qui garde le fonctionnement du bouton Retour du navigateur ou du téléphone.
    const reopenParent = function () {
      if (otherClose) dialog.closeDialog = otherClose;
      let config = rootConfig;
      if (nextOwnConfig && ownPath) {
        config = withPath(rootConfig, ownPath, withChanges(getPath(rootConfig, ownPath), before, nextOwnConfig));
      } else if (nextOwnConfig && !sameConfig(nextOwnConfig, opts.ownConfig)) {
        showToast(tSub(resolveLang(opts.hass), "notLinked", { name: nextOwnConfig.template }));
      }
      const params = Object.assign({}, parent, { cardConfig: clone(config) });
      sessions.set(params, session);
      // la config du dashboard a pu changer (template enregistré localement)
      const ll = findLovelace(null);
      if (ll && "lovelaceConfig" in params) params.lovelaceConfig = ll.config;
      if (dialog._params) {
        dialog.showDialog(params);
      } else {
        fireEvent(host, "show-dialog", {
          dialogTag: "hui-dialog-edit-card",
          dialogImport: function () {
            return Promise.resolve();
          },
          dialogParams: params
        });
      }
      syncDialogYaml(dialog, params);
      if (nextOwnConfig) session.dirty = true;
      if (session.dirty) {
        whileShown(dialog, params, DIRTY_TICKS, function () {
          forceDialogDirty(dialog);
        });
      }
    };

    const child = {
      session: session, // celle de la carte parente
      // false si l'éditeur enfant était déjà terminé
      end: function () {
        const i = openChildren.indexOf(child);
        if (i === -1) return false;
        openChildren.splice(i, 1);
        window.removeEventListener("dialog-closed", onClosed, true);
        return true;
      },
      // config à rendre, changée depuis un éditeur ouvert par-dessus (voir followChange)
      change: function (change) {
        rootConfig = change(rootConfig);
        nextOwnConfig = change(nextOwnConfig);
        opts.ownConfig = change(opts.ownConfig);
      },
      // template renommé (voir followRename) : le template à modifier suit
      rename: function (rename) {
        const current = opts.target && opts.target.current;
        if (!current) return;
        if (rename.nested) current.found.raw = renamedCopy(current.found.raw, rename, true);
        current.given = renamedCopy(current.given, rename);
        // lui-même renommé : il est désormais dans la bibliothèque
        if (!isRenamed(current.path, current.name, rename)) return;
        current.path = rename.path;
        current.name = rename.to;
        current.found.scope = SCOPE_SHARED;
      }
    };

    // HA ferme en deux temps (animation, puis paramètres effacés et « dialog-closed »).
    // Seul cet événement couvre toutes les façons de fermer : boutons, Échap, clic à
    // côté, retour du téléphone.
    // page quittée : ne rien rouvrir par-dessus la nouvelle
    const pageLeft = function () {
      if (location.pathname === page) return false;
      openChildren.slice().forEach(function (c) {
        c.end();
      });
      return true;
    };

    const onClosed = function (ev) {
      if (!ev.detail || ev.detail.dialog !== "hui-dialog-edit-card") return;
      if (openChildren[openChildren.length - 1] !== child) return;
      setTimeout(function () {
        // boîte rouverte aussitôt par un autre éditeur (Bubble Card) : pas encore fini
        if (dialog._params || openChildren[openChildren.length - 1] !== child) return;
        window.removeEventListener("dialog-closed", onClosed, true);
        // enregistrement encore en cours : il donne la carte à rendre
        Promise.all([saving, childSession.saving]).then(goBack);
      }, 0);
    };

    // Autre carte ouverte pendant cette attente : revenir quand sa boîte sera fermée
    const goBack = function () {
      setTimeout(function () {
        if (pageLeft() || openChildren.indexOf(child) === -1) return;
        if (dialog._params || openChildren[openChildren.length - 1] !== child) whenClosed(goBack);
        else if (child.end()) reopenParent();
      }, 0);
    };

    const showChild = function (params) {
      // un éditeur parent (pop-up Bubble Card) peut surveiller closeDialog : mis de côté
      // tant que l'éditeur enfant est ouvert, rendu au retour
      if (hasVar(dialog, "closeDialog")) {
        otherClose = dialog.closeDialog;
        delete dialog.closeDialog;
      }
      openChildren.push(child);
      sessions.set(params, childSession);
      window.addEventListener("dialog-closed", onClosed, true);
      const failed = function (e) {
        console.error("[declutter-plus] cannot open card editor", e);
        if (child.end()) reopenParent();
      };
      try {
        Promise.resolve(dialog.showDialog(params)).catch(failed);
      } catch (e) {
        failed(e);
        return;
      }
      syncDialogYaml(dialog, params);
    };

    // « Declutter Plus : coller la carte copiée », choisie dans le sélecteur : c'est la carte
    // copiée que l'on ajoute
    const unwrapPaste = function (card) {
      const wrapped = isObject(card) && card.type === "custom:" + CARD_TAG && !card.template && isObject(card.paste);
      return wrapped ? card.paste : card;
    };

    // enregistrement d'une carte par l'éditeur enfant
    const saveCard = function (card) {
      if (!isObject(card)) return Promise.reject(new Error("no card to save"));
      const next = followMoves(unwrapPaste(card), openedOn(session.opening), childSession);
      const saved = trackWrite(
        Promise.resolve(opts.onSave(clone(next))).then(function (own) {
          if (own) nextOwnConfig = own;
        })
      );
      saving = saved.catch(function () {});
      return saved;
    };
    const saveChild = function (card) {
      return untilClosed(opts.hass, () => saveCard(card));
    };
    saveChild.whole = saveCard; // attendu jusqu'au bout par l'éditeur d'une carte imbriquée (_hookSave)
    saveChild.session = childSession;

    // Édition : l'éditeur enfant s'ouvre directement dans la boîte courante
    // (paramètres actuels de HA : cardConfig + saveCardConfig), sans élément fantôme.
    if (opts.mode === "edit") {
      const card = clone(opts.card);
      showChild({
        lovelaceConfig: parent.lovelaceConfig,
        saveCardConfig: saveChild,
        cardConfig: card,
        sectionConfig: { type: "grid", cards: [card] }
      });
      return Promise.resolve({ ok: true });
    }

    // Ajout : sélecteur natif, ouvert sur un dashboard factice. Une suggestion choisie
    // s'enregistre directement (sans éditeur) : HA n'affiche alors aucune erreur.
    let asked = false;
    let pendingChild = null;
    const lovelace = fakeLovelace([], function (config) {
      const cards = getPath(config, ["views", 0, "sections", 0, "cards"]) || [];
      return saveCard(cards[cards.length - 1]).catch(function (e) {
        showToast(errorMessage(e));
        throw e;
      });
    });

    // L'éditeur de la carte choisie est intercepté, puis affiché dans la boîte courante.
    // Reconnu au dashboard factice : les autres ouvertures de HA ne sont pas touchées.
    const onShow = function (ev) {
      const detail = ev.detail || {};
      if (!detail.dialogParams || detail.dialogParams.lovelaceConfig !== lovelace.config) return;
      if (detail.dialogTag === "hui-dialog-create-card") asked = true;
      if (detail.dialogTag !== "hui-dialog-edit-card") return;
      ev.stopImmediatePropagation();
      ev.stopPropagation();
      pendingChild = Object.assign({}, detail.dialogParams, { cardConfig: unwrapPaste(detail.dialogParams.cardConfig), saveCardConfig: saveChild });
    };

    const onCreateClosed = function (ev) {
      if (!ev.detail || ev.detail.dialog !== "hui-dialog-create-card") return;
      stopWatching();
      setTimeout(function () {
        waitingChildren.delete(child);
        if (pendingChild) showChild(pendingChild);
        else if (nextOwnConfig) reopenParent();
      }, 0);
    };

    const stopWatching = function () {
      host.removeEventListener("show-dialog", onShow, true);
      window.removeEventListener("dialog-closed", onCreateClosed, true);
    };

    host.addEventListener("show-dialog", onShow, true);
    window.addEventListener("dialog-closed", onCreateClosed, true);
    waitingChildren.add(child);
    return askHomeAssistant(opts.hass, lovelace, "ll-create-card", function () {
      return asked;
    }).then(function (opened) {
      if (opened) return { ok: true };
      stopWatching();
      waitingChildren.delete(child);
      return { ok: false, reason: "no answer from hui-view or hui-section" };
    });
  }

  // ---------------------------------------------------------------------------
  // Stockage partagé (données système de HA) et local

  const libraries = Object.create(null);
  const liveCards = new Set();

  function libraryEntry(path) {
    if (!libraries[path]) {
      libraries[path] = {
        path: path,
        loaded: false,
        legacy: false,
        error: null,
        templates: {},
        writes: [], // numéros des dernières écritures (voir saveShared)
        ownWrite: null, // la dernière de cette page : { id, until } (voir keepWrites)
        ownRenames: [], // renommages faits par cette page, { id, from, to, dashboard, until }
        renames: null, // numéros des renommages déjà connus (voir newRenames)
        promise: null,
        subscribed: false,
        listeners: new Set()
      };
    }
    return libraries[path];
  }

  function notifyLibrary(entry) {
    if (!entry.error) {
      Object.keys(entry.templates).forEach(function (name) {
        movesSeen[templateId(entry.path, name)] = moves.length;
      });
    }
    entry.listeners.forEach(function (fn) {
      try {
        fn(entry);
      } catch (e) {
        console.error("[declutter-plus] listener error", e);
      }
    });
  }

  // Clé des données système de Home Assistant (lisibles par tous, écrites par un
  // administrateur, abonnement aux modifications) : plus de dashboard caché. Une bibliothèque
  // nommée « trash » n'est pas la corbeille.
  function systemKey(path) {
    if (path === SHARED_DASHBOARD) return SYSTEM_KEY;
    const key = SYSTEM_KEY + "_" + path;
    return key === TRASH_KEY || key === DECL_COPIED_KEY ? SYSTEM_KEY + "/" + path : key;
  }

  // Sauvegarde des templates partagés dans les données utilisateur de HA (côté
  // serveur), pour restaurer après un effacement accidentel : { path, saved_at, templates, lost }.
  // lost : noms de ceux qui ont disparu du stockage sans avoir été supprimés ; ils sont gardés
  // jusqu'à ce que l'utilisateur les restaure ou les abandonne.
  // changed : les templates viennent d'être modifiés ; sinon (page ouverte), rien n'est réécrit
  // si la sauvegarde est à jour. erased : le stockage n'existait plus juste avant.
  const backupSignatures = Object.create(null);
  const backupWrites = Object.create(null); // écriture en cours, par bibliothèque

  function writeBackup(hass, path, templates, changed, erased) {
    if (!isAdmin(hass) || !hass.callWS) return;
    if (!Object.keys(templates).length && !changed) return; // ne pas écraser une sauvegarde par un stockage vide
    const signature = JSON.stringify(templates);
    if (backupSignatures[path] === signature) return;
    backupSignatures[path] = signature;
    backupWrites[path] = readBackup(hass, path)
      .then(function (saved) {
        if (backupSignatures[path] !== signature) return null; // templates modifiés pendant la lecture
        const missing = Object.keys(saved.templates).filter(function (name) {
          return !hasVar(templates, name);
        });
        // page ouverte, plus aucun des templates sauvegardés : le stockage a été perdu, puis
        // réutilisé par un autre administrateur
        const replaced = !changed && missing.length > 1 && missing.length === Object.keys(saved.templates).length;
        const lost = missing.filter(function (name) {
          return erased || replaced || saved.lost.indexOf(name) !== -1;
        });
        const kept = clone(templates);
        lost.forEach(function (name) {
          kept[name] = saved.templates[name];
        });
        if (sameConfig(saved.templates, kept) && saved.lost.length === lost.length) return null; // déjà à jour
        return setBackup(hass, path, kept, lost);
      })
      .catch(function (e) {
        delete backupSignatures[path];
        console.warn("[declutter-plus] backup failed", e);
      });
  }

  function setBackup(hass, path, templates, lost) {
    const value = { path: path, saved_at: new Date().toISOString(), templates: templates };
    if (lost.length) value.lost = lost;
    return hass.callWS({ type: "frontend/set_user_data", key: BACKUP_KEY + path, value: value });
  }

  function readBackup(hass, path) {
    return hass.callWS({ type: "frontend/get_user_data", key: BACKUP_KEY + path }).then(function (result) {
      const value = result && isObject(result.value) ? result.value : {};
      const lost = Array.isArray(value.lost) ? value.lost : [];
      return Object.assign({}, value, { templates: listToObject(value.templates), lost: lost });
    });
  }

  // Messages de Home Assistant arrêtés avant l'envoi, dans un onglet où le plugin est chargé :
  // - suppression d'un dashboard qui stocke des templates : confirmation demandée ;
  // - enregistrement d'une carte : retenu, puis complété (cardSaves, voir saveOnDashboard) ;
  // - autre enregistrement d'un dashboard, sauf les nôtres (ownSave) : voir upToDate ;
  // - dashboard seulement montré dans la page (onlyShown) : rien n'est envoyé.
  const guardBypass = {};
  const cardSaves = []; // cartes à enregistrer, la dernière demandée en premier : (message, send) => promesse, ou null
  const heldSaves = new Set(); // cartes en cours d'enregistrement, prévenues des autres : (config, dashboard, envoi), voir see
  let ownSave = false;
  let onlyShown = false;
  const dashboardSaves = new Map(); // nombre d'enregistrements faits par cette page, par dashboard (voir readNow)

  function installGuard(hass) {
    const conn = hass && hass.connection;
    if (!conn || conn.__declutterPlusGuard || typeof conn.sendMessagePromise !== "function") return;
    conn.__declutterPlusGuard = true;
    const original = conn.sendMessagePromise;
    conn.sendMessagePromise = function (message) {
      const args = arguments;
      const type = message && message.type;
      if (type === "lovelace/config/save" && onlyShown) return Promise.resolve(null);
      if (type === "lovelace/config/save") {
        const path = message.url_path || DEFAULT_DASHBOARD;
        const send = function () {
          dashboardSaves.set(path, (dashboardSaves.get(path) || 0) + 1);
          return original.apply(conn, args);
        };
        if (ownSave) return send();
        const held = cardSaves.reduce((found, hold) => found || hold(message, send), null);
        if (held) return held;
        const current = inCurrentPage(message.config, path);
        if (!current) return Promise.reject(readableError(t(resolveLang(hass), "cardGone")));
        const config = upToDate(current, path);
        const sent = config === message.config ? send() : saveDashboard(hass, message.url_path, config, message.config);
        heldSaves.forEach((see) => see(config, path, sent));
        return sent;
      }
      if (type !== "lovelace/dashboards/delete") return original.apply(conn, args);
      if (guardBypass[message.dashboard_id]) {
        delete guardBypass[message.dashboard_id];
        return original.apply(conn, args);
      }
      const lang = resolveLang(hass);
      return original
        .call(conn, { type: "lovelace/dashboards/list" })
        .then(function (list) {
          const dash = (Array.isArray(list) ? list : []).find(function (d) {
            return d.id === message.dashboard_id;
          });
          if (!dash) return null;
          return original.call(conn, { type: "lovelace/config", url_path: dash.url_path }).then(
            function (config) {
              return Object.keys(ownTemplates(config)).length;
            },
            function () {
              return 0;
            }
          );
        })
        .catch(function () {
          return 0;
        })
        .then(function (count) {
          if (count && !window.confirm(tSub(lang, "confirmDeleteLocal", { count: count }))) {
            return Promise.reject({ code: "cancelled", message: t(lang, "deleteCancelled") });
          }
          return original.apply(conn, args);
        });
    };
  }

  function readSystemTemplates(result) {
    const value = result && result.value;
    return isObject(value) && isObject(value.templates) ? listToObject(value.templates) : null;
  }

  // Numéros des dernières écritures (voir saveShared)
  function readWrites(result) {
    const value = result && result.value;
    return isObject(value) && Array.isArray(value.writes) ? value.writes : [];
  }

  // Templates renommés par ces écritures : { id (numéro de l'écriture), from, to }, et templates 1.x qu'elles ont mis dans
  // le stockage système, sous le même nom ou un autre : dashboard est alors celui d'où ils viennent
  function readRenames(result) {
    const value = result && result.value;
    const writes = readWrites(result);
    const list = isObject(value) && Array.isArray(value.renames) ? value.renames : [];
    return list.filter((x) => isObject(x) && !!x.from && !!x.to && writes.indexOf(x.id) !== -1);
  }

  // Ceux que cette page ne connaît pas encore. À la première lecture, ses cartes ont déjà le nouveau nom : aucun, sauf si
  // elle montre un dashboard d'avant, où un template 1.x déplacé est toujours (celui-là et les suivants).
  function newRenames(entry, result) {
    const found = readRenames(result);
    if (!entry.renames) {
      const page = findLovelace(null);
      const left = found.findIndex((x) => !!x.dashboard && !!page && isDashboard(x.dashboard, dashboardPath(page)) && hasVar(ownTemplates(page.config), x.from));
      entry.renames = new Set((left === -1 ? found : found.slice(0, left)).map((x) => x.id));
    }
    return found.filter((x) => !entry.renames.has(x.id));
  }

  // Lecture impossible (connexion coupée…) : les templates déjà connus sont gardés,
  // entry.error est renseigné et tout est relu au prochain appel ou dès que
  // l'abonnement répond de nouveau.
  function loadLibrary(hass, path, force) {
    const entry = libraryEntry(path);
    if (!hass || !hass.callWS) return Promise.resolve(entry);
    subscribeLibrary(hass, entry);
    if (entry.promise && !force) return entry.promise;
    const promise = hass
      .callWS({ type: "frontend/get_system_data", key: systemKey(path) })
      .then(function (result) {
        const templates = readSystemTemplates(result);
        entry.writes = readWrites(result);
        if (!templates) return readLegacyDashboard(hass, entry);
        receiveTemplates(entry, templates, newRenames(entry, result));
        return null;
      })
      .then(
        function () {
          entry.error = null;
          writeBackup(hass, path, entry.templates, false);
        },
        function (err) {
          entry.error = err;
          if (entry.promise === promise) entry.promise = null;
          console.warn("[declutter-plus] shared storage unavailable", err);
        }
      )
      .then(function () {
        entry.loaded = true;
        notifyLibrary(entry);
        return entry;
      });
    entry.promise = promise;
    return promise;
  }

  // Bibliothèque relue, au besoin après une coupure ; rejetée si c'est impossible
  function freshLibrary(hass, path) {
    return retry(hass, function () {
      return loadLibrary(hass, path, true).then(function (entry) {
        if (entry.error) throw entry.error;
        return entry;
      });
    });
  }

  // Charge ces bibliothèques, puis celles que nomment leurs templates. Résout leur liste.
  function loadLibraries(hass, paths) {
    const found = new Set(paths);
    const load = function (done) {
      const next = Array.from(found).slice(done.length);
      if (!next.length) return done;
      return Promise.all(
        next.map(function (path) {
          return loadLibrary(hass, path);
        })
      ).then(function (entries) {
        entries.forEach(function (entry) {
          addLibraries(entry.templates, found);
        });
        return load(done.concat(entries));
      });
    };
    return Promise.resolve(load([]));
  }

  // Templates du stockage système, et ceux qu'une autre page y a renommés (voir newRenames)
  function receiveTemplates(entry, templates, renames) {
    entry.templates = templates;
    entry.legacy = false;
    renames.forEach(function (rename) {
      entry.renames.add(rename.id);
      try {
        followOthers(entry, rename);
      } catch (e) {
        console.error("[declutter-plus] rename not followed", e);
      }
    });
  }

  function subscribeLibrary(hass, entry) {
    const conn = hass.connection;
    if (entry.subscribed || !conn || typeof conn.subscribeMessage !== "function") return;
    entry.subscribed = true;
    watchConnection(conn);
    try {
      Promise.resolve(
        conn.subscribeMessage(
          function (event) {
            const renames = newRenames(entry, event);
            keepWrites(hass, entry, readWrites(event), renames);
            if (entry.error) {
              // connexion revenue après une lecture ratée : tout relire
              loadLibrary(hass, entry.path, true);
              return;
            }
            let templates = readSystemTemplates(event);
            if (!templates) {
              // clé effacée (autre onglet) : vider, sauf avant le chargement ou
              // tant que l'ancien dashboard 1.x fait foi
              if (!entry.loaded || entry.legacy || !Object.keys(entry.templates).length) return;
              templates = {};
            }
            // templates 1.x déplacés depuis un autre onglet : à signaler même à contenu égal
            if (!entry.legacy && JSON.stringify(templates) === JSON.stringify(entry.templates)) return;
            receiveTemplates(entry, templates, renames);
            entry.loaded = true;
            notifyLibrary(entry);
          },
          { type: "frontend/subscribe_system_data", key: systemKey(entry.path) }
        )
      ).catch(function () {
        entry.subscribed = false;
      });
    } catch (e) {
      entry.subscribed = false;
    }
  }

  // Versions 1.x : templates dans le dashboard caché « declutter-plus ». Tant que
  // l'utilisateur ne les a pas déplacés vers les données système, ils y restent lus
  // et modifiés ; ce dashboard n'est supprimé qu'après une copie vérifiée
  // (copyLegacyToSystem), à la demande de l'utilisateur.
  function readLegacyDashboard(hass, entry) {
    return readDashboard(hass, entry.path).then(function (config) {
      entry.templates = ownTemplates(config);
      entry.legacy = Object.keys(entry.templates).length > 0;
    });
  }

  // Config d'un dashboard ; null s'il n'existe pas ou n'a pas été personnalisé. Les
  // autres échecs (connexion coupée…) sont rejetés.
  function readDashboard(hass, path) {
    return hass.callWS({ type: "lovelace/config", url_path: path }).catch(function (err) {
      if (err && err.code === "config_not_found") return null;
      throw err;
    });
  }

  // La même, relue par HA dans son stockage ; rejette si elle n'existe pas
  function readStored(hass, path) {
    return hass.callWS({ type: "lovelace/config", url_path: path, force: true });
  }

  // mutate(templates) modifie l'objet reçu et peut renvoyer une promesse à attendre. Résout les
  // templates écrits, ou null si le dashboard a changé entre-temps : c'est à refaire.
  function saveLegacyDashboard(hass, path, mutate) {
    const read = function () {
      return readNow(hass, path, readStored);
    };
    return read().then(function (config) {
      const before = ownTemplates(config);
      const templates = clone(before);
      // les templates changés ici sont, dans le dashboard, ceux de version
      const isIn = function (dashboard, version) {
        const stored = ownTemplates(dashboard);
        return Object.keys(Object.assign({}, before, templates)).every(function (name) {
          return sameConfig(before[name], templates[name]) || sameConfig(stored[name], version[name]);
        });
      };
      const check = function () {
        return readDashboard(hass, path).then(function (now) {
          if (isIn(now, templates)) return true;
          if (isIn(now, before)) return false;
          throw new Error("changed meanwhile"); // par quelqu'un d'autre : avant ou après nous ?
        });
      };
      const write = function (now) {
        if (!sameConfig(now, config)) return null;
        const change = function (dashboard) {
          dashboard[TEMPLATES_KEY] = templates;
        };
        return saveOwnTemplates(hass, path, config, change)
          .catch(function (e) {
            return wasWritten(hass, e, check).then(function (written) {
              if (!written) throw e;
            });
          })
          .then(function () {
            if (isShownDashboard(path)) refreshCards();
            return templates;
          });
      };
      return Promise.resolve(mutate(templates)).then(read).then(write);
    });
  }

  // Migration 1.x : copie vers les données système, vérification par relecture,
  // puis suppression de l'ancien dashboard caché seulement si la copie est identique.
  // Copie déjà faite, mais templates encore dans l'ancien dashboard (déplacement interrompu) : le
  // terminer ; ses versions qui en diffèrent vont dans la corbeille.
  // Résout { count, outcome } : « deleted » ou « cleaned » (voir removeOldStorage), « kept » (rien
  // retiré), « already » (déjà déplacés), « gone » (plus de template nulle part).
  function copyLegacyToSystem(hass, path) {
    let count = 0;
    const read = function () {
      return hass.callWS({ type: "frontend/get_system_data", key: systemKey(path) }).then(readSystemTemplates);
    };
    const copy = function (templates) {
      return hass
        .callWS({ type: "frontend/set_system_data", key: systemKey(path), value: { version: 1, templates: templates } })
        .then(read)
        .then(function (copied) {
          return !!copied && JSON.stringify(copied) === JSON.stringify(templates);
        });
    };
    const keepOthers = function (old, templates) {
      const others = Object.keys(old).filter(function (name) {
        return !sameConfig(old[name], templates[name]);
      });
      const items = others.map(function (name) {
        return trashItem(path, name, old[name], hasVar(templates, name) ? "modified" : "deleted");
      });
      return addToTrash(hass, items, true).then(function () {
        return true;
      });
    };
    // réponse perdue : l'ancien stockage a peut-être été retiré quand même
    const removed = function (error) {
      let now = null;
      const check = function () {
        return readDashboard(hass, path).then(function (config) {
          now = config;
          return !Object.keys(ownTemplates(config)).length;
        });
      };
      return Promise.resolve()
        .then(function () {
          return wasWritten(hass, error, check);
        })
        .then(function (done) {
          if (!done) throw error;
          return now ? "cleaned" : "deleted";
        });
    };
    return Promise.all([read(), readDashboard(hass, path), loadLibraries(hass, [path])])
      .then(function ([system, config]) {
        const old = clone(ownTemplates(config));
        if (path !== SHARED_DASHBOARD) nameLibrary(old, Object.keys(old), path, isInLibrary);
        count = Object.keys(old).length;
        if (!count) return system ? "already" : "gone";
        return (system ? keepOthers(old, system) : copy(old)).then(function (safe) {
          if (!safe) return "kept";
          return removeOldStorage(hass, path, config)
            .catch(removed)
            .catch(function (e) {
              console.warn("[declutter-plus] old storage not removed", e);
              if (e && e.unsure) throw e;
              return "kept";
            });
        });
      })
      .then(function (outcome) {
        return loadLibrary(hass, path, true).then(function () {
          return { count: count, outcome: outcome };
        });
      });
  }

  // Cette bibliothèque, autre que la principale, a-t-elle un template de ce nom (illisible : peut-être) ?
  // Un template 1.x d'un dashboard s'affiche aussi ailleurs : une carte qu'il contient et qui nomme une
  // telle bibliothèque la garde.
  function isInLibrary(library, name) {
    if (!library || library === SHARED_DASHBOARD) return false;
    const entry = libraryEntry(library);
    return !!entry.error || hasVar(entry.templates, name);
  }

  // Templates 1.x d'un dashboard, maintenant dans la bibliothèque path : ses cartes les affichaient
  // quelle que soit celle qu'elles nomment, elles doivent nommer celle-ci, sauf celles qui gardent la
  // leur : stays(library, name). Change root ; renvoie le nombre de cartes changées.
  function nameLibrary(root, names, path, stays) {
    let count = 0;
    walkDashboard(root, function (node) {
      if (isTemplateCard(node) && nameCard(node, names, path, stays)) count++;
    });
    return count;
  }

  function nameCard(card, names, path, stays) {
    const library = card.library || SHARED_DASHBOARD;
    if (names.indexOf(card.template) === -1 || library === path || (stays && stays(library, card.template))) return false;
    if (path === SHARED_DASHBOARD) delete card.library;
    else card.library = path;
    return true;
  }

  // `library` peut viser un dashboard ordinaire : le dashboard n'est supprimé que
  // s'il est sûrement celui créé par la 1.x ; dans tous les autres cas (doute,
  // dashboard introuvable dans la liste), seule la clé des templates est retirée.
  // Résout "deleted", "cleaned", ou "kept" si ses templates (config) ont changé pendant la copie.
  function removeOldStorage(hass, path, config) {
    return Promise.all([hass.callWS({ type: "lovelace/dashboards/list" }), readDashboard(hass, path)]).then(function ([list, now]) {
      if (!now) return "deleted";
      if (!sameConfig(ownTemplates(now), ownTemplates(config))) return "kept";
      const dash = (Array.isArray(list) ? list : []).find(function (d) {
        return d.url_path === path;
      });
      if (dash && dash.show_in_sidebar === false && isOwnStorageDashboard(now)) {
        // suppression voulue : la confirmation de installGuard ne s'applique pas
        guardBypass[dash.id] = true;
        return hass.callWS({ type: "lovelace/dashboards/delete", dashboard_id: dash.id }).then(function () {
          return "deleted";
        });
      }
      return removeTemplatesKey(hass, path).then(function () {
        return "cleaned";
      });
    });
  }

  // Dashboard de stockage créé par la 1.x : rien d'autre que `views` et la clé des
  // templates, au plus une vue, et seulement les cartes générées : markdown, titre
  // au nom d'un template, carte Declutter Plus { type, template[, library] } d'un
  // template de ce dashboard. Au moindre écart : false (dashboard gardé).
  function isOwnStorageDashboard(config) {
    if (!isObject(config)) return false;
    const keys = Object.keys(config).filter(function (k) {
      return k !== "views" && k !== TEMPLATES_KEY;
    });
    if (keys.length || !Array.isArray(config.views) || config.views.length > 1) return false;
    const names = Object.keys(ownTemplates(config));
    const generated = function (card) {
      if (!isObject(card)) return false;
      if (card.type === "markdown") return true;
      if (card.type === "heading") return names.indexOf(card.heading) !== -1;
      if (card.type !== "custom:" + CARD_TAG || names.indexOf(card.template) === -1) return false;
      return Object.keys(card).every(function (k) {
        return k === "type" || k === "template" || k === "library";
      });
    };
    return config.views.every(function (view) {
      if (!isObject(view) || (view.badges && view.badges.length)) return false;
      const cards = (Array.isArray(view.cards) ? view.cards : []).concat(
        (Array.isArray(view.sections) ? view.sections : []).reduce(function (acc, section) {
          // section sans cartes : vide si c'est une grille, inconnue sinon (refusée)
          if (isObject(section) && Array.isArray(section.cards)) return acc.concat(section.cards);
          return isObject(section) && section.type === "grid" ? acc : acc.concat([null]);
        }, [])
      );
      return cards.every(generated);
    });
  }

  // Ancien stockage 1.x de la bibliothèque principale, et non un dashboard de l'utilisateur
  function isOldStorage(path, config) {
    return path === SHARED_DASHBOARD && isOwnStorageDashboard(config);
  }

  // Retire uniquement la clé des templates 1.x d'un dashboard (vues conservées).
  function removeTemplatesKey(hass, path) {
    return readNow(hass, path, readStored).then(function (config) {
      if (!isObject(config) || !(TEMPLATES_KEY in config)) return null;
      const names = Object.keys(ownTemplates(config));
      const library = path === SHARED_DASHBOARD ? null : path;
      return saveOwnTemplates(hass, path, config, (next) => dropLocalTemplates(next, names, library), library).then(function () {
        if (library) followMove(path, names, library);
      });
    });
  }

  // Relit les templates frais et n'écrit que la clé de la bibliothèque. Les templates
  // retirés ou remplacés sont d'abord mis dans la corbeille : si elle ne peut pas être
  // lue ou écrite, rien n'est modifié. opts :
  // - noTrash : noms à ne pas y mettre (renommage) ;
  // - trash : versions à y mettre en plus, sauf si elles sont identiques ;
  // - renamed : versions d'avant d'un template renommé, à y mettre aussi ;
  // - always : garder chaque version remplacée (import, restauration), même si une
  //   autre l'a été dans la même session d'édition ;
  // - batch : opération à laquelle elles appartiennent, si ce n'est pas une nouvelle ;
  // - dashboard : écrire dans ce dashboard (1.x) même s'il n'a plus aucun template ;
  // - ids : numéros des écritures déjà envoyées pour cette modification, complétés ici ;
  // - renames : renommages que fait cette écriture (voir readRenames) ;
  // - rebase : { nom : voir noteChanges }.
  // mutate(templates, written) peut les compléter, ou lever une exception pour ne rien écrire ;
  // written : l'une de ces écritures avait été faite. Elle peut être rejouée :
  // HA remplace toute la valeur sans vérifier qu'elle n'a pas changé depuis sa lecture, et une
  // connexion coupée ne dit pas si l'écriture a été faite. Chaque écriture laisse donc son numéro
  // avec les templates (writes) : s'il n'y est pas, elle est refaite sur la version actuelle.
  function saveShared(hass, path, mutate, opts) {
    const key = systemKey(path);
    const entry = libraryEntry(path);
    const options = opts || {};
    const ids = options.ids || [];
    const read = function () {
      return hass.callWS({ type: "frontend/get_system_data", key: key });
    };
    const change = function (templates, result) {
      const before = clone(templates);
      const writes = readWrites(result);
      const written = ids.some(function (id) {
        return writes.indexOf(id) !== -1;
      });
      mutate(templates, written);
      const extra = (options.trash || []).concat(options.renamed || []).filter(function (item) {
        return JSON.stringify(item.raw) !== JSON.stringify(templates[item.name]);
      });
      return addToTrash(hass, trashDiff(before, templates, options.noTrash || [], path), options.always, options.batch, extra);
    };
    // Écrit les templates lus dans result, une fois modifiés. Résout false si c'est à refaire.
    const write = function (templates, result, erased) {
      const id = randomId();
      const before = clone(templates);
      const isIn = function (writes) {
        return writes.indexOf(id) !== -1;
      };
      return change(templates, result)
        .then(read)
        .then(function (now) {
          if (!sameConfig(now, result)) return false; // un autre onglet vient d'écrire
          ids.push(id);
          if (entry.renames) entry.renames.add(id);
          const value = { version: 1, templates: templates, writes: readWrites(now).concat(id).slice(-WRITES_KEPT) };
          const renames = readRenames(now).concat((options.renames || []).map(({ from, to, dashboard }) => Object.assign({ id: id, from: from, to: to }, dashboard ? { dashboard: dashboard } : null)));
          if (renames.length) value.renames = renames;
          return hass.callWS({ type: "frontend/set_system_data", key: key, value: value }).then(
            function () {
              return true;
            },
            function (e) {
              return wasWritten(hass, e, function () {
                return read().then(readWrites).then(isIn);
              });
            }
          );
        })
        .then(function (written) {
          if (!written) return false;
          writeBackup(hass, path, templates, true, erased);
          return loadLibrary(hass, path, true).then(function () {
            // écrasée par un autre onglet ? impossible à dire s'il a une version sans numéros
            if (!entry.error && entry.writes.length && !isIn(entry.writes)) return false;
            noteChanges("library " + path, before, templates, null, options.rebase);
            const until = onlineTime() + ERASED_MS;
            entry.ownWrite = { id: id, until: until };
            const renamed = (options.renames || []).map((x) => Object.assign({}, x, { id: id, until: until }));
            const isRedone = (x) => !!options.renames && options.renames.indexOf(x) !== -1;
            entry.ownRenames = entry.ownRenames.filter((x) => x.until > onlineTime() && !isRedone(x)).concat(renamed);
            return true;
          });
        });
    };
    const attempt = function (left) {
      return read()
        .then(function (result) {
          const system = readSystemTemplates(result);
          if (system) return write(clone(system), result, false);
          // templates 1.x pas encore déplacés : on continue d'écrire dans l'ancien dashboard. S'il
          // est illisible, rien n'est écrit : des données système masqueraient ses templates.
          return readDashboard(hass, path).then(function (config) {
            const stored = Object.keys(ownTemplates(config)).length > 0 || (!!options.dashboard && isObject(config));
            if (!stored) return write(clone(entry.templates), result, true);
            return saveLegacyDashboard(hass, path, change).then(function (templates) {
              if (!templates) return false;
              writeBackup(hass, path, templates, true);
              return loadLibrary(hass, path, true);
            });
          });
        })
        .then(
          function (done) {
            if (done) return entry;
            if (left > 1) return attempt(left - 1);
            throw readableError(t(resolveLang(hass), "notSaved"));
          },
          function (e) {
            // coupée avant l'écriture : la faire au retour de la connexion
            if (left < 2 || !isConnectionLost(e) || e.unsure) throw e;
            return connectionBack(hass).then(function (back) {
              if (!back) throw e;
              return attempt(left - 1);
            });
          }
        );
    };
    return attempt(SAVE_ATTEMPTS);
  }

  // Un autre onglet vient d'écrire une bibliothèque. S'il l'avait lue avant notre dernière écriture, elle est
  // effacée, et son numéro n'est pas dans les siens (writes) : nos modifications sont refaites sur sa version.
  // Le même template changé des deux côtés, sans pouvoir réunir les deux : question. Celui qui n'est pas gardé va
  // dans la corbeille. renames : templates que cet onglet vient de renommer.
  function keepWrites(hass, entry, writes, renames) {
    const own = entry.ownWrite;
    if (!own || own.until < onlineTime() || writes.indexOf(own.id) !== -1) return;
    entry.ownWrite = null;
    if (!writes.length) {
      // écrite par une version sans numéros : impossible de savoir si elle connaissait la nôtre. La garder, sinon
      // notre prochaine écriture, partie de cette version, passerait pour un effacement.
      delete changedTemplates["library " + entry.path];
      return;
    }
    const lang = resolveLang(hass);
    const recent = recentChanges("library " + entry.path);
    const erased = entry.ownRenames.filter((x) => x.until > onlineTime() && writes.indexOf(x.id) === -1);
    const options = { always: true, renames: erased };
    const answers = []; // { name, now, isOurs }
    // Nos changements, sous le nom actuel de chaque template
    const follow = function (templates) {
      let changes = recent;
      renames.forEach(function ({ from, to, dashboard }) {
        if (dashboard || hasVar(templates, from) || !hasVar(templates, to)) return;
        changes = changes.map((x) => (x.name === from && x.after !== undefined ? Object.assign({}, x, { name: to }) : x));
      });
      // renommé ici, changé ailleurs : il prend le nouveau nom, avec ce changement
      erased.forEach(function ({ from, to, dashboard }) {
        const [old, renamed] = [from, to].map((name) => changes.find((x) => x.name === name));
        if (dashboard || !old || !renamed || !hasVar(templates, from) || hasVar(templates, to)) return;
        options.noTrash.push(from);
        if (!old.before.some((raw) => sameConfig(raw, templates[from]))) options.renamed.push(trashItem(entry.path, to, templates[from], "modified"));
        templates[to] = templates[from];
        delete templates[from];
        changes = changes.filter((x) => x !== old).map((x) => (x === renamed ? Object.assign({}, x, { before: old.before }) : x));
      });
      return changes;
    };
    const put = function (templates) {
      options.noTrash = [];
      options.renamed = [];
      missingChanges(follow(templates), templates).forEach(function (x) {
        const { name, now, after, isBack } = x;
        // un autre template du même nom, créé des deux côtés, n'est pas une autre version du nôtre
        const isOther = x.before.every((raw) => raw === undefined);
        const both = isBack || isOther ? null : x.rebases.reduce((raw, rebase) => (raw && rebase ? rebase(raw) : null), now);
        if (isBack || both) options.noTrash.push(name);
        else if (after === undefined) return; // supprimé ici, changé ailleurs : il reste
        else {
          const answer = answers.find((y) => y.name === name && sameConfig(y.now, now));
          if (!answer) throw Object.assign(new Error(name), { conflict: x });
          if (!answer.isOurs) return;
        }
        if (both || after !== undefined) templates[name] = both || clone(after);
        else delete templates[name];
      });
    };
    const run = function () {
      return saveShared(hass, entry.path, put, options).catch(function (e) {
        if (!e || !e.conflict) throw e;
        const { name, now, after, before } = e.conflict;
        const isNew = before.every((x) => x === undefined);
        const text = tSub(lang, isNew ? "confirmOverwrite" : "confirmConflict", { name: name }) + (isNew ? "\n\n" + t(lang, "goesToTrash") : "");
        const isOurs = window.confirm(text);
        answers.push({ name: name, now: now, isOurs: isOurs });
        return (isOurs ? Promise.resolve() : addToTrash(hass, [trashItem(entry.path, name, after, "modified")], true)).then(run);
      });
    };
    trackWrite(run().catch((e) => showToast(errorText(lang, e))));
  }

  // Essais successifs d'une même modification : versions { nom: { before: version remplacée, sent:
  // contenus envoyés } } et ids, numéros des écritures (voir saveShared).
  function newTries() {
    return { versions: {}, ids: [], followed: [] };
  }

  // Version stockée d'un template, telle que la voit un brouillon déjà envoyé une fois : si l'on ne
  // sait pas ce qu'est devenue l'écriture (connexion coupée), retrouver notre propre contenu n'est
  // pas une modification faite ailleurs.
  function versionSeen(tries, name, stored) {
    const own = ownValue(tries.versions, name);
    return own && own.sent.indexOf(JSON.stringify(stored)) !== -1 ? own.before : stored;
  }

  // ---------------------------------------------------------------------------
  // Corbeille (données système, commune aux administrateurs) : derniers templates
  // supprimés et versions remplacées, restaurables depuis la gestion.
  // Élément : { id, batch, name, library, raw, reason, at[, always][, dashboard] }. dashboard : celui
  // d'où un template 1.x a été supprimé.

  function trashItem(path, name, raw, reason) {
    return { name: name, library: path, raw: clone(raw), reason: reason, at: new Date().toISOString() };
  }

  // Dashboard où remettre un template 1.x qui en a été supprimé. null : il n'existe plus, ou ses
  // templates ont été déplacés depuis dans le stockage système.
  function trashHome(hass, item) {
    if (!item.dashboard) return Promise.resolve(null);
    const system = hass.callWS({ type: "frontend/get_system_data", key: systemKey(item.dashboard) });
    return Promise.all([system, readDashboard(hass, item.dashboard)]).then(function ([result, config]) {
      return !readSystemTemplates(result) && isObject(config) ? item.dashboard : null;
    });
  }

  function trashDiff(before, after, noTrash, path) {
    const items = [];
    Object.keys(before).forEach(function (name) {
      if (noTrash.indexOf(name) !== -1) return;
      if (!hasVar(after, name)) items.push(trashItem(path, name, before[name], "deleted"));
      else if (JSON.stringify(after[name]) !== JSON.stringify(before[name])) items.push(trashItem(path, name, before[name], "modified"));
    });
    return items;
  }

  // library est absent des éléments les plus anciens
  function sameTemplate(a, b) {
    const place = function (item) {
      return item.dashboard || item.library || SHARED_DASHBOARD;
    };
    return a.name === b.name && place(a) === place(b);
  }

  function readTrash(hass) {
    return hass.callWS({ type: "frontend/get_system_data", key: TRASH_KEY }).then(function (result) {
      const value = result && result.value;
      return isObject(value) && Array.isArray(value.items) ? value.items.filter(isObject) : [];
    });
  }

  // Opération à laquelle appartient un élément
  function trashBatch(item) {
    return item.batch || item.id;
  }

  // Garde les TRASH_MAX dernières opérations, dans la limite de taille d'un message ; toujours la
  // dernière en entier, où que soient ses éléments.
  function writeTrash(hass, items) {
    const batches = [];
    const isLast = function (item) {
      return trashBatch(item) === trashBatch(items[0]);
    };
    const weigh = function (sum, item) {
      return sum + JSON.stringify(item).length;
    };
    let size = items.filter(isLast).reduce(weigh, 0);
    const kept = items.filter(function (item) {
      const batch = trashBatch(item);
      if (batches.indexOf(batch) === -1) batches.push(batch);
      if (isLast(item)) return true;
      size = weigh(size, item);
      return batches.length <= TRASH_MAX && size <= TRASH_MAX_CHARS;
    });
    return hass.callWS({ type: "frontend/set_system_data", key: TRASH_KEY, value: { version: 1, items: kept } });
  }

  function randomId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // Une opération à la fois dans la corbeille : chacune la relit, puis la réécrit en entier
  let trashReady = Promise.resolve();

  function inTrash(act) {
    const done = trashReady.then(act);
    trashReady = done.catch(function () {});
    return done;
  }

  // Un autre onglet qui l'avait lue avant une de ces écritures l'efface en faisant la sienne : un peu plus tard, les
  // éléments mis ici (recentTrash) y sont remis, à leur date. Vidée entre-temps, elle le reste.
  let recentTrash = [];
  let trashTimer = null;

  function keepTrash(hass, added) {
    recentTrash = recentTrash.concat(added);
    clearTimeout(trashTimer);
    trashTimer = setTimeout(function () {
      const check = function (items) {
        // remis en faisant un nouvel essai, un élément a changé de numéro
        const isSame = (a, b) => a.id === b.id || (sameTemplate(a, b) && a.reason === b.reason && sameConfig(a.raw, b.raw));
        // restauré par un autre onglet : ce template existe de nouveau
        const isBack = (item) => !item.dashboard && sameConfig(ownValue(libraryEntry(item.library).templates, item.name), item.raw);
        const lost = recentTrash.filter((item, i) => !isBack(item) && !items.concat(recentTrash.slice(0, i)).some((x) => isSame(x, item)));
        recentTrash = [];
        const byDate = (a, b) => Date.parse(b.at) - Date.parse(a.at);
        const isKept = items.length > 0 && lost.length > 0;
        const all = isKept ? lost.concat(items).sort(byDate) : items;
        return Promise.resolve(isKept ? writeTrash(hass, all) : null).then(function () {
          previewBus.editors.forEach((editor) => editor._seeTrash(all));
        });
      };
      // au retour de la connexion, nos modifications effacées sont d'abord refaites (keepWrites)
      retry(hass, () => readTrash(hass))
        .then(() => writesDone())
        .then(() => inTrash(() => readTrash(hass).then(check)))
        .catch(function (e) {
          console.warn("[declutter-plus] trash not checked", e);
        });
    }, ERASED_MS);
  }

  // Relit la corbeille fraîche puis ajoute en tête. Une version remplacée n'est gardée
  // qu'une fois par session d'édition : celle d'avant les modifications. Une version
  // déjà en tête pour ce template (nouvel essai après un échec) n'est pas répétée.
  // Rejette avec trashFailed si la corbeille n'a pas pu être lue ou écrite. always, sameBatch :
  // voir saveShared ; others : versions d'un autre endroit ou d'un autre nom, toujours gardées.
  function addToTrash(hass, added, always, sameBatch, others) {
    const all = (others || []).concat(added);
    if (!all.length) return Promise.resolve();
    const add = function () {
      return readTrash(hass).then(function (items) {
        const batch = sameBatch || randomId();
        const fresh = all.filter(function (item) {
          const last = items.find(function (x) {
            return sameTemplate(x, item);
          });
          const recent = last && Math.abs(Date.now() - Date.parse(last.at)) < TRASH_SESSION_MS;
          if (!recent) return true;
          if (last.reason === item.reason && JSON.stringify(last.raw) === JSON.stringify(item.raw)) return false;
          return always || added.indexOf(item) === -1 || item.reason !== "modified" || last.reason !== "modified" || !!last.always;
        });
        if (!fresh.length) return null;
        const own = fresh.map(function (item) {
          return Object.assign({ id: randomId(), batch: batch }, item, always ? { always: true } : null);
        });
        return writeTrash(hass, own.concat(items)).then(() => keepTrash(hass, own));
      });
    };
    return inTrash(add).catch(function (e) {
      throw Object.assign(new Error(errorMessage(e)), { trashFailed: true, code: isConnectionLost(e) ? ERR_CONNECTION_LOST : undefined });
    });
  }

  function removeFromTrash(hass, id) {
    const isOther = (item) => item.id !== id;
    recentTrash = recentTrash.filter(isOther);
    return inTrash(() => readTrash(hass).then((items) => writeTrash(hass, items.filter(isOther))));
  }

  function clearTrash(hass) {
    recentTrash = [];
    return inTrash(() => writeTrash(hass, []));
  }

  function sameDashboard(a, b) {
    return (a || DEFAULT_DASHBOARD) === (b || DEFAULT_DASHBOARD);
  }

  // Adresse d'un dashboard, d'après l'objet lovelace de HA ; null : inconnue
  function dashboardPath(lovelace) {
    return lovelace && lovelace.urlPath !== undefined ? lovelace.urlPath || DEFAULT_DASHBOARD : null;
  }

  // dashboard : voir dashboardPath
  function isDashboard(path, dashboard) {
    return dashboard === (path || DEFAULT_DASHBOARD);
  }

  // Dashboard affiché par la page
  function isShownDashboard(path) {
    return isDashboard(path, dashboardPath(findLovelace(null)));
  }

  // Templates 1.x d'un dashboard : ses cartes affichent ceux-là, même si le stockage système en a
  // du même nom.
  function ownTemplates(config) {
    return listToObject(isObject(config) ? config[TEMPLATES_KEY] : null);
  }

  // Dashboard tel que Home Assistant le montre (normalize-lovelace-config.ts) : l'ancien titre d'une section y
  // est devenu une carte, et les badges vides n'y sont plus. Le serveur garde l'ancienne forme jusqu'à
  // l'enregistrement suivant. full : comme HA 2026.11 et plus, qui retire tout ce qui est vide et donne un type
  // à chaque badge.
  function asPage(config, full) {
    const change = function (x, key, item) {
      if (Array.isArray(x[key])) x[key] = (full || key === "badges" ? x[key].filter(Boolean) : x[key]).map(item || ((y) => y));
    };
    const badge = function (x) {
      if (!full) return x;
      return Object.assign({ type: "entity" }, typeof x === "string" ? { entity: x, show_name: true } : x);
    };
    const section = function (x) {
      if (!isObject(x)) return x;
      const next = Object.assign({}, x);
      const isStrategy = "strategy" in x;
      if (x.title) {
        if (!isStrategy) next.cards = [{ type: "heading", heading: x.title }].concat(x.cards || []);
        delete next.title;
      }
      if (full && !isStrategy) {
        change(next, "cards");
        change(next, "sections", section);
      }
      return next;
    };
    const view = function (x) {
      if (!isObject(x) || "strategy" in x) return x;
      const next = Object.assign({}, x);
      change(next, "badges", badge);
      change(next, "cards");
      change(next, "sections", section);
      return next;
    };
    if (!isObject(config) || "strategy" in config) return config;
    const next = Object.assign({}, config);
    change(next, "views", view);
    return next;
  }

  // La page montre-t-elle ces deux versions d'un dashboard de la même façon ?
  function isSamePage(a, b) {
    return sameConfig(asPage(a, true), asPage(b, true));
  }

  // Enregistrement fait par le plugin (send) : installGuard l'envoie tel quel
  function sendOwn(send) {
    ownSave = true;
    try {
      return Promise.resolve(send());
    } finally {
      ownSave = false;
    }
  }

  // Versions du dashboard que la page montrait et que le plugin a remplacées : une boîte de Home Assistant
  // ouverte avant garde la sienne (voir inCurrentPage)
  const replacedPages = new WeakSet();

  // Remplace la version que la page montre, et l'enregistre
  function saveOnPage(page, config) {
    replacedPages.add(page.config);
    return page.saveConfig(config);
  }

  // Montre une version du dashboard dans la page, sans l'enregistrer (installGuard)
  function showOnPage(page, config) {
    onlyShown = true;
    try {
      Promise.resolve(saveOnPage(page, config)).catch(function () {});
    } finally {
      onlyShown = false;
    }
  }

  // HA relit le dashboard au retour de la connexion : lue juste avant un enregistrement (sent, celui de
  // config, qui vient de partir), la version d'avant (before) peut revenir dans la page, qui la réécrirait plus
  // tard. Enregistrée depuis, elle est voulue (↶ de HA).
  function refreshPage(sent, path, config, before) {
    const dashboard = path || DEFAULT_DASHBOARD;
    const saves = dashboardSaves.get(dashboard);
    return sent.then(function () {
      const page = isShownDashboard(path) && dashboardSaves.get(dashboard) === saves ? findLovelace(null) : null;
      const now = page && (page.rawConfig || page.config);
      const isOld = now && isSamePage(now, before) && !isSamePage(now, config);
      return isOld ? sendOwn(() => saveOnPage(page, config)) : null;
    });
  }

  // HA n'annonce pas ses propres enregistrements comme un changement fait ailleurs : le prochain changement
  // du dashboard ouvert (opening) est-il le nôtre ?
  function expectOwnChange(opening, isOwn) {
    const root = opening.root && opening.root.getRootNode();
    const panel = root && root.host;
    if (panel && typeof panel._ignoreNextUpdateEvent === "boolean") panel._ignoreNextUpdateEvent = isOwn;
  }

  // Étapes de ↶ de Home Assistant (undo-redo-controller.ts), dans le dashboard ouvert (opening) : liste
  // { location (vue), config }, la prochaine rendue à la fin. null : inconnues
  function undoSteps(opening) {
    const controller = opening.root && opening.root._undoRedoController;
    return controller && Array.isArray(controller._undoStack) ? controller._undoStack : null;
  }

  // Enregistre un dashboard, qui contenait before ; celui de la page par l'objet lovelace, dont la
  // config en mémoire serait sinon périmée. opened : son objet lovelace, à donner s'il n'est peut-être
  // plus affiché (HA garde en mémoire le dashboard par défaut).
  function saveDashboard(hass, path, config, before, opened) {
    const lovelace = opened || (isShownDashboard(path) ? findLovelace(null) : null);
    const saved = lovelace
      ? refreshPage(sendOwn(() => saveOnPage(lovelace, config)), path, config, before)
      : sendOwn(() => hass.callWS({ type: "lovelace/config/save", url_path: path, config: config }));
    const recount = function () {
      usageScan = null; // ses cartes ou ses templates ont changé
    };
    saved.then(recount, recount);
    return saved;
  }

  // Change les templates 1.x d'un dashboard, qui contenait config : change(copie). library : bibliothèque où sont
  // maintenant ceux qui en sont retirés (voir dropLocalTemplates)
  function saveOwnTemplates(hass, path, config, change, library) {
    const next = clone(config);
    change(next);
    const dashboard = path || DEFAULT_DASHBOARD;
    const place = "dashboard " + dashboard;
    // l'ancienne version de ces templates est-elle revenue ? (voir ifErased)
    const again = function (now) {
      const lost = missingChanges(recentChanges(place), ownTemplates(now)).filter((x) => x.isBack);
      if (!isObject(now) || !lost.length) return false;
      const fixed = clone(now);
      lost.forEach(function (x) {
        if (x.after === undefined) dropLocalTemplates(fixed, [x.name], x.library);
        else fixed[TEMPLATES_KEY] = Object.assign(ownTemplates(fixed), { [x.name]: clone(x.after) });
      });
      return saveDashboard(hass, path, fixed, now).then(() => true);
    };
    const saved = saveDashboard(hass, path, next, config).then(function () {
      noteChanges(place, ownTemplates(config), ownTemplates(next), library);
      ownChanges.push({ dashboard: dashboard, before: config[TEMPLATES_KEY], change: change });
    });
    ifErased(hass, path, saved, () => retry(hass, () => readNow(hass, path).then(again)));
    return saved;
  }

  // Templates changés par cette page depuis moins de ERASED_MS, dans une bibliothèque ou un dashboard (place) :
  // { nom : { name, before (versions d'avant), after (undefined : supprimé), until (voir onlineTime), library, rebases } }.
  // library : voir dropLocalTemplates ; rebases : pour chaque modification, rebase(version) la refait sur une autre
  // version, ou null.
  const changedTemplates = Object.create(null);

  function noteChanges(place, before, after, library, rebase) {
    const known = (changedTemplates[place] = changedTemplates[place] || Object.create(null));
    Object.keys(Object.assign({}, before, after)).forEach(function (name) {
      const [old, now] = [ownValue(before, name), ownValue(after, name)];
      if (sameConfig(old, now)) return;
      const last = known[name] && known[name].until > onlineTime() ? known[name] : { before: [], rebases: [] };
      known[name] = {
        name: name,
        before: last.before.concat([old]),
        after: now,
        until: onlineTime() + ERASED_MS,
        library: library,
        rebases: last.rebases.concat([ownValue(rebase || {}, name)])
      };
    });
  }

  function recentChanges(place) {
    return Object.values(changedTemplates[place] || {}).filter((x) => x.until > onlineTime());
  }

  // Parmi ces modifications, celles que templates n'a pas. isBack : il a une version d'avant, écrite par une page qui
  // ne connaissait pas la nôtre ; sinon ce template a été changé aussi ailleurs (now).
  function missingChanges(changes, templates) {
    return changes
      .map((x) => Object.assign({}, x, { now: ownValue(templates, x.name) }))
      .filter((x) => !sameConfig(x.now, x.after))
      .map((x) => Object.assign(x, { isBack: x.before.some((old) => sameConfig(old, x.now)) }));
  }

  // Prévient dashboardWatchers de chaque enregistrement d'un dashboard, par n'importe quelle page ; null : lesquels,
  // on ne le sait pas
  const dashboardWatchers = new Set();

  function watchDashboards(hass) {
    const conn = hass.connection;
    if (!conn || conn.__declutterPlusWatch || typeof conn.subscribeEvents !== "function") return;
    conn.__declutterPlusWatch = true;
    const tell = (dashboard) => dashboardWatchers.forEach((see) => see(dashboard));
    Promise.resolve()
      .then(() => conn.subscribeEvents((event) => tell(((event && event.data) || {}).url_path || DEFAULT_DASHBOARD), "lovelace_updated"))
      .then(function () {
        // rien n'est annoncé pendant une coupure : à son retour, tous ont pu changer
        if (typeof conn.addEventListener === "function") conn.addEventListener("ready", () => tell(null));
      })
      .catch(function () {
        conn.__declutterPlusWatch = false;
      });
  }

  // Home Assistant remplace tout le dashboard sans vérifier qu'il n'a pas changé depuis sa lecture : une autre
  // page, qui l'avait lu avant notre enregistrement (sent, qui vient de partir), l'efface en faisant le sien.
  // Chaque enregistrement annoncé jusqu'à ERASED_MS après est donc vérifié : again(count) relit le dashboard, y
  // refait notre changement s'il n'y est plus, et résout alors true. count() : nombre d'enregistrements faits depuis
  // le nôtre, Infinity s'il est inconnu. Résout à la fin de cette surveillance.
  function ifErased(hass, path, sent, again) {
    return new Promise(function (resolve) {
      let news = 0; // enregistrements annoncés, pas encore vérifiés
      let since = 0; // tous ceux annoncés depuis le dernier des nôtres
      let isBusy = true; // pas avant la fin du nôtre
      let left = SAVE_ATTEMPTS;
      let timer = null;
      let limit = 0; // connexion revenue plus tard : ce qui manque a pu être retiré exprès
      const stop = function () {
        clearTimeout(timer);
        dashboardWatchers.delete(see);
        resolve();
      };
      const end = function () {
        const isOffline = !!hass.connection && hass.connection.connected === false;
        if (isOffline && Date.now() < limit) timer = setTimeout(end, ERASED_MS);
        else stop();
      };
      const wait = function () {
        clearTimeout(timer);
        timer = setTimeout(end, ERASED_MS);
        limit = Date.now() + ERASED_MS + RECONNECT_MS;
      };
      const check = function () {
        if (isBusy || !news) return;
        isBusy = true;
        news = 0;
        again(() => since).then(
          function (redone) {
            isBusy = false;
            if (redone && !--left) return stop();
            if (redone) {
              since = Math.max(0, news - 1);
              wait();
            }
            return check();
          },
          function (e) {
            showToast(errorText(resolveLang(hass), e));
            stop();
          }
        );
      };
      const see = function (dashboard) {
        if (dashboard ? !isDashboard(path, dashboard) : Date.now() > limit) return;
        news++;
        since += dashboard ? 1 : Infinity;
        if (!dashboard) wait();
        check();
      };
      dashboardWatchers.add(see);
      sent.then(function () {
        news = since = Math.max(0, news - 1); // le nôtre
        isBusy = false;
        wait();
        check();
      }, stop);
    });
  }

  // Config d'un dashboard, lue juste avant de le réécrire : relue si cette page l'a enregistré pendant la
  // lecture (carte supprimée…). read : readDashboard, ou une autre façon de la lire
  function readNow(hass, path, read) {
    watchDashboards(hass);
    const dashboard = path || DEFAULT_DASHBOARD;
    const saves = dashboardSaves.get(dashboard);
    return (read || readDashboard)(hass, path).then(function (config) {
      return dashboardSaves.get(dashboard) === saves ? config : readNow(hass, path, read);
    });
  }

  // Même chose, une fois finies les écritures demandées par les éditeurs de cette page
  function currentDashboard(hass, path) {
    return writesDone()
      .then(() => retry(hass, () => readNow(hass, path)))
      .then((config) => (running.size ? currentDashboard(hass, path) : config));
  }

  // Templates renommés ou déplacés depuis cette page. Une autre extension peut garder en mémoire une version
  // d'avant (pop-up de Bubble Card), et le serveur aussi, si un dashboard n'a pas pu être mis à jour.
  // Chacun : move(carte, dashboard, inTemplate) change une carte qui utilisait ce template, et renvoie true.
  const moves = [];
  // Nombre de renommages et de déplacements déjà faits dans une version du dashboard que la page montrait au
  // moment d'un autre. Un nom libéré peut être repris (C devient N, puis B devient C) : une version gardée en
  // mémoire ne doit suivre que les suivants.
  const movesIn = new WeakMap();
  // Même nombre, quand une bibliothèque a pour la dernière fois reçu ou gardé ce nom (templateId) : une carte
  // qui le porte a pu être créée depuis, et ne suit que les suivants, même si ce template est ensuite supprimé.
  const movesSeen = Object.create(null);
  // Templates 1.x changés dans un dashboard : { dashboard, before (ceux d'avant), change(config) }
  let ownChanges = [];

  function addMove(move) {
    const page = findLovelace(null);
    if (page && !movesIn.has(page.config)) movesIn.set(page.config, moves.length);
    moves.push(move);
  }

  function countMoves(config) {
    return movesIn.has(config) ? movesIn.get(config) : moves.length;
  }

  // Config où ces cartes ont suivi leur template (voir moves) ; la même s'il n'y en a aucune. isDue(carte, n°) :
  // cette carte doit-elle suivre ce renommage ou ce déplacement ?
  function applyMoves(config, dashboard, isDue) {
    if (!moves.length || !isObject(config)) return config;
    const next = clone(config);
    let count = 0;
    walkDashboard(next, function (node, inTemplate) {
      if (isTemplateCard(node)) count += moves.filter((move, i) => isDue(node, i) && move(node, dashboard, inTemplate)).length;
    });
    return count ? next : config;
  }

  // Version d'un dashboard gardée en mémoire, avec les renommages et les déplacements faits depuis (moved :
  // voir countMoves)
  function withMoves(config, dashboard, moved) {
    return moves.length > (moved || 0) ? applyMoves(config, dashboard, (_card, i) => i >= (moved || 0)) : config;
  }

  // Config où les cartes qui ne trouvent plus leur template l'ont suivi. lovelace : le dashboard où elles
  // sont, { config, urlPath }. session : celle de leur boîte d'édition, où un nouveau template peut porter
  // l'ancien nom sans être encore écrit.
  function followMoves(config, lovelace, session) {
    return applyMoves(config, dashboardPath(lovelace), function (card, i) {
      const id = templateId(card.library, card.template);
      return i >= (movesSeen[id] || 0) && !isKnownTemplate(card, lovelace) && !findCreation(session, id);
    });
  }

  // Même chose pour les cartes que la boîte d'édition garde depuis son ouverture (given : le dashboard d'alors), dans
  // une pop-up de Bubble Card par exemple : elles suivent tout ce qui a été fait depuis, même si leur ancien nom est
  // devenu celui d'un autre template. Ce sont les mêmes objets, ou, à la même place dans une copie, les mêmes cartes.
  function followKept(config, given, dashboard) {
    const due = moves.slice(countMoves(given));
    if (!due.length || !isObject(given)) return config;
    const kept = new Set(templateCards(given));
    const place = findConfigPath(config, dialogConfig());
    const isCopy = !!place && !templateCards(getPath(config, place)).some((card) => kept.has(card));
    const isKept = function (node, path) {
      return kept.has(node) || (isCopy && isTemplateCard(node) && place.every((key, i) => key === path[i]) && sameConfig(node, getPath(given, path)));
    };
    let count = 0;
    const follow = function (node, path) {
      if (node === null || typeof node !== "object" || path[0] === LEGACY_KEY) return node;
      if (Array.isArray(node)) return node.map((x, i) => follow(x, path.concat(i)));
      const next = Object.fromEntries(Object.keys(node).map((key) => [key, follow(node[key], path.concat(key))]));
      if (isKept(node, path)) count += due.filter((move) => move(next, dashboard, path[0] === TEMPLATES_KEY)).length;
      return next;
    };
    const next = follow(config, []);
    return count ? next : config;
  }

  // Le template de cette carte existe-t-il ? Impossible à savoir : peut-être
  function isKnownTemplate(card, lovelace) {
    const entry = libraryEntry(card.library || SHARED_DASHBOARD);
    return !entry.loaded || !!entry.error || hasVar(allTemplates(entry, lovelace), card.template);
  }

  // Dashboard que Home Assistant va enregistrer depuis une boîte d'édition, avec ce qui a été changé ici
  // depuis que cette version a été lue. Sans boîte (éditeur de configuration…), il est tel que voulu ; ↶ et ↷ en
  // rendent un d'avant, dont les templates ont pu être renommés depuis.
  function upToDate(config, dashboard) {
    if (!dialogConfig() || !isObject(config)) {
      const isStep = !!findLovelace(null) && rootHost._configChangedByUndo === true;
      ownChanges = ownChanges.filter((x) => x.dashboard !== dashboard);
      return isStep ? followMoves(config, { config: config, urlPath: dashboard }) : config;
    }
    let next = followKept(config, activeEditDialog()._params.lovelaceConfig, dashboard);
    ownChanges.forEach(function (x) {
      if (x.dashboard !== dashboard || !sameConfig(next[TEMPLATES_KEY], x.before)) return;
      next = clone(next);
      x.change(next);
    });
    return followMoves(next, { config: next, urlPath: dashboard });
  }

  // Dashboard où une boîte d'édition a été ouverte (objet lovelace de HA), à jour tant que la page
  // l'affiche ; null : inconnu
  function openedOn(opening) {
    const shown = findLovelace(null);
    if (!opening.lovelace || (shown && dashboardPath(shown) === dashboardPath(opening.lovelace))) {
      opening.lovelace = shown;
      opening.root = rootHost;
    }
    return opening.lovelace;
  }

  // Index, dans list, de l'élément qui était dans before en index : le même, peut-être déplacé (il
  // peut y en avoir d'identiques). -1 s'il n'y est plus, ou si on ne sait pas lequel a été supprimé.
  function sameIndex(list, before, index) {
    const same = function (items) {
      return Array.from(items.keys()).filter((i) => sameConfig(items[i], before[index]));
    };
    const old = same(before);
    const now = same(list);
    if (now.length === old.length) return now[old.indexOf(index)];
    if (now.length > old.length) return now.sort((a, b) => Math.abs(a - index) - Math.abs(b - index))[0];
    return list.length >= before.length && now.indexOf(index) !== -1 ? index : -1;
  }

  // Même chose pour une vue ou une section de la config base, qui a peut-être changé. Chacune est associée à
  // celle qui lui ressemble le plus : identique, sinon même adresse et même titre, sinon des cartes en
  // commun, sinon des cartes des mêmes types. Entièrement changée, elle est restée entre les mêmes voisines.
  function followIndex(list, before, index, base) {
    const found = before.map((_, i) => sameIndex(list, before, i));
    const free = new Set(Array.from(list.keys()).filter((i) => isObject(list[i]) && found.indexOf(i) === -1 && !findConfigPath(base, list[i])));
    const cardsOf = function (item) {
      const lists = [item].concat(item.sections || []).map((x) => (isObject(x) && Array.isArray(x.cards) ? x.cards : []));
      return [].concat(...lists).filter(isObject);
    };
    const inCommon = function (a, b, print) {
      const others = cardsOf(b).map(print);
      return cardsOf(a).filter(function (card) {
        const i = others.indexOf(print(card));
        return i !== -1 && others.splice(i, 1);
      }).length;
    };
    const isNamed = (a, b) => a.path === b.path && a.title === b.title;
    const likeness = function (a, b) {
      if (isNamed(a, b) && (a.path || a.title)) return Infinity;
      const kinds = isNamed(a, b) ? inCommon(a, b, (x) => JSON.stringify([x.type, x.template])) : 0;
      return inCommon(a, b, (x) => JSON.stringify(x)) || kinds / (1 + Math.max(cardsOf(a).length, cardsOf(b).length));
    };
    const pairs = [];
    before.forEach(function (item, i) {
      if (found[i] !== -1 || !isObject(item)) return;
      free.forEach(function (j) {
        const like = likeness(item, list[j]);
        if (like) pairs.push({ i: i, j: j, like: like });
      });
    });
    pairs
      .sort((a, b) => (a.like === b.like ? Math.abs(a.i - a.j) - Math.abs(b.i - b.j) : b.like - a.like))
      .forEach(function ({ i, j }) {
        if (found[i] === -1 && free.delete(j)) found[i] = j;
      });
    if (found[index] !== -1) return found[index];
    let first = index;
    while (first && found[first - 1] === -1) first--;
    const from = first ? found[first - 1] : -1;
    const to = found.slice(index).find((x) => x !== -1);
    const between = Array.from(free).filter((i) => i > from && (to === undefined || i < to) && isNamed(list[i], before[index]));
    return index - first < between.length ? between[index - first] : -1;
  }

  // Place, dans current, de la carte ou de la liste qui était en path dans base ; null : elle n'y est
  // plus. Une carte qui a changé est celle qui est à sa place, du même type et du même template, ou une autre
  // qui l'est aussi et lui ressemble plus ; jamais si exact.
  function followPlace(current, base, path, exact) {
    const isChanged = function (now, before) {
      return isObject(now) && isObject(before) && now.type === before.type && now.template === before.template && !findConfigPath(base, now);
    };
    const place = [];
    for (let i = 0; i < path.length; i++) {
      const list = getPath(current, place);
      let key = path[i];
      if (typeof key === "number") {
        const before = getPath(base, path.slice(0, i));
        if (!Array.isArray(list) || !Array.isArray(before) || before[key] === undefined) return null;
        if (i < path.length - 1) key = followIndex(list, before, key, base);
        else {
          const found = sameIndex(list, before, key);
          if (found !== -1 || exact || !isChanged(list[key], before[key])) key = found;
          else {
            // une autre du même template a pu être ajoutée avant elle : la plus ressemblante
            const like = list.map((x) => (isChanged(x, before[key]) ? valuesInCommon(x, before[key]) : 0));
            const best = Math.max(...like);
            if (like[key] < best) key = like.indexOf(best);
          }
        }
        if (key === -1) return null;
      } else if (key === "card" && i === path.length - 1) {
        // carte de l'en-tête d'une vue : la seule, sans liste
        const [now, before] = [ownValue(list || {}, key), getPath(base, path)];
        if (!sameConfig(now, before) && (exact || !isChanged(now, before))) return null;
      }
      place.push(key);
    }
    return place;
  }

  // Places, dans un dashboard, des cartes identiques à card, ou de toutes (celles d'une pile exceptées)
  function cardPlaces(config, card) {
    const found = [];
    const visit = function (node, path) {
      ["views", "sections", "cards"].forEach(function (key) {
        const list = isObject(node) && Array.isArray(node[key]) ? node[key] : [];
        list.forEach(function (item, i) {
          const at = path.concat(key, i);
          if (key !== "cards") visit(item, at);
          else if (!card || sameConfig(item, card)) found.push(at);
        });
      });
    };
    visit(config, []);
    return found;
  }

  // Place, dans current, de la carte qui était en path dans base, et qui a changé de section ou de vue : la
  // seule identique qui n'était pas ailleurs dans base. null : aucune, ou on ne sait pas laquelle.
  function movedPlace(current, base, path) {
    const card = getPath(base, path);
    const others = cardPlaces(base, card).filter((x) => !samePath(x, path)).map((x) => followPlace(current, base, x, true));
    const left = cardPlaces(current, card).filter((x) => !others.some((y) => y && samePath(x, y)));
    const isListed = isObject(card) && typeof path[path.length - 1] === "number";
    return isListed && left.length === 1 && others.every(Boolean) ? left[0] : null;
  }

  // Met la carte de la session dans le dashboard current. saved : celui que Home Assistant allait
  // enregistrer, où il l'a mise en path, sa place à l'ouverture de la boîte (session.opened). Vues, sections
  // et cartes ont pu être déplacées depuis, et la carte est peut-être déjà enregistrée (session.attempts) :
  // essai précédent, ou autre enregistrement de Home Assistant. Elle est cherchée d'après la dernière version connue
  // du dashboard (known) : une section ajoutée depuis l'ouverture serait prise pour la sienne, si celle-ci a disparu.
  // Une nouvelle va à la fin de sa section ; isAdded : une carte disparue aussi, à la place qu'elle avait (false :
  // aucune). Changée ailleurs depuis (theirs) : les deux changements sont réunis, celui de la session l'emporte sur un
  // même réglage ; isChanged : l'utilisateur ne le sait pas encore. null : elle n'est plus dans le dashboard.
  function placeCard(session, current, saved, path, urlPath, isAdded) {
    const index = path[path.length - 1];
    const opened = getPath(session.opened, path);
    const isNew = session.isNew || opened === undefined;
    const dashboard = urlPath || DEFAULT_DASHBOARD;
    let card = session.card;
    let theirs = null;
    let isChanged = false;
    // Un template renommé ou déplacé depuis ne change pas la place des cartes. Si la version est plus ancienne
    // que prévu (sélecteur ouvert avant la fin d'un renommage), tous les renommages y sont refaits.
    const follow = (config, moved) => [withMoves(config, dashboard, moved)].concat(moved ? withMoves(config, dashboard, 0) : []);
    const find = (list, look) => list.reduce((found, x) => found || look(x), null);
    const cardsIn = (x) => follow(getPath(x.config, x.path), x.moved);
    const atOpening = { config: session.opened, moved: session.moved, path: path };
    const known = session.attempts[session.attempts.length - 1] || session.shown || atOpening;
    const bases = follow(known.config, known.moved);
    // look(dernière version connue, où la carte est encore celle de la version x)
    const findAs = (x, look) => find(cardsIn(x), (old) => find(bases, (base) => look(withPath(base, known.path, old))));
    // Celles que le dashboard peut encore avoir : la carte d'un essai, de l'ouverture, ou, ramenée par une page en
    // retard, d'avant un enregistrement précédent
    const before = session.earlier.filter((x) => !x.isNew).map((x) => ({ config: x.opened, moved: x.moved, path: x.place }));
    const versions = session.attempts.slice().reverse().concat(isNew ? [] : atOpening, before);
    let place = null;
    versions.forEach(function (x) {
      if (place) return;
      place = findAs(x, (base) => followPlace(current, base, known.path, true)) || findAs(x, (base) => movedPlace(current, base, known.path));
      if (place && x.theirs) theirs = withMoves(x.theirs, dashboard, x.moved);
    });
    if (!place && !isNew) {
      place = findAs(atOpening, (base) => followPlace(current, base, known.path));
      theirs = place && getPath(current, place);
      isChanged = !!place;
    }
    if (theirs) {
      const given = cardsIn(atOpening)[0];
      // celle d'une page d'avant nos enregistrements précédents n'a pas leurs changements
      const first = before[before.length - 1];
      card = withChanges(first ? withChanges(given, cardsIn(first)[0], theirs) : theirs, given, card);
    }
    let next = place && withPath(current, place, card);
    if (!place && (isAdded === undefined ? isNew : isAdded)) {
      const list = find(bases, (base) => followPlace(current, base, known.path.slice(0, -1)));
      if (!list) return null;
      const given = getPath((isNew && saved) || session.opened, path.slice(0, -1));
      const held = getPath(current, list);
      if (typeof index === "number") {
        const cards = (held || []).slice();
        const at = given && index < given.length - 1 ? Math.min(index, cards.length) : cards.length;
        cards.splice(at, 0, card);
        place = list.concat(at);
        next = withPath(current, list, cards);
      } else {
        // en-tête ou pied de page d'une vue, qui n'avait pas de carte, ou n'en a plus ; une autre y est : elle reste
        if (isObject(held) && held[index] !== undefined) return null;
        place = list.concat(index);
        next = withPath(current, list, Object.assign({}, given, held, { [index]: card }));
      }
    }
    if (next) session.attempts.push({ config: next, path: place, moved: moves.length, theirs: theirs, isChanged: isChanged && !sameConfig(card, theirs) });
    return next;
  }

  // Carte déjà enregistrée, dont le template n'a plus ce nom : est-elle toujours à sa place dans current, avec un autre ?
  // Il a été renommé par une page qui n'a pas pu l'annoncer (template 1.x resté dans son dashboard, ancienne version).
  function isRenamedCard(session, current) {
    const last = session.attempts[session.attempts.length - 1];
    if (!last) return false;
    const { config, path } = last;
    const list = followPlace(current, config, path.slice(0, -1));
    const now = list && getPath(current, list.concat(path.slice(-1)));
    const { template, library } = session.card;
    return isObject(now) && isTemplateCard(now) && sameConfig(Object.assign({}, now, { template: template, library: library }), session.card);
  }

  // Carte que Home Assistant enregistre sans le plugin, d'une boîte ouverte avant que celui-ci ne remplace la version
  // que la page montrait : HA la met dans la version d'avant, ou à la place qu'elle y avait. Rend la version actuelle,
  // avec la carte à sa place ; null si elle n'y est plus.
  function inCurrentPage(config, dashboard) {
    const page = findLovelace(null);
    const [params, picker] = ["hui-dialog-edit-card", "hui-dialog-create-card"].map((tag) => (haDialog(tag) || {})._params);
    const given = (params || picker || {}).lovelaceConfig;
    if (!page || dashboardPath(page) !== dashboard || given === page.config || !replacedPages.has(given)) return config;
    let session = params && dialogSession();
    let path = session && !session.isNew ? session.place : null;
    if (!params) {
      // suggestion du sélecteur, enregistrée sans éditeur
      const opened = asPage(given);
      path = cardPlaces(config).find((x) => getPath(opened, x) === undefined);
      session = { opened: opened, moved: countMoves(given), isNew: true };
    } else if (session.isNew) path = findConfigPath(config, dialogConfig(), session.opened);
    if (!path) return config;
    const card = params ? dialogConfig() : getPath(config, path);
    return placeCard(Object.assign({}, session, { card: card, attempts: [], shown: null, earlier: [] }), page.config, config, path, dashboard);
  }

  // Place de la carte, ou la fin de sa liste pour une carte dupliquée, si le dashboard config ne l'a plus ;
  // null : il l'a encore, ou on ne la connaît pas
  function lostPlace(session, config) {
    const { place, opened, isNew, isPage } = session;
    if (!place || !isPage) return null;
    const at = isNew ? place.slice(0, -1) : place;
    if (getPath(config, at) !== undefined) return null;
    return isNew ? at.concat(getPath(opened, at).length) : place;
  }

  // Enregistrement de session.card par Home Assistant : save(carte). Il la met, à la place qu'elle avait,
  // dans le dashboard qu'il a en mémoire ou dans celui de l'ouverture de la boîte : ce qui y a changé depuis
  // serait perdu. Son message est donc retenu (installGuard) le temps de relire ce dashboard, et c'est cette
  // version actuelle, avec la carte à sa place (placeCard), qui est enregistrée. Une carte après l'autre :
  // chacune part de la version écrite par la précédente.
  let lastCardSaved = Promise.resolve();

  function saveOnDashboard(hass, session, save) {
    const lang = resolveLang(hass);
    const card = session.card;
    const page = openedOn(session.opening);
    const shown = page && page.config; // avant save : HA y met aussitôt la carte
    const isPage = (urlPath) => !!page && sameDashboard(urlPath, page.urlPath);
    let written = null;
    let last = null; // là où la page montre la carte : { config, path, moved }
    let isGone = false; // l'utilisateur l'en a retirée depuis (supprimée, ou ↶)
    let isReopened = false; // il l'enregistre de nouveau
    let hasActed = false; // il a changé autre chose dans la page depuis
    let hasAsked = false; // une question lui a été posée
    let mayAdd = false; // il a répondu OK : l'ajouter de nouveau
    const accepted = []; // versions de la carte changées ailleurs, à réunir à la sienne : { card, left (nombre de fois) }
    let watched = null; // fin de la surveillance du dashboard (voir ifErased)
    const origin = { opened: session.opened, moved: session.moved, place: session.place, isNew: session.isNew, replaced: null };
    const steps = undoSteps(session.opening);
    let kept = steps && steps.slice(); // étapes de ↶ faites par l'utilisateur
    let ownStep = null; // celle de cet enregistrement
    const tidying = new Set(); // rangements qui attendent que Home Assistant ait ajouté la sienne

    // Home Assistant fait une étape de ↶ de chaque version que la page montre. Cet enregistrement n'en est
    // qu'une, qui rend le dashboard sans la carte (before) ; aucune s'il échoue.
    const findStep = function () {
      if (steps && !ownStep && !hasActed) ownStep = steps.find((x) => kept.indexOf(x) === -1) || null;
    };
    const keepSteps = function (before) {
      const tidy = function () {
        // page quittée ou mode édition terminé : ce ne sont plus les mêmes étapes
        if (!tidying.delete(tidy) || !steps || undoSteps(session.opening) !== steps) return;
        findStep();
        if (ownStep && before && !hasActed) ownStep.config = before;
        const left = steps.filter((x) => (x === ownStep ? !!before || hasActed : kept.indexOf(x) !== -1));
        steps.splice(0, steps.length, ...left);
        const { root } = session.opening;
        if (typeof root.requestUpdate === "function") root.requestUpdate(); // boutons ↶ et ↷
      };
      tidying.add(tidy);
      return nextTurn().then(tidy);
    };
    // Autre enregistrement que Home Assistant fait ici pendant l'attente (envoi : sent) : il emporte la carte avec
    // le reste, sauf si l'utilisateur vient de la retirer. null : une carte (session next), qui attend aussi.
    const see = function (config, dashboard, sent, next) {
      if (!page || !isDashboard(page.urlPath, dashboard)) return;
      // sa propre étape de ↶ n'est pas encore ajoutée
      tidying.forEach((tidy) => tidy());
      findStep();
      nextTurn().then(function () {
        if (steps) kept = steps.slice();
      });
      hasActed = hasActed || !!config;
      if (!last) return;
      const recent = withMoves(last.config, dashboard, last.moved);
      const find = (current, base) => followPlace(current, base, last.path, true) || movedPlace(current, base, last.path);
      if (!config) {
        // sa boîte a pu être ouverte entre deux renommages
        const isThis = (opened) => [recent, last.config].some((base) => sameConfig(find(opened, base), next.place));
        const isSame = !next.isNew && !!next.place && (isThis(next.opened) || isThis(withMoves(next.opened, dashboard, next.moved)));
        if (!isSame && next.attempts !== session.attempts) return;
        isReopened = true;
        next.earlier = [Object.assign(origin, { isNew: origin.isNew && session.isNew })].concat(session.earlier);
        // refusé : cette version-ci est toujours celle du dashboard
        sent.catch(function (e) {
          if (!isConnectionLost(e)) isReopened = false;
        });
        return;
      }
      const other = asPage(config);
      const isRecent = find(other, recent);
      const there = isRecent || find(other, last.config); // un renommage n'est pas encore arrivé dans la page
      if (there) {
        isGone = false;
        session.attempts.push((last = { config: other, path: there, moved: isRecent ? moves.length : last.moved }));
        return;
      }
      // dashboard quitté puis rouvert : la page l'a relu, sans la carte. Elle ne donne la nouvelle version qu'à
      // son prochain rendu.
      const before = asPage(openedOn(session.opening).config);
      if (isGone || !(find(before, recent) || find(before, last.config))) return;
      isGone = true;
      sent.catch(() => (isGone = false));
    };

    see.session = session;

    // dite nouvelle par une autre extension, qui l'a seulement remplacée là où elle était
    const isReplaced = function (path, saved) {
      return sameConfig(path, session.place) && getPath(shown, path) !== undefined && sameConfig(withPath(shown, path, card), saved);
    };
    // nouvelle, ajoutée par une autre extension en même temps que sa section ou sa vue, ou dans une qui
    // n'existait pas à l'ouverture de la boîte : c'est à elle de l'enregistrer
    const isElsewhere = function (path, saved, current) {
      if (!session.isNew && getPath(session.opened, path) !== undefined) return false;
      return path.slice(0, -1).some(function (key, i) {
        const size = (config) => (getPath(config, path.slice(0, i)) || []).length;
        return typeof key === "number" && (key >= size(session.opened) || size(saved) > Math.max(size(shown), size(session.opened), size(current)));
      });
    };
    const place = function (config, path, saved, urlPath, isAdded) {
      if (session.isNew && isPage(urlPath) && isReplaced(path, saved)) session.isNew = false;
      return placeCard(session, config, saved, path, urlPath, isAdded);
    };
    // Lit un dashboard avant de l'enregistrer. En cas d'échec, rien n'a été enregistré.
    const read = function (urlPath) {
      return currentDashboard(hass, urlPath).catch(function (e) {
        throw new Error(errorText(lang, e));
      });
    };
    // Version du dashboard que la page montre ; null : ce n'est pas lui
    const shownNow = function (urlPath) {
      const now = isPage(urlPath) ? openedOn(session.opening) : null;
      return now && (now.rawConfig || now.config);
    };
    // stored : le dashboard, tel que le serveur l'a. send : envoie saved, la version de Home Assistant. count (voir
    // ifErased) : la carte était déjà enregistrée ; résout false si elle y est encore.
    const put = function (urlPath, stored, path, saved, send, count) {
      const lovelace = { config: stored, urlPath: urlPath };
      followOwn(lovelace);
      const current = followMoves(asPage(stored), lovelace);
      if (send && isElsewhere(path, saved, current)) return send();
      // la carte a été enlevée exprès, d'un seul geste : une page qui aurait lu le dashboard avant elle aurait aussi un
      // changement à elle
      const saves = [origin].concat(session.earlier);
      if (count && count() === 1 && saves.some((x) => !!x.replaced && isSamePage(stored, x.replaced))) return false;
      // le dashboard est relu après la réponse, qui a pu prendre du temps
      const ask = function (key, agree) {
        session.attempts.pop();
        // deux personnes changent la même carte : pas de question sans fin
        if (count && hasAsked) throw readableError(t(lang, key === "confirmAddAgain" ? "cardGone" : "cardOverwritten"));
        hasAsked = true;
        if (!window.confirm(t(lang, key))) throw readableError(t(lang, "notSaved"));
        agree();
        return read(urlPath).then((config) => put(urlPath, config, path, saved, send, count));
      };
      // son template est en train d'être renommé (voir followOwn), ou n'existe plus : la remettre ne servirait à rien
      const { template, library } = session.card;
      const newName = movedName(dashboardPath(lovelace), library || SHARED_DASHBOARD, template);
      const isMoving = !!newName && newName !== template;
      const isLost = !newName && isTemplateCard(session.card) && !isKnownTemplate(session.card, lovelace);
      let next = place(current, path, saved, urlPath, count && (isLost || isMoving) ? false : undefined);
      if (!next && count && (isLost || isMoving) && isRenamedCard(session, current)) return false;
      if (!next && (count || isOpenSession(session)) && !isLost) {
        next = place(current, path, saved, urlPath, true);
        const wasNew = !!count && saves.some((x) => x.isNew);
        if (next && !mayAdd && !wasNew) return ask("confirmAddAgain", () => (mayAdd = true));
      }
      if (!next) throw readableError(t(lang, "cardGone"));
      const attempt = session.attempts[session.attempts.length - 1];
      const { isChanged, theirs } = attempt;
      if (count && sameConfig(next, current)) return false;
      if (isChanged) {
        // OK vaut encore si une page en retard ramène cette version ; une fois : ensuite, l'autre personne y tient
        const agreed = accepted.find((x) => x.left && sameConfig(x.card, theirs));
        if (!agreed) return ask("confirmCardChanged", () => accepted.push({ card: theirs, left: 2 }));
        agreed.left--;
      }
      last = attempt;
      origin.replaced = stored;
      const now = shownNow(urlPath);
      const isShown = !!send && (!now || isSamePage(now, next)); // la page montre déjà cette version, ou un autre dashboard
      if (now) keepSteps(stored);
      if (now && isShown) expectOwnChange(session.opening, true);
      const own = sameConfig(next, saved) ? send : () => hass.callWS({ type: "lovelace/config/save", url_path: urlPath, config: next });
      const sent = isShown ? refreshPage(sendOwn(own), urlPath, next, stored) : saveDashboard(hass, urlPath, next, stored, now && openedOn(session.opening));
      if (page && !count) watched = ifErased(hass, urlPath, sent, (since) => again(urlPath, path, since));
      return sent.then(function () {
        if (now) keepSteps(stored); // page relue par HA entre-temps (connexion revenue)
        return true;
      });
    };
    // Une autre page vient d'enregistrer le même dashboard : y remettre la carte si elle n'y est plus. Résout true si
    // c'est fait. count : voir ifErased
    const again = function (urlPath, path, count) {
      return start(urlPath, (config) => !isReopened && !!config && put(urlPath, config, path, null, null, count));
    };
    // Un enregistrement a échoué : HA remet la page comme elle était avant lui. Ce qui a été enregistré pendant
    // l'attente y manquerait, et serait perdu au changement suivant.
    const restore = function (urlPath) {
      if (!isPage(urlPath)) return null;
      return keepSteps(null)
        .then(() => readNow(hass, urlPath))
        .catch(() => (hasActed ? null : shown)) // illisible : au moins sans la carte
        .then(function (config) {
          if (config && !isSamePage(shownNow(urlPath), config)) showOnPage(openedOn(session.opening), config);
        })
        .finally(function () {
          expectOwnChange(session.opening, false);
          return keepSteps(null);
        });
    };
    // Lit le dashboard, puis write(config), qui l'enregistre
    const start = function (urlPath, write) {
      written = lastCardSaved.then(() => read(urlPath)).then((config) => (isGone ? null : write(config)));
      lastCardSaved = written.catch(() => restore(urlPath)).catch(function () {});
      return written;
    };
    // La page montre la carte aussitôt, et un autre enregistrement de HA pendant l'attente (boîte fermée par
    // Annuler) l'envoie avec le reste. HA l'a peut-être mise dans une version d'avant, là où elle n'est plus, ou
    // dans une page quittée depuis : la page montre alors la bonne version.
    const show = function (urlPath, path, saved) {
      const base = asPage(shown);
      if (!shownNow(urlPath) || isElsewhere(path, saved, base)) return;
      const next = place(base, path, saved, urlPath);
      // sans comparer : la page ne donne la version de HA qu'à son prochain rendu
      showOnPage(openedOn(session.opening), next || base);
      // seulement montrée : la carte n'est dans le dashboard que si une autre version, partie depuis, la contient
      if (next) last = session.shown = session.attempts.pop();
    };
    const stop = function () {
      if (cardSaves.indexOf(hold) !== -1) cardSaves.splice(cardSaves.indexOf(hold), 1);
    };
    const hold = function (message, send) {
      const urlPath = message.url_path;
      const saved = asPage(message.config);
      // 2026.10 et avant : la place n'existe plus dans la page, HA enregistre le dashboard sans la carte
      const path = findConfigPath(saved, card, session.opened) || (isPage(urlPath) ? lostPlace(session, saved) : null);
      // rien de changé : une nouvelle carte, dont la vue n'existe plus
      const isLost = !path && isPage(urlPath) && sameConfig(saved, shown);
      if (!path && !isLost) return null;
      stop();
      origin.place = path; // inconnue à l'ouverture si une autre extension a donné une copie de la carte
      if (isLost) {
        expectOwnChange(session.opening, false);
        written = Promise.reject(readableError(t(lang, "cardGone")));
      } else {
        start(urlPath, (config) => (config ? put(urlPath, config, path, saved, send) : send()));
        show(urlPath, path, saved);
      }
      return written;
    };
    if (session.opened) cardSaves.unshift(hold);
    const done = new Promise(function (resolve) {
      resolve(save(card));
    }).then(
      // l'en-tête d'une vue n'attend pas la fin de son enregistrement
      (result) => Promise.resolve(written).then(() => result),
      function (e) {
        if (written || !page) throw e;
        // 2026.11 et plus : HA refuse, son prochain enregistrement ne sera pas celui de la carte
        stop();
        const refusal = /^Cannot edit missing item/.test(errorMessage(e)) ? readableError(t(lang, "cardGone")) : e;
        if (!session.place) throw refusal;
        return start(page.urlPath, function (config) {
          const path = lostPlace(session, shown) || lostPlace(session, asPage(config));
          if (!path) throw refusal;
          return put(page.urlPath, config, path, null, null);
        });
      }
    );
    if (page) heldSaves.forEach((other) => other(null, dashboardPath(page), done, session));
    heldSaves.add(see);
    return done
      .catch(function (e) {
        keepSteps(null);
        // HA n'affiche que le message de l'erreur ; celle d'une coupure n'en a pas
        throw isConnectionLost(e) ? readableError(t(lang, "saveUnsure")) : e;
      })
      .finally(function () {
        stop();
        Promise.resolve(watched).then(() => heldSaves.delete(see));
      });
  }

  // Renommage d'un template : { path (bibliothèque), scope, from, to, dashboard (celui d'où il est
  // demandé), legacy (bibliothèque 1.x, dans le dashboard path), nested (les autres templates de la
  // bibliothèque ont suivi), others (dashboards qui en affichent un autre du même nom), home (voir renameOn) }.
  function isRenamed(library, name, rename) {
    return name === rename.from && (!!rename.home || (library || SHARED_DASHBOARD) === rename.path);
  }

  // Le même renommage, vu d'un dashboard. home : c'est lui qui contient le template (1.x, option
  // `library`) ; ses propres cartes l'affichent, quelle que soit la bibliothèque qu'elles nomment.
  function renameOn(dashboard, rename) {
    return Object.assign({}, rename, { home: !!rename.legacy && isDashboard(rename.path, dashboard) });
  }

  // Ce dashboard affiche-t-il le template renommé ?
  function isRenamedOn(dashboard, rename) {
    return rename.scope === SCOPE_SHARED ? rename.others.indexOf(dashboard) === -1 : isDashboard(rename.dashboard, dashboard);
  }

  // Le même renommage, pour moves
  function renameMove(rename) {
    return (card, dashboard, inTemplate) => isRenamedOn(dashboard, rename) && renameCard(card, renameOn(dashboard, rename), inTemplate);
  }

  // Remplace, en place, le nom de template des cartes Declutter Plus de cette
  // bibliothèque. Les cartes decluttering-card ne sont jamais touchées. Renvoie leur nombre.
  // isTemplate : root est un template, et non un dashboard ou une carte.
  function renameTemplateRefs(root, rename, isTemplate) {
    let count = 0;
    walkDashboard(root, function (node, inTemplate) {
      if (isTemplateCard(node) && renameCard(node, rename, isTemplate || inTemplate)) count++;
    });
    return count;
  }

  function renameCard(card, rename, inTemplate) {
    if (!isRenamed(card.library, card.template, rename)) return false;
    if (inTemplate && card.library !== rename.path && isInLibrary(card.library, card.template)) return false;
    card.template = rename.to;
    return true;
  }

  // Copie d'une config où le template a changé de nom ; la même si elle ne l'utilise pas
  function renamedCopy(config, rename, isTemplate) {
    const copy = clone(config);
    return renameTemplateRefs(copy, rename, isTemplate) ? copy : config;
  }

  // Même chose dans les versions du dashboard de la page que ↶ et ↷ peuvent rendre. Un template 1.x y est
  // encore sous son ancien nom : ses cartes le gardent.
  function renameSteps(rename) {
    const dashboard = dashboardPath(findLovelace(null));
    if (!isRenamedOn(dashboard, rename)) return; // dashboard quitté depuis
    const { _undoStack: undo, _redoStack: redo } = (rootHost && rootHost._undoRedoController) || {};
    [undo, redo].filter(Array.isArray).forEach(function (steps) {
      steps.forEach(function (step) {
        if (!hasVar(ownTemplates(step.config), rename.from)) step.config = renamedCopy(step.config, renameOn(dashboard, rename));
      });
    });
  }

  // Dashboards à parcourir : ceux de la liste, plus celui par défaut (null) s'il n'y
  // figure pas. Depuis HA 2026.6, un dashboard par défaut personnalisé y est sous le nom
  // « lovelace », que null désigne aussi : ne pas le lire deux fois.
  function listDashboards(hass) {
    return hass.callWS({ type: "lovelace/dashboards/list" }).then(function (list) {
      const dashboards = (Array.isArray(list) ? list : []).filter(isObject);
      const listed = dashboards.some(function (d) {
        return d.url_path === DEFAULT_DASHBOARD;
      });
      const { mode } = ((hass.panels && hass.panels.lovelace) || {}).config || {};
      return listed ? dashboards : [{ url_path: null, title: null, mode: mode }].concat(dashboards);
    });
  }

  function dashboardName(hass, path, title) {
    return title || (path !== DEFAULT_DASHBOARD && path) || haLabel(hass, "panel.overview", resolveLang(hass), "defaultDashboard");
  }

  // Enregistre un dashboard, qui contenait before et dont les cartes ont suivi leur template. Pas une étape de ↶, qui
  // ne peut pas défaire un renommage : il est fait aussi ailleurs.
  function saveFollowed(hass, path, config, before) {
    if (isShownDashboard(path) && rootHost._configChangedByUndo === false) rootHost._configChangedByUndo = true;
    return saveDashboard(hass, path, config, before);
  }

  // Renommage : met à jour les cartes des dashboards donnés (listDashboards) qui affichent ce
  // template. Celui d'un dashboard (scope « local » ou « legacy ») n'est affiché que sur
  // celui-là ; celui du stockage système, pas sur les dashboards qui ont leur propre
  // template 1.x du même nom (sauf l'ancien stockage, dont les templates s'affichent ailleurs).
  // Toujours d'après la config du serveur : après une réponse perdue, celle de la page est périmée.
  // Un dashboard illisible ou refusé est signalé, comme une carte dans decluttering_templates :
  // l'ancien nom y reste.
  // Résout { cards, dashboards, failed, names }.
  function renameCardsEverywhere(hass, dashboards, rename) {
    const result = { cards: 0, dashboards: 0, failed: 0, names: [] };
    const shared = rename.scope === SCOPE_SHARED;
    const report = function (dash, suffix) {
      result.failed++;
      result.names.push(dashboardName(hass, dash.url_path, dash.title) + suffix);
    };
    const update = function (dash) {
      let cards = 0;
      const save = function () {
        return readNow(hass, dash.url_path).then(function (config) {
          if (!isObject(config)) return null;
          if (shared && hasVar(ownTemplates(config), rename.from) && !isOldStorage(dash.url_path, config)) {
            rename.others.push(dash.url_path || DEFAULT_DASHBOARD);
            return null;
          }
          const before = clone(config);
          const count = renameTemplateRefs(config, renameOn(dash.url_path || DEFAULT_DASHBOARD, rename));
          // plus rien à renommer à un nouvel essai : le précédent avait abouti
          cards = count || cards;
          if (!count) return config;
          const saved = saveFollowed(hass, dash.url_path, config, before);
          ifErased(hass, dash.url_path, saved, () => retry(hass, () => readNow(hass, dash.url_path).then(again)));
          return saved.then(() => config);
        });
      };
      // enregistré ailleurs au même moment, avec l'ancien nom (voir ifErased)
      const again = function (config) {
        const next = followMoves(config, { config: config, urlPath: dash.url_path });
        return next !== config && saveFollowed(hass, dash.url_path, next, config).then(() => true);
      };
      return retry(hass, save)
        .then(function (config) {
          result.cards += cards;
          if (cards) result.dashboards++;
          // l'original decluttering-card garde son nom : ce qui le contient n'est pas cassé
          const kept = config && rename.scope !== SCOPE_LEGACY ? countTemplateCards(config[LEGACY_KEY]) : {};
          if (kept[templateId(rename.path, rename.from)]) report(dash, " (" + LEGACY_KEY + ")");
        })
        .catch(function (e) {
          console.warn("[declutter-plus] cards not renamed", dash.url_path, e);
          report(dash, "");
        });
    };
    return Promise.all(
      dashboards
        .filter(function (d) {
          return shared || isDashboard(d.url_path, rename.dashboard);
        })
        .map(update)
    ).then(function () {
      usageScan = null;
      return result;
    });
  }

  // Même chose dans les autres bibliothèques du stockage système (list), dont des templates
  // peuvent contenir celui-ci. Celles en échec sont ajoutées à result (renameCardsEverywhere).
  function renameInLibraries(hass, list, rename, result) {
    const update = function (entry) {
      const options = {};
      const follow = function (templates) {
        return Object.keys(templates).filter(function (name) {
          return renameTemplateRefs(templates[name], rename);
        });
      };
      if (entry.path === rename.path || entry.legacy) return null;
      if (!entry.error && !follow(clone(entry.templates)).length) return null;
      return saveShared(
        hass,
        entry.path,
        function (templates) {
          options.noTrash = follow(templates);
        },
        options
      ).catch(function (e) {
        console.warn("[declutter-plus] library not renamed", entry.path, e);
        result.failed++;
        result.names.push(tSub(resolveLang(hass), "trashLibrary", { name: entry.path }));
      });
    };
    return Promise.all(list.map(update)).then(function () {
      return result;
    });
  }

  // Retire ces templates 1.x de la config d'un dashboard. path : bibliothèque où ils sont maintenant
  // (voir nameLibrary).
  function dropLocalTemplates(config, names, path) {
    const local = ownTemplates(config);
    const found = names.filter(function (name) {
      return hasVar(local, name);
    });
    found.forEach(function (name) {
      delete local[name];
    });
    if (Object.keys(local).length) config[TEMPLATES_KEY] = local;
    else delete config[TEMPLATES_KEY];
    if (path) nameLibrary(config, found, path);
  }

  // Retire des templates 1.x d'un dashboard (objet lovelace) : config relue (voir
  // renameCardsEverywhere) ; path : voir dropLocalTemplates. decluttering_templates n'est jamais
  // touché.
  function removeLocal(hass, lovelace, names, path) {
    if (!isLovelace(lovelace)) return Promise.reject(new Error("dashboard unavailable"));
    return readNow(hass, lovelace.urlPath)
      .then(function (config) {
        return saveOwnTemplates(hass, lovelace.urlPath, config || lovelace.config, (next) => dropLocalTemplates(next, names, path), path);
      })
      .then(refreshCards);
  }

  // Cartes de la page, après un changement des templates du dashboard. La signature de chacune
  // suffit : seules les cartes changées sont remontées.
  function refreshCards() {
    liveCards.forEach(function (card) {
      card._build();
    });
  }

  // Templates propres à un dashboard (objet lovelace, ou null). S'il est lui-même le stockage 1.x de
  // la bibliothèque, ses templates 1.x sont ceux de la bibliothèque.
  function localTemplates(lovelace, entry) {
    const config = lovelace && lovelace.config;
    const storage = !!entry && entry.legacy && isDashboard(entry.path, dashboardPath(lovelace));
    return {
      local: storage ? {} : ownTemplates(config),
      legacy: config ? listToObject(config[LEGACY_KEY]) : {}
    };
  }

  // Priorité : ancien stockage dans ce dashboard (1.x), puis système, puis
  // decluttering-card (une copie dans le système l'emporte sur l'original).
  function allTemplates(entry, lovelace) {
    const out = {};
    const loc = localTemplates(lovelace, entry);
    [
      [loc.legacy, SCOPE_LEGACY],
      [entry ? entry.templates : {}, SCOPE_SHARED],
      [loc.local, SCOPE_LOCAL]
    ].forEach(function (pair) {
      Object.keys(pair[0]).forEach(function (name) {
        out[name] = { raw: pair[0][name], scope: pair[1] };
      });
    });
    return out;
  }

  // Templates decluttering-card (`decluttering_templates`) de tous les dashboards. Résout
  // { templates: [{ name, raw }], dashboards: leur nombre, unread: dashboards illisibles }. Un nom y
  // est plusieurs fois si des dashboards ont chacun le leur, différent.
  let declutteringScan = null;

  function scanDeclutteringTemplates(hass) {
    if (declutteringScan && Date.now() - declutteringScan.at < SCAN_TTL_MS) return declutteringScan.promise;
    let unread = 0;
    const promise = listDashboards(hass)
      .then(function (list) {
        return Promise.all(
          list.map(function (dash) {
            return readDashboard(hass, dash.url_path).then(
              function (config) {
                return listToObject(isObject(config) ? config[LEGACY_KEY] : null);
              },
              function () {
                unread++;
                return {};
              }
            );
          })
        );
      })
      .then(function (perDashboard) {
        if (unread) declutteringScan = null; // incomplet : à refaire la prochaine fois
        const templates = new Map();
        let dashboards = 0;
        perDashboard.forEach(function (found) {
          const names = Object.keys(found);
          if (names.length) dashboards++;
          names.forEach(function (name) {
            const id = JSON.stringify([name, found[name]]);
            if (!templates.has(id) && normalizeTemplate(found[name])) templates.set(id, { name: name, raw: found[name] });
          });
        });
        return { templates: Array.from(templates.values()), dashboards: dashboards, unread: unread };
      });
    declutteringScan = { at: Date.now(), promise: promise };
    promise.catch(function () {
      declutteringScan = null;
    });
    return promise;
  }

  // Empreinte courte d'un template (mémoriser les copies sans stocker le contenu).
  function fingerprint(value) {
    const text = JSON.stringify(value) || "";
    let hash = 5381;
    for (let i = 0; i < text.length; i++) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
    return hash.toString(36) + "." + text.length;
  }

  // Empreintes des originaux de ce nom déjà copiés (copied : voir addDeclCopied)
  function copiedPrints(copied, name) {
    const prints = ownValue(copied, name);
    return typeof prints === "string" ? prints.split(" ") : [];
  }

  // Templates decluttering-card pas encore copiés, parmi list : absents de la bibliothèque, ou
  // présents sous un autre contenu (copiés alors avec un suffixe).
  function pendingDecluttering(list, shared, copied) {
    return list.filter(function (item) {
      const content = JSON.stringify(item.raw);
      // déjà copié et original inchangé depuis : ne plus proposer
      if (copiedPrints(copied, item.name).indexOf(fingerprint(item.raw)) !== -1) return false;
      return !Object.keys(shared).some(function (name) {
        const sameName = name === item.name || name.indexOf(item.name + DECLUTTERING_SUFFIX) === 0;
        return sameName && JSON.stringify(shared[name]) === content;
      });
    });
  }

  function readPrefs(hass) {
    return hass.callWS({ type: "frontend/get_user_data", key: PREFS_KEY }).then(
      function (result) {
        return isObject(result && result.value) ? result.value : {};
      },
      function () {
        return {};
      }
    );
  }

  function writePrefs(hass, prefs) {
    return hass.callWS({ type: "frontend/set_user_data", key: PREFS_KEY, value: prefs });
  }

  // Templates decluttering-card déjà copiés (nom -> empreinte), communs à tous les
  // administrateurs : données système, comme les templates.
  function readDeclCopied(hass) {
    return hass.callWS({ type: "frontend/get_system_data", key: DECL_COPIED_KEY }).then(function (result) {
      const value = result && result.value;
      return isObject(value) && isObject(value.copied) ? value.copied : {};
    });
  }

  // Originaux copiés, par nom : leurs empreintes, séparées par des espaces (plusieurs dashboards,
  // ou original changé puis copié de nouveau).
  function withCopies(copied, originals) {
    const next = Object.assign({}, copied);
    originals.forEach(function (item) {
      const print = fingerprint(item.raw);
      const others = copiedPrints(next, item.name).filter(function (x) {
        return x !== print;
      });
      next[item.name] = others.concat(print).slice(-COPIES_KEPT).join(" ");
    });
    return next;
  }

  // Relit la valeur fraîche puis ajoute ces originaux ; illisible, elle n'est pas remplacée.
  function addDeclCopied(hass, originals) {
    return readDeclCopied(hass).then(function (copied) {
      return hass.callWS({
        type: "frontend/set_system_data",
        key: DECL_COPIED_KEY,
        value: { version: 1, copied: withCopies(copied, originals) }
      });
    });
  }

  // Sépare la config d'un dashboard : [ses vues et ses réglages, les templates qui y sont stockés
  // (1.x, decluttering-card)]
  function splitDashboard(config) {
    const views = {};
    const templates = {};
    Object.keys(isObject(config) ? config : {}).forEach(function (key) {
      (key === TEMPLATES_KEY || key === LEGACY_KEY ? templates : views)[key] = config[key];
    });
    return [views, templates];
  }

  // Endroits d'un dashboard où peuvent se trouver des cartes Declutter Plus : ses vues, le reste
  // de sa config (stratégies), et les templates qui y sont stockés.
  function dashboardPlaces(dash, config) {
    if (!isObject(config)) return [];
    const at = "/" + (dash.url_path || DEFAULT_DASHBOARD);
    const place = function (node, extra) {
      return Object.assign({ dashboard: dash.url_path, dashboardTitle: dash.title || null, found: countTemplateCards(node) }, extra);
    };
    const [rest, stored] = splitDashboard(config);
    delete rest.views;
    const places = (Array.isArray(config.views) ? config.views : []).map(function (view, index) {
      const v = isObject(view) ? view : {};
      return place(view, { view: v.title || v.path || "#" + (index + 1), url: at + "/" + (v.path || index) });
    });
    places.push(place(rest, { view: null, url: at }));
    Object.keys(stored).forEach(function (key) {
      const templates = listToObject(stored[key]);
      Object.keys(templates).forEach(function (name) {
        places.push(place(templates[name], { template: name }));
      });
    });
    return places;
  }

  // Compte, en un passage sur tous les dashboards, les cartes Declutter Plus par template
  // (templateId), avec les vues où elles sont (places) et les templates de dashboards qui en
  // contiennent. Résout { byId, dashboards, libraries, unread } ; dashboards = { adresse : { urlPath,
  // title, config (ses seuls templates 1.x et decluttering-card), cards (ses cartes Declutter
  // Plus) } }, libraries = bibliothèques utilisées qui ne sont pas dans un dashboard parcouru,
  // unread = nombre de dashboards illisibles.
  // Résultat gardé USAGE_TTL_MS (confirmations successives) ; force = recompter.
  let usageScan = null;
  // Valeurs de variables qui en citent d'autres, dans les cartes des dashboards vues au dernier comptage :
  // { templateId : [{ nom : valeur }] }
  let citingValues = Object.create(null);

  function countAllTemplateUsages(hass, force) {
    if (!force && usageScan && Date.now() - usageScan.at < USAGE_TTL_MS) return usageScan.promise;
    let unread = 0;
    const found = Object.create(null);
    const named = new Set([SHARED_DASHBOARD]);
    let oldStorage = false;
    const list = function () {
      return listDashboards(hass);
    };
    const promise = retry(hass, list)
      .then(function (dashboards) {
        return Promise.all(
          dashboards.map(function (dash) {
            const read = function () {
              return readDashboard(hass, dash.url_path);
            };
            return retry(hass, read).then(
              function (config) {
                const [views, templates] = splitDashboard(config);
                // ses cartes sont des aperçus, pas des utilisations
                const preview = isOldStorage(dash.url_path, config);
                oldStorage = oldStorage || preview;
                addLibraries(config, named);
                found[dash.url_path || DEFAULT_DASHBOARD] = { urlPath: dash.url_path, title: dash.title, isYaml: dash.mode === "yaml", config: templates, cards: preview ? [] : templateCards(views) };
                return preview ? [] : dashboardPlaces(dash, config);
              },
              function () {
                unread++;
                return [];
              }
            );
          })
        );
      })
      .then(function (perDashboard) {
        const usage = Object.create(null);
        perDashboard.forEach(function (places) {
          const seen = Object.create(null);
          places.forEach(function (p) {
            Object.keys(p.found).forEach(function (id) {
              const u = (usage[id] = usage[id] || { cards: 0, dashboards: 0, places: [], templates: [] });
              if (p.template) {
                u.templates.push({ name: p.template, dashboard: p.dashboard, dashboardTitle: p.dashboardTitle });
                return;
              }
              u.cards += p.found[id];
              if (!seen[id]) {
                seen[id] = true;
                u.dashboards += 1;
              }
              u.places.push({ dashboard: p.dashboard, dashboardTitle: p.dashboardTitle, view: p.view, url: p.url, cards: p.found[id] });
            });
          });
        });
        if (unread) usageScan = null; // comptage incomplet : à refaire la prochaine fois
        citingValues = Object.create(null);
        [].concat(...Object.values(found).map((dash) => dash.cards)).forEach(function (card) {
          const id = templateId(card.library, card.template);
          const values = listToObject(card.variables);
          if (collectVars(values).size) citingValues[id] = (citingValues[id] || []).concat([values]);
        });
        return loadLibraries(hass, named).then(function (entries) {
          const others = entries.filter(function (entry) {
            return !entry.legacy || (oldStorage && entry.path === SHARED_DASHBOARD);
          });
          return { byId: usage, dashboards: found, libraries: others, unread: unread };
        });
      });
    usageScan = { at: Date.now(), promise: promise };
    promise.catch(function () {
      usageScan = null;
    });
    return promise;
  }

  // Templates qui contiennent des cartes Declutter Plus, dans cette bibliothèque et dans les autres
  // (list : libraries de countAllTemplateUsages) : { id: [{ name, library }] }, library pour ces
  // dernières.
  function nestedUses(entry, list) {
    const out = Object.create(null);
    const others = list.filter(function (other) {
      return other !== entry;
    });
    [entry].concat(others).forEach(function (lib) {
      Object.keys(lib.templates).forEach(function (name) {
        const outer = lib === entry ? { name: name } : { name: name, library: lib.path };
        Object.keys(countTemplateCards(lib.templates[name])).forEach(function (id) {
          (out[id] = out[id] || []).push(outer);
        });
      });
    });
    return out;
  }

  // Bibliothèque encore stockée dans un dashboard de l'utilisateur (1.x, option `library`) : ses cartes
  // en affichent les templates, quelle que soit la bibliothèque qu'elles nomment
  function isOldLibrary(path) {
    return path !== SHARED_DASHBOARD && libraryEntry(path).legacy;
  }

  // Ses templates masqueraient, sur son dashboard, ceux-ci (la bibliothèque principale)
  function maskedTemplates(path) {
    return isOldLibrary(path) ? libraryEntry(SHARED_DASHBOARD).templates : {};
  }

  // Dashboard qui contient un template 1.x : celui de la bibliothèque, ou celui d'où on le voit.
  // null : stockage système, ou original decluttering-card. which : le template, { entry
  // (bibliothèque), name, scope, dashboard (celui d'où on le voit) }.
  function templateHome(which) {
    if (which.scope === SCOPE_LOCAL) return which.dashboard;
    return which.scope === SCOPE_SHARED && which.entry.legacy ? which.entry.path : null;
  }

  function hasOwnTemplate(usage, dashboard, name) {
    const found = usage.dashboards[dashboard || DEFAULT_DASHBOARD];
    return !!found && hasVar(ownTemplates(found.config), name);
  }

  // Templates qu'affichent les cartes d'un dashboard (usage.dashboards), posées sur une vue ou
  // contenues dans un autre template : [{ id, name, scope, raw }]
  function shownTemplates(dash) {
    const shown = [];
    const seen = new Set();
    const visit = function (root) {
      templateCards(root).forEach(function (card) {
        const id = templateId(card.library, card.template);
        if (seen.has(id)) return;
        seen.add(id);
        const found = allTemplates(libraryEntry(card.library || SHARED_DASHBOARD), dash)[card.template];
        if (!found) return;
        shown.push(Object.assign({ id: id, name: card.template }, found));
        visit(found.raw);
      });
    };
    visit(dash.cards);
    return shown;
  }

  // Dashboards dont des cartes affichent un autre template de ce nom, différent de raw, dont celui-ci
  // prendrait la place, créé sous ce nom dans la bibliothèque : leur propre original decluttering-card,
  // sauf celui du dashboard here (c'est lui que l'on modifie), ou n'importe lequel si la bibliothèque est
  // encore stockée dans leur dashboard (1.x).
  function shadowedOn(usage, path, name, raw, here) {
    const id = templateId(path, name);
    return Object.values(usage.dashboards).filter(function (dash) {
      const isHome = isOldLibrary(path) && isDashboard(path, dash.urlPath);
      if (!isHome && !hasVar(listToObject(dash.config[LEGACY_KEY]), name)) return false;
      return shownTemplates(dash).some(function (x) {
        if (x.scope === SCOPE_LEGACY ? isDashboard(dash.urlPath, here) : !isHome) return false;
        return (isHome ? x.name === name : x.id === id) && !sameContent(x.raw, raw);
      });
    });
  }

  // Templates partagés, affichés sur le dashboard here, qui y contiennent son propre template 1.x name : une fois
  // celui-ci renommé, ils y afficheraient l'autre template du même nom, celui de leur bibliothèque
  function unmaskedIn(usage, here, name) {
    const dash = usage.dashboards[here];
    const own = dash && ownValue(ownTemplates(dash.config), name);
    const isOther = function (card) {
      const other = card.template === name && ownValue(libraryEntry(card.library || SHARED_DASHBOARD).templates, name);
      return !!other && !sameContent(other, own);
    };
    return own ? shownTemplates(dash).filter((x) => x.scope === SCOPE_SHARED && templateCards(x.raw).some(isOther)) : [];
  }

  // Deux templates affichent la même chose : leur description, leurs champs et la façon dont ils
  // sont écrits n'y changent rien
  function sameContent(a, b) {
    if (sameConfig(a, b)) return true;
    const [first, second] = [a, b].map(function (raw) {
      const out = normalizeTemplate(raw) ? draftToRaw(draftFromTemplate(null, { raw: raw })) : null;
      return out && Object.assign(out, { description: undefined, fields: undefined });
    });
    return !!first && !!second && sameConfig(first, second);
  }

  // Utilisations d'un template (which : voir templateHome) : cartes des dashboards (usage), et
  // autres templates qui contiennent une de ses cartes, d'une bibliothèque (nested) ou d'un
  // dashboard. Un dashboard qui a son propre template 1.x du même nom affiche celui-là, sans avoir
  // à nommer la bibliothèque ; un original decluttering-card n'est affiché que sur son dashboard.
  function usageOf(usage, nested, which) {
    const { entry, name, scope } = which;
    const home = templateHome(which);
    const library = home || entry.path;
    const places = [];
    const templates = [];
    const outer = new Set();
    const seen = new Set(home ? [home, entry.path, SHARED_DASHBOARD] : [entry.path]);
    seen.forEach(function (path) {
      const id = templateId(path, name);
      const shown = function (place) {
        if (scope === SCOPE_LEGACY) return isDashboard(place.dashboard, which.dashboard);
        if (home && sameDashboard(place.dashboard, home)) return true;
        return path === library && !hasOwnTemplate(usage, place.dashboard, name);
      };
      const found = usage.byId[id] || { places: [], templates: [] };
      places.push.apply(places, found.places.filter(shown));
      found.templates.filter(shown).forEach(function (x) {
        if (!sameDashboard(x.dashboard, entry.path)) templates.push(x); // bibliothèque 1.x : déjà dans nested
      });
      // un template du stockage système du même nom est celui que contiennent les autres templates
      if (scope !== SCOPE_SHARED && hasVar(entry.templates, name)) return;
      (nested[id] || []).forEach(function (x) {
        outer.add(x);
      });
    });
    // les cartes de son dashboard l'affichent aussi quand elles nomment une autre bibliothèque
    const dash = home ? usage.dashboards[home] : null;
    new Set(dash ? dash.cards.map((card) => card.library || SHARED_DASHBOARD) : []).forEach(function (path) {
      const found = usage.byId[templateId(path, name)];
      if (found && !seen.has(path)) places.push.apply(places, found.places.filter((place) => sameDashboard(place.dashboard, home)));
    });
    const cards = places.reduce(function (n, place) {
      return n + place.cards;
    }, 0);
    const dashboards = new Set(
      places.map(function (place) {
        return place.dashboard;
      })
    ).size;
    return {
      cards: cards,
      dashboards: dashboards,
      places: places,
      templates: Array.from(outer)
        .concat(templates)
        .filter(function (x) {
          return x.name !== name || !!x.library;
        })
    };
  }

  // Phrase des confirmations : utilisations du template (which), ou ce qui n'a pas pu être lu.
  function describeUsage(hass, lang, which) {
    return countAllTemplateUsages(hass).then(
      function (usage) {
        const found = usageOf(usage, nestedUses(which.entry, usage.libraries), which);
        const text = [tSub(lang, "usageCount", found)];
        if (found.templates.length) {
          const names = found.templates.map(function (x) {
            return x.name + (x.library ? " (" + tSub(lang, "trashLibrary", { name: x.library }) + ")" : "");
          });
          text.push(tSub(lang, "usageTemplates", { count: names.length, names: names.join(", ") }));
        }
        if (usage.unread) text.push(tSub(lang, "usagePartial", { count: usage.unread }));
        return text.join(" ");
      },
      function () {
        return t(lang, "usageUnknown");
      }
    );
  }

  // Nom de template tiré du type d'une carte ou du titre d'une section
  function plainName(text) {
    return String(text || "").replace(/^custom:/, "").replace(/[^A-Za-z0-9_-]/g, "_") || "template";
  }

  function uniqueName(base, taken) {
    let name = base;
    let i = 2;
    while (hasVar(taken, name)) name = base + "_" + i++;
    return name;
  }

  // ---------------------------------------------------------------------------
  // Brouillon de template : carte concrète + variables liées à des chemins

  function guessField(value, previous, label) {
    const field = isObject(previous) ? clone(previous) : {};
    if (!isObject(field.selector)) {
      if (typeof value === "boolean") field.selector = { boolean: {} };
      else if (typeof value === "number") field.selector = { number: { mode: "box" } };
      else if (typeof value === "string" && ENTITY_RE.test(value)) field.selector = { entity: { domain: value.split(".")[0] } };
      else if (typeof value === "string" && /^mdi:/.test(value)) field.selector = { icon: {} };
      else field.selector = value !== null && typeof value === "object" ? { object: {} } : { text: {} };
    }
    if (label) field.label = label;
    return field;
  }

  function suggestVarName(path, taken) {
    let base = String(path[path.length - 1]).replace(/[^A-Za-z0-9_-]/g, "_");
    if (/^\d+$/.test(base)) base = String(path[path.length - 2] || "value") + "_" + base;
    let name = base;
    let i = 2;
    while (taken.indexOf(name) !== -1) name = base + "_" + i++;
    return name;
  }

  // Template -> brouillon : chaque « [[x]] » exact reprend sa valeur par défaut (ou celle de la
  // carte) pour que l'éditeur natif reçoive de vraies valeurs. Sans valeur à montrer (aucune,
  // objet, liste, texte qui cite une autre variable), le réglage reste écrit « [[x]] », mais il
  // est lié quand même : le changer change la variable.
  function draftFromTemplate(name, found, given, path) {
    const tpl = normalizeTemplate(found.raw);
    const values = listToObject(given);
    const card = clone(tpl.config);
    const vars = [];
    const extra = clone(tpl.defaults);
    leafPaths(card).forEach(function (leaf) {
      if (typeof leaf.value !== "string") return;
      const m = leaf.value.match(EXACT_VAR_RE);
      if (!m) return;
      const hasDefault = hasVar(tpl.defaults, m[1]);
      let value = hasDefault ? tpl.defaults[m[1]] : values[m[1]];
      if (value === undefined || value === null || typeof value === "object" || (typeof value === "string" && value.indexOf("[[") !== -1)) {
        value = leaf.value;
      } else {
        setPath(card, leaf.path, value);
        delete extra[m[1]];
      }
      const field = tpl.fields[m[1]];
      vars.push({ name: m[1], path: leaf.path, value: value, label: (isObject(field) && field.label) || "", noDefault: !hasDefault });
    });
    const asGridCard = asGrid(card);
    if (asGridCard !== card) card.type = GRID_TYPE;
    return {
      path: path, // bibliothèque
      originalName: name,
      originScope: found.scope,
      source: found.raw, // version modifiée (voir rebaseDraft)
      given: values,
      name: name,
      description: tpl.description,
      kind: tpl.kind,
      card: card,
      vars: vars,
      defaults: tpl.defaults,
      extraDefaults: extra,
      fields: clone(tpl.fields),
      grid_options: clone(tpl.grid_options)
    };
  }

  // Nouveau template, sans variable : on en crée avec « Rendre un réglage variable ». Son nom
  // est tiré de autoName au moment de l'écrire (le premier libre), sauf si l'on fixe name.
  function draftFromCard(card, autoName, path) {
    const config = cleanCard(card);
    const gridOptions = isObject(config.grid_options) ? config.grid_options : null;
    delete config.grid_options;
    return {
      path: path,
      originalName: null,
      originScope: null,
      autoName: autoName,
      name: null,
      description: "",
      kind: "card",
      card: config,
      vars: [],
      defaults: {},
      extraDefaults: {},
      fields: {},
      grid_options: gridOptions
    };
  }

  // Valeurs que la carte ouverte et les autres donnent aux variables d'un brouillon (voir usedVars)
  function givenValues(ed) {
    return [ed.given || {}].concat(citingValues[templateId(ed.path, ed.originalName)] || []);
  }

  // Brouillon -> format stocké (compatible decluttering-card).
  function draftToRaw(ed) {
    const config = clone(ed.card);
    const defaults = Object.assign({}, ed.extraDefaults);
    const fields = {};
    const oldFields = isObject(ed.fields) ? ed.fields : {};
    // réglage resté écrit « [[x]] » : rien à changer
    const liveVars = ed.vars.filter(function (v) {
      const value = getPath(ed.card, v.path);
      return value !== undefined && value !== "[[" + v.name + "]]";
    });
    liveVars.forEach(function (v) {
      setPath(config, v.path, "[[" + v.name + "]]");
      if (!hasVar(defaults, v.name) && !v.noDefault) defaults[v.name] = getPath(ed.card, v.path);
    });
    // variable qui n'est plus liée à un réglage, mais encore citée dans un texte, par une autre variable ou
    // par la valeur d'une carte : elle garde sa valeur par défaut
    let missing;
    do {
      missing = Array.from(usedVars([config, ed.grid_options, defaults], givenValues(ed))).filter(function (name) {
        return !hasVar(defaults, name) && hasVar(ed.defaults, name);
      });
      missing.forEach(function (name) {
        defaults[name] = ed.defaults[name];
      });
    } while (missing.length);
    const used = collectVars([config, ed.grid_options, defaults]);
    Object.keys(oldFields).forEach(function (k) {
      if (used.has(k) || hasVar(defaults, k)) fields[k] = oldFields[k];
    });
    liveVars.forEach(function (v) {
      fields[v.name] = guessField(getPath(ed.card, v.path), oldFields[v.name], v.label);
    });
    const raw = {};
    if (ed.description) raw.description = ed.description;
    if (Object.keys(defaults).length) raw.default = defaults;
    if (Object.keys(fields).length) raw.fields = fields;
    if (isObject(ed.grid_options)) raw.grid_options = ed.grid_options;
    raw[ed.kind] = config;
    return raw;
  }

  // Un template à plusieurs cartes est stocké en grille Declutter Plus (12 colonnes,
  // comme une section) ; les anciens vertical-stack restent lus comme des listes.
  // Un vertical-stack dont une carte a une largeur réglée s'affiche en grille :
  // l'utilisateur veut des cartes côte à côte (templates créés en 1.3.0).
  function asGrid(config) {
    if (isObject(config) && config.type === "vertical-stack" && Array.isArray(config.cards)) {
      const sized = config.cards.some(function (card) {
        return isObject(card) && isObject(card.grid_options) && card.grid_options.columns !== undefined;
      });
      if (sized) return Object.assign({}, config, { type: GRID_TYPE });
    }
    return config;
  }

  function isStack(card) {
    return isObject(card) && (card.type === GRID_TYPE || card.type === "vertical-stack") && Array.isArray(card.cards);
  }

  // Ancienne taille d'une carte (layout_options, dashboards de 2024) au format actuel, comme
  // migrateLayoutToGridOptions de HA : une section avait 4 colonnes, elle en a 12.
  function gridOptionsFromLayout(layout) {
    const out = {};
    ["columns", "rows", "min_columns", "min_rows", "max_columns", "max_rows"].forEach(function (key) {
      const value = layout["grid_" + key];
      if (value !== undefined) out[key] = /columns$/.test(key) && typeof value === "number" ? value * 3 : value;
    });
    return out;
  }

  // grid_options est gardé : il fixe la taille de la carte dans la grille.
  function cleanCard(card) {
    const out = clone(card);
    if (isObject(out)) {
      delete out.view_layout;
      if (isObject(out.layout_options) && !isObject(out.grid_options)) out.grid_options = gridOptionsFromLayout(out.layout_options);
      delete out.layout_options;
    }
    return out;
  }

  function draftCards(ed) {
    return isStack(ed.card) ? ed.card.cards : [ed.card];
  }

  function ensureStack(ed) {
    if (isStack(ed.card)) {
      ed.card.type = GRID_TYPE;
      return;
    }
    // carte unique : la taille du template était la sienne, elle la garde dans la grille
    if (isObject(ed.grid_options)) ed.card.grid_options = ed.grid_options;
    ed.grid_options = null;
    ed.card = { type: GRID_TYPE, cards: [ed.card] };
    ed.vars.forEach(function (v) {
      v.path = ["cards", 0].concat(v.path);
    });
  }

  // Décale les variables des cartes à partir de « from » (delta = +1 / -1).
  function shiftVars(ed, from, delta) {
    ed.vars.forEach(function (v) {
      if (v.path[0] === "cards" && Number(v.path[1]) >= from) {
        v.path = ["cards", Number(v.path[1]) + delta].concat(v.path.slice(2));
      }
    });
  }

  function insertDraftCard(ed, index, card) {
    ensureStack(ed);
    shiftVars(ed, index, 1);
    ed.card.cards.splice(index, 0, cleanCard(card));
  }

  function appendDraftCard(ed, card) {
    insertDraftCard(ed, draftCards(ed).length, card);
  }

  // Variables des réglages d'une carte du brouillon
  function cardVars(ed, index) {
    if (!isStack(ed.card)) return ed.vars.slice();
    return ed.vars.filter(function (v) {
      return v.path[0] === "cards" && Number(v.path[1]) === index;
    });
  }

  // Copie une carte juste après elle, liée aux mêmes variables.
  function duplicateDraftCard(ed, index) {
    if (!draftCards(ed)[index]) return false;
    ensureStack(ed);
    const links = cardVars(ed, index);
    insertDraftCard(ed, index + 1, ed.card.cards[index]);
    links.forEach(function (v) {
      ed.vars.push(Object.assign({}, v, { path: ["cards", index + 1].concat(v.path.slice(2)) }));
    });
    return true;
  }

  // Carte à ouvrir dans son éditeur. Celle d'un template à une carte y montre la taille du
  // template, sauf une taille variable : l'éditeur la remplacerait par une valeur fixe.
  function cardToEdit(ed, index) {
    const card = clone(draftCards(ed)[index]);
    if (!isStack(ed.card) && isObject(ed.grid_options) && !collectVars(ed.grid_options).size) card.grid_options = clone(ed.grid_options);
    return card;
  }

  function rowEntity(row) {
    const entity = isObject(row) ? row.entity : row;
    return typeof entity === "string" ? entity : undefined;
  }

  // Nombre de valeurs que deux configs ont en commun, au même endroit ; dans une liste, n'importe où
  function valuesInCommon(a, b) {
    if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return a === b ? 1 : 0;
    const sum = (list) => list.reduce((total, x) => total + x, 0);
    if (Array.isArray(a) !== Array.isArray(b)) return 0;
    if (!Array.isArray(a)) return sum(Object.keys(a).map((key) => valuesInCommon(a[key], ownValue(b, key))));
    const left = b.slice();
    return sum(
      a.map(function (x) {
        const counts = left.map((y) => valuesInCommon(x, y));
        const best = Math.max(0, ...counts);
        if (best) left.splice(counts.indexOf(best), 1);
        return best;
      })
    );
  }

  // Lignes d'une liste (entités, boutons…) entre deux versions d'une carte : lignes
  // inchangées, puis même entité, puis même place entre deux lignes retrouvées.
  // isCards : cartes d'une pile ; une carte changée est, avant cela, celle du même type qui lui ressemble le plus.
  // Résultat : nouvel indice de chaque ancienne ligne, -1 si elle a été retirée.
  function matchRows(before, after, isCards) {
    const map = before.map(function () {
      return -1;
    });
    const used = after.map(function () {
      return false;
    });
    const pass = function (key) {
      const a = before.map(key);
      const b = after.map(key);
      const link = function (i, j) {
        if (i < 0 || j < 0 || i >= a.length || j >= b.length || map[i] !== -1 || used[j]) return false;
        if (a[i] === undefined || a[i] !== b[j]) return false;
        map[i] = j;
        used[j] = true;
        return true;
      };
      // début et fin communs d'abord : départage les lignes identiques
      for (let i = 0; link(i, i); i++);
      for (let i = 1; link(a.length - i, b.length - i); i++);
      for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < b.length && map[i] === -1; j++) link(i, j);
      }
    };
    // HA remplace « light.salon » par « { entity: light.salon } » : même ligne
    pass(function (row) {
      return JSON.stringify(typeof row === "string" ? { entity: row } : row);
    });
    pass(isCards ? (card) => (rowEntity(card) ? card.type + " " + card.entity : undefined) : rowEntity);
    if (isCards) {
      const pairs = [];
      before.forEach(function (card, i) {
        after.forEach(function (other, j) {
          const isFree = map[i] === -1 && !used[j] && isObject(card) && isObject(other) && card.type === other.type;
          const like = isFree ? valuesInCommon(card, other) - 1 : 0; // sans leur type
          if (like > 0) pairs.push({ i: i, j: j, like: like });
        });
      });
      pairs
        .sort((a, b) => b.like - a.like || Math.abs(a.i - a.j) - Math.abs(b.i - b.j))
        .forEach(function ({ i, j }) {
          if (map[i] !== -1 || used[j]) return;
          map[i] = j;
          used[j] = true;
        });
    }
    // lignes changées : autant d'anciennes que de nouvelles entre deux lignes retrouvées,
    // sinon même place dans une liste de même longueur
    for (let start = 0; start < map.length; start++) {
      if (map[start] !== -1) continue;
      let end = start;
      while (end < map.length && map[end] === -1) end++;
      const from = start ? map[start - 1] + 1 : 0;
      const to = end < map.length ? map[end] : after.length;
      const even = to - from === end - start && !used.slice(from, to).some(Boolean);
      for (let i = start; i < end; i++) {
        const j = even ? from + i - start : i;
        if ((even || before.length === after.length) && !used[j]) {
          map[i] = j;
          used[j] = true;
        }
      }
      start = end;
    }
    return map;
  }

  // Nouveau chemin d'un réglage après modification de sa carte ; null s'il a disparu.
  function followPath(before, after, path) {
    const out = [];
    let a = before;
    let b = after;
    for (let i = 0; i < path.length; i++) {
      // variables écrites en liste, devenues un objet (voir _variablesForm)
      if (Array.isArray(a) && isObject(b) && isObject(a[path[i]]) && hasVar(b, path[i + 1])) {
        a = a[path[i]];
        continue;
      }
      const key = Array.isArray(a) && Array.isArray(b) ? matchRows(a, b)[path[i]] : path[i];
      if (key === -1 || key === undefined || b === null || typeof b !== "object") return null;
      const inList = Array.isArray(a);
      a = a[path[i]];
      b = b[key];
      out.push(key);
      if (!inList) continue;
      // ligne passée de « light.salon » à « { entity: light.salon } », ou l'inverse
      if (typeof a === "string" && isObject(b)) return typeof b.entity === "string" ? out.concat("entity") : null;
      if (isObject(a) && typeof b === "string") return i === path.length - 2 && path[i + 1] === "entity" ? out : null;
    }
    return b === undefined ? null : out;
  }

  // Remplace une carte (voir cardToEdit) ; ses variables suivent leur réglage. Renvoie les noms
  // des variables qui ne servent plus : leur réglage a été retiré (ligne supprimée, option effacée).
  function replaceDraftCard(ed, index, card) {
    const list = isStack(ed.card);
    const before = list ? ed.card.cards[index] : ed.card;
    const after = cleanCard(card);
    // variables du template : celles d'une taille remplacée peuvent aussi ne plus servir
    const names = Array.from(new Set(varNames(ed).concat(Array.from(collectVars(ed.grid_options)))));
    const known = names.concat(Object.keys(ed.defaults), Object.keys(ed.fields));
    // taille liée à une variable dans la carte elle-même : elle y reste
    const ownSize = !isObject(ed.grid_options) && ed.vars.some((v) => v.path[0] === "grid_options");
    if (list) {
      // les anciens vertical-stack passent en grille : la largeur des cartes s'applique
      ed.card.type = GRID_TYPE;
      ed.card.cards[index] = after;
    } else {
      ed.card = after;
    }
    if (!list && !ownSize) {
      // carte unique : sa taille est celle du template
      if (isObject(after.grid_options)) ed.grid_options = after.grid_options;
      else if (!collectVars(ed.grid_options).size) ed.grid_options = null;
      delete after.grid_options;
    }
    const base = list ? ["cards", index] : [];
    ed.vars = ed.vars.filter(function (v) {
      if (list && (v.path[0] !== "cards" || Number(v.path[1]) !== index)) return true;
      const path = followPath(before, after, v.path.slice(base.length));
      if (path) v.path = base.concat(path);
      // [[variable]] saisie à la place de la valeur : elle y reste, sans lien à suivre
      return !!path && !citesVariable(getPath(ed.card, v.path), known);
    });
    return forgetUnused(ed, names);
  }

  // Valeur d'un réglage lié : celle affichée ou, s'il reste écrit « [[x]] », le défaut de la
  // variable, sinon la valeur de cette carte ; undefined si elle n'en a pas.
  function varValue(ed, link) {
    const value = getPath(ed.card, link.path);
    if (value !== "[[" + link.name + "]]") return value;
    return hasVar(ed.defaults, link.name) ? ed.defaults[link.name] : ownValue(ed.given, link.name);
  }

  // Oublie celles de ces variables qui ne servent plus nulle part, et renvoie leurs noms.
  function forgetUnused(ed, names) {
    const raw = draftToRaw(ed);
    const used = usedVars([raw[ed.kind], raw.grid_options, raw.default], givenValues(ed));
    return names.filter(function (name) {
      if (used.has(name)) return false;
      delete ed.extraDefaults[name];
      return true;
    });
  }

  // Valeurs de variables changées dans l'éditeur d'une carte. La nouvelle valeur s'applique
  // partout où la variable sert (autre réglage, texte, autre variable), sauf si everywhere(nom)
  // refuse : le réglage changé garde alors sa valeur et quitte la variable.
  // Renvoie { nom: nouvelle valeur }.
  function updateVarValues(ed, everywhere) {
    const changes = {};
    varNames(ed).forEach(function (name) {
      const valueOf = function (v) {
        return getPath(ed.card, v.path);
      };
      const links = ed.vars.filter(function (v) {
        return v.name === name;
      });
      const edited = links.filter(function (v) {
        return !sameConfig(valueOf(v), v.value);
      });
      if (!edited.length) return;
      const value = valueOf(edited[0]);
      const others = links.filter(function (v) {
        return edited.indexOf(v) === -1;
      });
      const defaults = Object.assign({}, ed.extraDefaults);
      delete defaults[name];
      const all = (!others.length && !collectVars([ed.card, ed.grid_options, defaults]).has(name)) || everywhere(name);
      ed.vars = ed.vars.filter(function (v) {
        // réglages de la même carte changés avec deux valeurs : un seul reste lié
        return v.name !== name || others.indexOf(v) !== -1 || (all && sameConfig(valueOf(v), value));
      });
      if (!all) return;
      others.forEach(function (v) {
        setPath(ed.card, v.path, clone(value));
      });
      delete ed.extraDefaults[name]; // la nouvelle valeur remplace ce défaut
      changes[name] = value;
    });
    return changes;
  }

  function varNames(ed) {
    return Array.from(
      new Set(
        ed.vars.map(function (v) {
          return v.name;
        })
      )
    );
  }

  // Retire une carte ; false si c'était la dernière. Renvoie les noms des variables qui ne
  // servent plus.
  function removeDraftCard(ed, index) {
    if (!isStack(ed.card) || ed.card.cards.length <= 1 || !(index in ed.card.cards)) return false;
    ed.card.type = GRID_TYPE;
    const links = cardVars(ed, index);
    const cited = collectVars(ed.card.cards[index]);
    ed.vars = ed.vars.filter(function (v) {
      return links.indexOf(v) === -1;
    });
    ed.card.cards.splice(index, 1);
    shiftVars(ed, index + 1, -1);
    if (ed.card.cards.length === 1) unwrapCard(ed);
    links.forEach(function (v) {
      cited.add(v.name);
    });
    return forgetUnused(ed, Array.from(cited));
  }

  // Grille d'une seule carte : le template redevient cette carte. Elle reste une grille si
  // quelque chose est réglé sur l'ensemble (titre, même variable, conditions d'affichage…), ou si
  // la carte entière est donnée par une variable.
  function unwrapCard(ed) {
    const own = Object.keys(ed.card).some(function (key) {
      return key !== "type" && key !== "cards" && (key !== "title" || !!ed.card.title);
    });
    const linked = ed.vars.some(function (v) {
      return v.path[0] !== "cards";
    });
    if (own || linked || !isObject(ed.card.cards[0])) return;
    ed.card = ed.card.cards[0];
    ed.vars.forEach(function (v) {
      v.path = v.path.slice(2);
    });
    // sa taille devient celle du template, où une variable s'écrit « [[x]] »
    if (isObject(ed.card.grid_options)) {
      ed.vars = ed.vars.filter(function (v) {
        if (v.path[0] !== "grid_options") return true;
        setPath(ed.card, v.path, "[[" + v.name + "]]");
        return false;
      });
      ed.grid_options = ed.card.grid_options;
    }
    delete ed.card.grid_options;
  }

  // Déplace une carte (glisser-déposer de l'aperçu) ; les chemins des variables suivent.
  function moveDraftCard(ed, from, to) {
    if (!isStack(ed.card)) return false;
    const cards = ed.card.cards;
    if (from === to || from < 0 || to < 0 || from >= cards.length || to >= cards.length) return false;
    ed.card.type = GRID_TYPE;
    const order = Object.keys(cards).map(Number);
    order.splice(to, 0, order.splice(from, 1)[0]);
    ed.card.cards = order.map(function (i) {
      return cards[i];
    });
    ed.vars.forEach(function (v) {
      if (v.path[0] === "cards") v.path = ["cards", order.indexOf(Number(v.path[1]))].concat(v.path.slice(2));
    });
    return true;
  }

  // Place d'une carte de shown dans fresh, autre version du même template ; -1 si elle y a
  // disparu ou changé (contenu, variables, taille du template pour une carte unique).
  function locateCard(shown, index, fresh) {
    const keys = [shown, fresh].map(function (ed) {
      return draftCards(ed).map(function (card, i) {
        const skip = isStack(ed.card) ? 2 : 0;
        const links = cardVars(ed, i).map(function (v) {
          return [v.name].concat(v.path.slice(skip));
        });
        return JSON.stringify([card, links, skip ? null : ed.grid_options]);
      });
    });
    const found = matchRows(keys[0], keys[1])[index];
    return found !== undefined && keys[1][found] === keys[0][index] ? found : -1;
  }

  // Modifie un brouillon par change(brouillon, place) et garde cette modification, pour pouvoir
  // la refaire sur une version plus récente du template (rebaseDraft). place(i) : place de la
  // i-ième carte affichée, -1 si elle a disparu. null si la modification est impossible.
  function changeDraft(ed, change) {
    ed.redo = change;
    const done = change(ed, function (index) {
      return index;
    });
    return done ? ed : null;
  }

  // Modification (voir changeDraft) : ajoute des cartes à la fin
  function addCards(cards) {
    return function (ed) {
      cards.forEach(function (card) {
        appendDraftCard(ed, card);
      });
      return true;
    };
  }

  // Réglages liés à une variable
  function draftLinks(ed) {
    return ed.vars.map(function (v) {
      return [v.name, v.path];
    });
  }

  // Template à écrire : celui du brouillon ou, si le template a changé ailleurs depuis (current),
  // la même modification refaite sur sa version actuelle : ed.redo(brouillon, place), où place(i)
  // retrouve la i-ième carte affichée. null si les deux ne peuvent pas être réunies.
  function rebaseDraft(ed, current) {
    if (sameConfig(current, ed.source)) return draftToRaw(ed);
    if (!ed.redo || !normalizeTemplate(current)) return null;
    const open = function (raw) {
      return draftFromTemplate(ed.originalName, { raw: raw, scope: ed.originScope }, ed.given, ed.path);
    };
    const shown = open(ed.source);
    const fresh = open(current);
    const place = function (index) {
      return locateCard(shown, index, fresh);
    };
    return fresh.kind === ed.kind && ed.redo(fresh, place) ? draftToRaw(fresh) : null;
  }

  // ---------------------------------------------------------------------------
  // Grille à 12 colonnes (comme une section de HA)

  const GRID_STYLE =
    ".dp-grid{display:grid;grid-template-columns:repeat(" + GRID_COLUMNS + ",minmax(0,1fr));" +
    "gap:var(--row-gap,8px) var(--column-gap,8px);align-items:start}" +
    ".dp-cell{position:relative;min-width:0;grid-column:span " + GRID_COLUMNS + "}" +
    ".dp-cell>*{display:block}" +
    // hauteur réglée en rangées : mêmes mesures que dans une section
    ".dp-cell.dp-fit{grid-row:span var(--dp-span);" +
    "height:calc(var(--dp-rows)*(var(--ha-section-grid-row-height,56px) + var(--row-gap,8px)) - var(--row-gap,8px))}" +
    ".dp-cell.dp-fit>*{height:100%}" +
    // hauteur réglée dans le template affiché : un minimum, un contenu plus haut chevaucherait la carte suivante
    ".dp-cell.dp-least{display:grid;grid-template-columns:minmax(0,1fr);" +
    "min-height:calc(var(--dp-rows)*(var(--ha-section-grid-row-height,56px) + var(--row-gap,8px)) - var(--row-gap,8px))}" +
    ".dp-cell.dp-least>*{height:100%}" +
    // case masquée par sa carte (visibilité, pop-up fermée) : ne réserve pas de place
    ".dp-cell:has(>hui-card[hidden]),.dp-cell:has(>hui-card[style*='display: none']){display:none}" +
    ".dp-hidden{grid-column:1/-1;font-size:12px;color:var(--secondary-text-color);text-align:center;padding:4px 8px;" +
    "border:1px dashed var(--divider-color);border-radius:var(--ha-card-border-radius,12px)}" +
    // titre d'une pile : même style que le vertical-stack de HA
    ".dp-title{display:block;margin:0;padding:24px 16px 16px;color:var(--ha-card-header-color,var(--primary-text-color));" +
    "text-align:var(--ha-stack-title-text-align,start);font-family:var(--ha-card-header-font-family,inherit);" +
    "font-size:var(--ha-card-header-font-size,var(--ha-font-size-2xl,24px));font-weight:var(--ha-font-weight-normal,400);" +
    "letter-spacing:-0.012em;line-height:var(--ha-line-height-condensed,1.2)}";

  function createTitle(text) {
    const title = document.createElement("h1");
    title.className = "dp-title";
    title.textContent = text;
    return title;
  }

  // Masqué hors édition : pop-up Bubble Card fermée, ou carte à conditions de visibilité.
  function isHiddenOutsideEdit(config) {
    return isBubblePopup(config) || (isObject(config) && Array.isArray(config.visibility) && config.visibility.length > 0);
  }

  // Mention « +N cartes masquées » du mode édition : pop-ups écartées (skipped), et cartes que
  // leurs conditions masquent, suivies en direct.
  function createHiddenNote(hass, cards, skipped) {
    const lang = resolveLang(hass);
    const note = document.createElement("div");
    note.className = "dp-hidden";
    note.title = t(lang, "hiddenCardsHint");
    const update = function () {
      const hidden = cards.filter(function (card) {
        return card.hasAttribute("hidden") || card.style.display === "none";
      }).length;
      note.textContent = tSub(lang, "hiddenCards", { count: skipped + hidden });
      note.hidden = !(skipped + hidden);
    };
    update();
    if (typeof MutationObserver === "function") {
      const observer = new MutationObserver(update);
      cards.forEach(function (card) {
        observer.observe(card, { attributes: true, attributeFilter: ["hidden", "style"] });
      });
    }
    return note;
  }

  // Faux pour une carte facultative (« [[carte]] ») laissée vide : rien à afficher.
  function isGivenCard(config) {
    return config !== null && config !== undefined && config !== "";
  }

  // HA attend des nombres ; une variable peut donner un texte (« 6 »).
  function numericSize(options) {
    const out = {};
    Object.keys(options).forEach(function (key) {
      const value = options[key];
      out[key] = typeof value === "string" && value.trim() && isFinite(value) ? Number(value) : value;
    });
    return out;
  }

  // Cartes natives sans hauteur propre dans une grille : elles remplissent la place donnée
  const FILL_RE = /^(calendar|iframe|logbook|map|[a-z-]+-sankey)$/;

  // Cartes qui doivent savoir où elles sont (layout, donné par HA) : celles-là, et un template, qui
  // le transmet à sa carte
  function followsLayout(config) {
    return isObject(config) && (isTemplateCard(config) || FILL_RE.test(config.type));
  }

  // Taille réglée sur une carte
  function givenSize(config) {
    if (!isObject(config)) return {};
    if (isObject(config.grid_options)) return numericSize(config.grid_options);
    return isObject(config.layout_options) ? numericSize(gridOptionsFromLayout(config.layout_options)) : {};
  }

  // La hauteur d'une carte (el) est-elle donnée ? Réglée, sur elle ou dans le template qu'elle affiche,
  // ou habituelle pour une carte qui n'en a pas d'elle-même
  function hasRows(config, el) {
    const set = givenSize(config).rows;
    if (set !== undefined) return typeof set === "number";
    if (!isTemplateCard(config)) return isObject(config) && FILL_RE.test(config.type);
    const card = el && (el._element || el); // carte affichée par hui-card
    const shown = card && !card._listed && card._rendered;
    if (!shown) return false;
    const given = numericSize(shown.grid_options || {}).rows;
    return given !== undefined ? typeof given === "number" : hasRows(shown.config, card._child);
  }

  // Carte sans hauteur propre, posée telle quelle ou affichée par un template
  function fillsSpace(config, el) {
    if (!isTemplateCard(config)) return isObject(config) && FILL_RE.test(config.type);
    const card = el && (el._element || el);
    return !!card && !card._listed && !!card._rendered && fillsSpace(card._rendered.config, card._child);
  }

  // Taille d'une carte dans la grille. Largeur : grid_options de la carte, sinon sa taille
  // habituelle (getGridOptions), sinon pleine largeur. Hauteur : celle qui lui est donnée (hasRows),
  // dans les limites de la carte ; sinon rows vaut 0, la carte prend sa hauteur naturelle. isLeast :
  // hauteur réglée dans le template affiché, la carte grandit si son contenu est plus haut.
  function gridSize(config, el) {
    let usual = null;
    try {
      usual = el && typeof el.getGridOptions === "function" ? el.getGridOptions() : null;
    } catch (e) {}
    const limits = Object.assign({}, numericSize(usual || {}), givenSize(config));
    let columns = limits.columns;
    if (columns === undefined || columns === null || columns === "full") columns = GRID_COLUMNS;
    columns = Math.round(Number(columns));
    let rows = hasRows(config, el) && typeof limits.rows === "number" ? limits.rows : 0; // décimal possible (Bubble Card)
    if (rows) {
      if (typeof limits.min_rows === "number") rows = Math.max(rows, limits.min_rows);
      if (typeof limits.max_rows === "number") rows = Math.min(rows, limits.max_rows);
    }
    return {
      columns: isFinite(columns) ? Math.max(1, Math.min(GRID_COLUMNS, columns)) : GRID_COLUMNS,
      rows: Math.max(0, rows),
      isLeast: givenSize(config).rows === undefined && !fillsSpace(config, el)
    };
  }

  // Les cartes chargées à la demande ne connaissent leur taille qu'une fois définies.
  function layoutGrid(cells) {
    const apply = function () {
      cells.forEach(function (cell) {
        const size = gridSize(cell.config, cell.card);
        cell.el.style.gridColumn = "span " + size.columns;
        cell.el.classList.toggle("dp-fit", !!size.rows && !size.isLeast);
        cell.el.classList.toggle("dp-least", !!size.rows && size.isLeast);
        cell.el.style.setProperty("--dp-rows", String(size.rows));
        cell.el.style.setProperty("--dp-span", String(Math.max(1, Math.round(size.rows))));
      });
    };
    apply();
    GRID_REFRESH_MS.forEach(function (ms) {
      setTimeout(apply, ms);
    });
  }

  class DeclutterPlusGrid extends HTMLElement {
    constructor() {
      super();
      this._config = null;
      this._hass = null;
      this._preview = false;
      this._cards = [];
      this._cells = [];
      this.attachShadow({ mode: "open" });
    }

    set preview(v) {
      if (this._preview === !!v) return;
      this._preview = !!v;
      // la liste des cartes affichées dépend du mode édition : reconstruire
      if (this._config && helpers) this._build();
    }

    get preview() {
      return this._preview;
    }

    setConfig(config) {
      if (!isObject(config) || !Array.isArray(config.cards)) throw new Error("'cards' must be a list of cards");
      this._config = config;
      loadHelpers().then(this._build.bind(this), function (e) {
        console.error("[declutter-plus] grid init failed", e);
      });
    }

    set hass(hass) {
      this._hass = hass;
      this._cards.forEach(function (card) {
        card.hass = hass;
      });
    }

    _build() {
      const root = this.shadowRoot;
      root.innerHTML = "";
      const style = document.createElement("style");
      style.textContent = GRID_STYLE;
      root.appendChild(style);
      if (this._config.title) root.appendChild(createTitle(this._config.title));
      const grid = document.createElement("div");
      grid.className = "dp-grid";
      const cells = (this._cells = []);
      this._cards = [];
      let skipped = 0;
      this._config.cards.filter(isGivenCard).forEach((config) => {
        // mode édition du dashboard : les pop-ups fermées ne sont pas montrées
        if (this._preview && isBubblePopup(config)) {
          skipped++;
          return;
        }
        const cell = document.createElement("div");
        cell.className = "dp-cell";
        // une carte à conditions est rendue comme hors édition : elle se masque si besoin
        const card = createHuiCard(config, this._hass, this._preview && !isHiddenOutsideEdit(config));
        const item = { el: cell, config: config, card: card };
        // repli sans hui-card : la carte se recrée elle-même (écouteur sur la cellule)
        cell.addEventListener("ll-rebuild", (ev) => {
          if (item.card.localName === "hui-card") return;
          ev.stopPropagation();
          const fresh = helpers.createCardElement(config);
          if (this._hass) fresh.hass = this._hass;
          cell.replaceChild(fresh, item.card);
          this._cards[this._cards.indexOf(item.card)] = fresh;
          item.card = fresh;
          layoutGrid([item]);
        });
        // carte chargée ou reconstruite après coup : sa taille est peut-être enfin connue
        cell.addEventListener("card-updated", () => layoutGrid([item]));
        if (this._hass) card.hass = this._hass;
        cell.appendChild(card);
        grid.appendChild(cell);
        this._cards.push(card);
        cells.push(item);
      });
      root.appendChild(grid);
      layoutGrid(cells);
      if (this._preview) grid.appendChild(createHiddenNote(this._hass, this._cards, skipped));
    }

    // Cartes côte à côte : la plus haute de chaque ligne
    getCardSize() {
      const columns = this._cells.map(function (cell) {
        return gridSize(cell.config, cell.card).columns;
      });
      const title = this._config && this._config.title ? 1 : 0;
      return Promise.all(
        this._cards.map(function (card) {
          return typeof card.getCardSize === "function" ? card.getCardSize() : 1;
        })
      ).then(function (sizes) {
        let total = title;
        let highest = 0;
        let used = 0;
        sizes.forEach(function (size, i) {
          if (used + columns[i] > GRID_COLUMNS) {
            total += highest;
            highest = used = 0;
          }
          used += columns[i];
          highest = Math.max(highest, size);
        });
        return total + highest;
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Fenêtre d'édition de Home Assistant : templates en cours de création
  //
  // Une session par carte ouverte dans la boîte (ses paramètres), gardée quand un éditeur de
  // carte s'ouvre par-dessus. creations : templates nommés mais pas encore écrits, par
  // identifiant (voir templateId). parent : session de la carte qui a ouvert cet éditeur.
  // opening : commun à tous les éditeurs ouverts depuis le dashboard ; lovelace : voir openedOn.
  // opened : le dashboard à l'ouverture de la boîte ; moved : voir countMoves ; isPage : c'est celui de la
  // page, et non celui d'une autre extension ; place : la carte ouverte dans opened, si elle y est
  // (l'original, pour une carte dupliquée) ; isNew : nouvelle carte ; attempts : dashboards déjà montrés ou
  // envoyés avec la carte, et sa place, { config, path, moved } ; shown : même chose, pour la version que la page
  // montrait au clic sur Enregistrer ; earlier : enregistrements précédents de la même carte, encore surveillés
  // (saveOnDashboard), { opened, moved, place, isNew, replaced (le dashboard juste avant) }.
  // card : carte à enregistrer, telle qu'au clic sur Enregistrer, puis tenue à jour (followChange) ;
  // saving : cet enregistrement, peut-être encore en cours.
  // pasted : carte collée, pas encore dans un template, { card, tries (voir newTries) }.
  // detached : carte dont le template a été supprimé d'ici, { at (sa place dans la boîte), card, path (bibliothèque),
  // given (template et variables qu'elle avait) } (_reattach).
  // dirty : carte modifiée ; HA l'oublie quand la boîte se rouvre (voir forceDialogDirty).
  //
  // Template en cours de création : { name, description, path, session, before (template et
  // variables de la carte avant la création), known (nom enregistré dans creations), paste (carte
  // collée), tries, writing (écriture en cours), done (écrit) }. Il est écrit à la première carte
  // ajoutée, ou au clic sur Enregistrer de Home Assistant.
  const sessions = new WeakMap();
  const savingSessions = new Set(); // enregistrement en cours, même si la boîte est déjà fermée
  let lastReady = Promise.resolve(); // les cartes d'un dashboard sont données à HA dans l'ordre des clics

  function newSession(parent) {
    return {
      creations: Object.create(null),
      parent: parent || null,
      opening: parent ? parent.opening : { lovelace: findLovelace(null), declHidden: false },
      opened: null,
      moved: 0,
      isPage: false,
      place: null,
      isNew: false,
      attempts: [],
      shown: null,
      earlier: [],
      card: null,
      saving: null,
      pasted: null,
      detached: null
    };
  }

  // Écritures demandées par les éditeurs de cette page, encore en cours, et la session de chacun. Enregistrer
  // de Home Assistant attend leur fin (_hookSave) : la carte, le template et le dashboard s'écriraient
  // sinon l'un par-dessus l'autre.
  const running = new Map();

  function trackWrite(promise, session) {
    const end = function () {
      running.delete(promise);
    };
    running.set(promise, session);
    promise.then(end, end);
    return promise;
  }

  // Laisse finir ce qui suit une promesse, ici et dans Home Assistant
  function nextTurn() {
    return new Promise(function (resolve) {
      setTimeout(resolve, 0);
    });
  }

  // Attend la fin de ces écritures et de leurs suites (carte reliée au template créé). Rejetée si l'une de
  // cette session échoue ; un autre échec est annoncé par l'éditeur qui l'a demandée.
  function writesDone(session) {
    if (!running.size) return Promise.resolve();
    const ends = Array.from(running, ([promise, from]) => (session && from === session ? promise : promise.catch(function () {})));
    return Promise.all(ends)
      .then(nextTurn)
      .then(() => writesDone(session));
  }

  // Session de la boîte d'édition affichée ; null sans boîte
  function dialogSession() {
    const dialog = activeEditDialog();
    const params = dialog && dialog._params;
    if (!params) return null;
    if (!sessions.has(params)) {
      // boîte rouverte par une autre extension (Bubble Card) avec les mêmes fonctions : même session
      const known = params.saveCardConfig && params.saveCardConfig.session;
      const session = known || newSession(null);
      const page = openedOn(session.opening);
      const given = params.lovelaceConfig;
      const opened = asPage(given || (page && page.config));
      const place = findConfigPath(opened, params.cardConfig);
      // cette carte elle-même, pas une autre identique
      const isThis = !!place && getPath(opened, place) === params.cardConfig;
      // ou une autre, qui l'a remplacée dans le dashboard (pop-up migrée par Bubble Card)
      const typeIn = (config) => (getPath(config, session.place) || {}).type;
      const isReplaced = !!session.place && typeIn(session.opened) !== params.cardConfig.type && typeIn(opened) === params.cardConfig.type;
      if (!known || isThis || isReplaced) {
        session.opened = opened;
        session.moved = countMoves(given || (page && page.config));
        // HA fige la config de ses dashboards ; elle a pu changer dans la page depuis (sélecteur ouvert)
        session.isPage = !given || Object.isFrozen(given) || (!!page && given === page.config);
        if (isThis || !isReplaced) session.place = isThis ? place : null;
        session.isNew = !!params.isNew;
        session.attempts = [];
        session.shown = null;
        session.earlier = [];
      }
      sessions.set(params, session);
      if (!known) showPending(dialog, params, session);
      usageScan = null; // HA a pu enregistrer une carte depuis la boîte précédente
    }
    return sessions.get(params);
  }

  // Sa boîte est-elle encore ouverte ?
  function isOpenSession(session) {
    const dialog = activeEditDialog();
    return !!dialog && !!dialog._params && sessions.get(dialog._params) === session;
  }

  // Carte rouverte alors que son enregistrement précédent attend encore (la page ne l'a pas) : la boîte
  // montre cette version, sinon la suivante effacerait ses changements.
  function showPending(dialog, params, session) {
    const now = (x) => withMoves(x.opened, dashboardPath(openedOn(x.opening)), x.moved);
    const isSame = function (other) {
      const place = other.place && !other.isNew && followPlace(now(session), now(other), other.place, true);
      return !!place && sameConfig(place, session.place) && !sameConfig(other.card, params.cardConfig);
    };
    const pending = !session.isNew && Array.from(savingSessions).reverse().find((x) => !x.parent && isSame(x));
    if (!pending) return;
    session.creations = pending.creations;
    session.attempts = pending.attempts;
    setTimeout(function () {
      if (dialog._params !== params) return;
      const next = Object.assign({}, params, { cardConfig: clone(pending.card) });
      sessions.set(next, session);
      dialog.showDialog(next);
      syncDialogYaml(dialog, next);
    }, 0);
  }

  // Template en cours de création, ici ou dans une carte parente ; other : pas celui-ci
  function findCreation(session, id, other) {
    for (let s = session; s; s = s.parent) {
      if (s.creations[id] && s.creations[id] !== other) return s.creations[id];
    }
    return null;
  }

  // Sessions dont la carte peut encore être enregistrée : affichée, parente, en cours d'enregistrement, ou à
  // remettre si une autre page l'efface (heldSaves)
  function keptSessions() {
    const kept = new Set();
    const held = Array.from(heldSaves, (see) => see.session);
    [dialogSession()].concat(Array.from(savingSessions), held, openChildren.map((child) => child.session)).forEach(function (first) {
      for (let s = first; s; s = s.parent) kept.add(s);
    });
    return kept;
  }

  // Suivre un changement dans tout ce qui est gardé en mémoire et sera enregistré plus tard : carte
  // ou pile affichée, cartes parentes, cartes collées, cartes en cours d'enregistrement.
  // change(config, dashboard) rend une copie changée, ou la même config ; dashboard : celui où est
  // la carte. Renvoie true si la carte ou la pile affichée a changé.
  function followChange(change) {
    const shown = dialogSession();
    // la même config donne la même copie : la carte affichée et celle à enregistrer restent liées
    const done = new Map();
    const follow = function (session) {
      return function (config) {
        if (!done.has(config)) done.set(config, change(config, dashboardPath(openedOn(session.opening))));
        return done.get(config);
      };
    };
    keptSessions().forEach(function (session) {
      const next = follow(session);
      Object.keys(session.creations).forEach(function (id) {
        session.creations[id].paste = next(session.creations[id].paste);
      });
      session.card = next(session.card);
    });
    openChildren.concat(Array.from(waitingChildren)).forEach(function (child) {
      child.change(follow(child.session));
    });
    if (!shown) return false;
    return changeDialogConfig(function (root) {
      const next = follow(shown)(root);
      return next === root ? null : next;
    });
  }

  // Même chose pour les templates 1.x (names) du dashboard home, déplacés dans la bibliothèque library :
  // voir nameLibrary
  function followMove(home, names, library) {
    addMove((card, dashboard) => isDashboard(home, dashboard) && nameCard(card, names, library));
    followChange(function (config, dashboard) {
      if (!isDashboard(home, dashboard)) return config;
      const next = clone(config);
      return nameLibrary(next, names, library) ? next : config;
    });
  }

  // Même chose pour un template renommé
  function followRename(rename) {
    openChildren.concat(Array.from(waitingChildren)).forEach(function (child) {
      const dashboard = dashboardPath(openedOn(child.session.opening));
      if (isRenamedOn(dashboard, rename)) child.rename(renameOn(dashboard, rename));
    });
    return followChange(function (config, dashboard) {
      return isRenamedOn(dashboard, rename) ? renamedCopy(config, renameOn(dashboard, rename)) : config;
    });
  }

  // Templates 1.x d'un dashboard mis dans une bibliothèque (path) par une autre page, sous le même nom ou un autre
  // (isOwn), et renommages faits ensuite, dans l'ordre : { path, scope, dashboard, from, to, others, isOwn }. Gardés
  // tant que cette page a une version d'avant de ce dashboard, et n'en a pas lu une à jour.
  let othersOwn = [];
  // Templates 1.x qui n'y sont plus, alors que la page en montre encore cette version (config → noms)
  const movedAway = new WeakMap();

  // Renommage fait par une autre page, dans cette bibliothèque : ce que celle-ci garde en mémoire suit, comme pour un
  // des siens. Un template 1.x est d'abord écrit, puis les cartes de son dashboard sont mises à jour : voir followOwn.
  // Un renommage qui vient après celui-là l'attend aussi, sur ce dashboard.
  function followOthers(entry, { from, to, dashboard }) {
    const wait = function (x) {
      othersOwn.push({ path: entry.path, scope: SCOPE_LOCAL, dashboard: x, from: from, to: to, others: [], isOwn: !!dashboard });
    };
    if (dashboard) wait(dashboard);
    forgetOwn();
    if (dashboard) return;
    const waiting = Array.from(new Set(othersOwn.map((x) => x.dashboard)));
    waiting.forEach(wait);
    const isOwn = ({ config }) => hasVar(ownTemplates(config), from) && (movedAway.get(config) || []).indexOf(from) === -1;
    const others = keptVersions().filter(isOwn).map(dashboardPath);
    followOther({ path: entry.path, scope: SCOPE_SHARED, from: from, to: to, nested: true, others: others.concat(waiting) });
  }

  // Versions de dashboards que cette page garde, { config, urlPath } : celle qu'elle montre, celles de ses boîtes d'édition
  function keptVersions() {
    const page = findLovelace(null);
    const versions = Array.from(keptSessions()).flatMap(function (session) {
      const opened = openedOn(session.opening);
      return opened ? [opened, { config: session.opened, urlPath: opened.urlPath }] : [];
    });
    return (page ? [page] : []).concat(versions).filter((x) => isObject(x.config));
  }

  // N'attend plus un dashboard dont cette page n'a aucune version d'avant : tout ce qu'elle en garde a déjà les nouveaux
  // noms, et l'ancien peut être celui d'un nouveau template
  function forgetOwn() {
    const versions = keptVersions();
    const isOld = (x) => x.isOwn && versions.some((page) => isDashboard(x.dashboard, dashboardPath(page)) && hasVar(ownTemplates(page.config), x.from));
    const old = othersOwn.filter(isOld).map((x) => x.dashboard);
    othersOwn = othersOwn.filter((x) => old.indexOf(x.dashboard) !== -1);
  }

  // Même chose pour ceux qui attendent ce dashboard (lovelace, tel que le serveur l'a), jusqu'au premier qui n'y est
  // pas encore fait : le template y est toujours, ou une carte sous l'ancien nom, si aucun autre ne l'a pris depuis.
  // Renvoie ceux qui n'attendent plus.
  function followOwn(lovelace) {
    const { config } = lovelace;
    forgetOwn();
    const due = othersOwn.filter((x) => isDashboard(x.dashboard, dashboardPath(lovelace)));
    const isLeft = function (x, i) {
      const isTaken = due.slice(i).some((y) => y.to === x.from);
      return x.isOwn && (hasVar(ownTemplates(config), x.from) || (!isTaken && renamedCopy(config, x) !== config));
    };
    const left = due.findIndex(isLeft);
    const done = left === -1 ? due : due.slice(0, left);
    othersOwn = othersOwn.filter((x) => done.indexOf(x) === -1);
    done.forEach(function (x) {
      if (x.isOwn) {
        followMove(x.dashboard, [x.from], x.path);
        const versions = keptVersions().filter((page) => isDashboard(x.dashboard, dashboardPath(page)));
        versions.forEach((page) => movedAway.set(page.config, (movedAway.get(page.config) || []).concat(x.from)));
      }
      if (x.from !== x.to) followOther(x);
    });
    return done;
  }

  // Nom qu'a maintenant, dans la bibliothèque path, un template 1.x de ce dashboard qu'une autre page vient d'y
  // mettre ; null : ce n'est pas le cas. followed : ceux qui n'attendent plus (voir followOwn)
  function movedName(dashboard, path, name, followed) {
    const due = (followed || []).concat(othersOwn).filter((x) => x.path === path && isDashboard(x.dashboard, dashboard));
    return due.reduce((now, x) => ((x.isOwn ? !now && x.from === name : x.from === now) ? x.to : now), null);
  }

  function followOther(rename) {
    addMove(renameMove(rename));
    renameSteps(rename);
    followRename(rename);
    previewBus.editors.forEach((editor) => editor._seeRename(rename));
  }

  // Nouveau nom, dans templates (relus à l'instant), du template d'un brouillon qui n'y est plus : une autre page l'a
  // renommé. null : il a été supprimé, ou on ne sait pas.
  function newNameOf(ed, templates, dashboard) {
    const id = templateId(ed.path, ed.originalName);
    const card = { type: "custom:" + CARD_TAG, library: ed.path, template: ed.originalName };
    const { template } = applyMoves(card, dashboard, (_card, i) => i >= (movesSeen[id] || 0));
    return hasVar(templates, template) ? template : null;
  }

  // Ajoute (name) ou retire (null) un template en cours de création, et redessine les cartes de
  // l'aperçu qui l'utilisent.
  function setCreation(creation, name) {
    const names = [creation.known, name].filter(Boolean);
    if (creation.known) delete creation.session.creations[templateId(creation.path, creation.known)];
    creation.known = name;
    if (name) creation.session.creations[templateId(creation.path, name)] = creation;
    liveCards.forEach(function (card) {
      if (!card._config || names.indexOf(card._config.template) === -1 || !card._editable()) return;
      card._signature = null;
      card._build();
    });
  }

  // ---------------------------------------------------------------------------
  // Canal aperçu -> éditeur

  const previewBus = { editors: [], headless: null };

  // Éditeur de la carte de l'aperçu qui a cette config. Dans une pile, seul l'onglet ouvert a
  // le sien : null pour les cartes des autres onglets.
  function editorFor(config) {
    const editors = previewBus.editors;
    const last = editors[editors.length - 1] || null;
    const root = last && dialogConfig();
    const at = root && findConfigPath(root, config);
    if (!at || !at.length) return last;
    return (
      editors.find(function (editor) {
        const own = findCardPath(root, editor._source);
        return !!own && samePath(own, at);
      }) || null
    );
  }

  function previewAction(action, payload) {
    const hass = payload && payload.hass;
    const config = payload && payload.config;
    if (savingSessions.has(dialogSession())) return; // Enregistrer cliqué : la boîte va se fermer
    const editor = editorFor(config);
    if (editor) {
      editor._previewAction(action, payload);
      return;
    }
    // Mode YAML, ou autre onglet d'une pile : HA n'affiche pas l'éditeur de cette carte. Un
    // éditeur détaché reprend les actions de l'aperçu, et répond par des toasts.
    if (!hass || !isObject(config)) {
      showToast(tSub(resolveLang(hass || null), "dialogUnavailable", { reason: "no Declutter Plus editor" }));
      return;
    }
    let headless = previewBus.headless;
    if (!headless) {
      headless = document.createElement(EDITOR_TAG);
      headless._headless = true; // ni interface ni vérifications de fond
      previewBus.headless = headless;
    }
    if (headless._busy) return; // écriture en cours, peut-être pour une autre carte
    headless.setConfig(config);
    headless.hass = hass;
    headless._previewAction(action, payload);
  }

  // ---------------------------------------------------------------------------
  // Carte / élément / ligne

  // Template absent, ou templates illisibles pour l'instant (connexion coupée…)
  // found : le template, s'il existe mais ne contient aucune carte
  function missingText(lang, entry, name, found) {
    if (entry.error) return tSub(lang, "templatesUnavailable", { message: errorMessage(entry.error) });
    return tSub(lang, found ? "templateUnreadable" : "templateNotFound", { name: name });
  }

  const BASE_STYLE =
    ":host{display:block}" +
    ".dp-add{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;box-sizing:border-box;margin-top:8px;" +
    "min-height:56px;padding:12px;border:2px dashed var(--divider-color,#8886);border-radius:var(--ha-card-border-radius,12px);" +
    "background:transparent;color:var(--primary-text-color);font:inherit;font-size:14px;cursor:pointer;opacity:.8}" +
    ".dp-add:hover{opacity:1;border-color:var(--primary-color);color:var(--primary-color)}" +
    ".dp-add.dp-import{min-height:40px;margin-top:6px;font-size:13px;border-width:1px}" +
    ".dp-add ha-svg-icon{--mdc-icon-size:20px}" +
    ".dp-tools{position:absolute;top:6px;right:6px;display:flex;gap:4px;z-index:2}" +
    ".dp-tools button{border:none;border-radius:50%;width:32px;height:32px;cursor:pointer;" +
    "background:var(--primary-color);color:var(--text-primary-color,#fff);font-size:15px}" +
    ".dp-frame{position:relative;display:block}" +
    ".dp-hidden{font-size:12px;color:var(--secondary-text-color);text-align:center;padding:4px 8px;" +
    "border:1px dashed var(--divider-color);border-radius:var(--ha-card-border-radius,12px)}" +
    ".dp-one>.dp-cell,.dp-stack>.dp-cell{position:relative;display:block}" +
    ".dp-stack{display:flex;flex-direction:column;gap:var(--vertical-stack-card-gap,var(--stack-card-gap,8px))}" +
    GRID_STYLE +
    ".dp-error{padding:12px 16px;color:var(--error-color,#db4437);" +
    "background:var(--ha-card-background,var(--card-background-color,#fff));border-radius:var(--ha-card-border-radius,12px);" +
    "border:1px solid var(--error-color,#db4437);font-size:14px}";

  // Hauteur réglée (section, pile horizontale…) : transmise à la carte, comme pour une carte
  // native. Pas dans une image (.element) : l'élément prendrait la hauteur de l'image.
  const CARD_STYLE = ":host(:not(.element)),.dp-noted,hui-card{height:100%}hui-card{display:block}";

  const MDI_PLUS = "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z";

  class DeclutterPlusBase extends HTMLElement {
    constructor() {
      super();
      this._config = null;
      this._hass = null;
      this._child = null;
      this._children = [];
      this._listed = false; // _children : cartes d'un template affichées une à une (éditeur)
      this._frame = null;
      this._frames = [];
      this._rendered = null;
      this._signature = null;
      this._addMode = null; // bouton sous l'aperçu : « add », « paste » ou aucun
      this._editMode = false;
      this._preview = false;
      this._layout = undefined;
      this._inEditor = false;
      this._deferred = false;
      this._onLibrary = this._build.bind(this);
      this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = BASE_STYLE + (this.constructor.kind === "card" ? CARD_STYLE : "");
      this.shadowRoot.appendChild(style);
    }

    static get kind() {
      return "card";
    }

    setConfig(config) {
      validateConfig(config);
      const before = this._entry();
      this._config = config;
      const entry = this._entry();
      // `library` changée : suivre désormais les modifications de la nouvelle
      if (entry !== before && before.listeners.delete(this._onLibrary)) entry.listeners.add(this._onLibrary);
      this._signature = null;
      this._build();
    }

    set hass(hass) {
      const first = !this._hass;
      this._hass = hass;
      if (first) installGuard(hass);
      this._children.forEach(function (child) {
        child.hass = hass;
      });
      this._frames.forEach(function (frame) {
        if (frame.localName === "hui-card-edit-mode") frame.hass = hass;
      });
      if (first) this._build();
    }

    get hass() {
      return this._hass;
    }

    set editMode(v) {
      this._editMode = v;
      this._children.forEach(function (child) {
        child.editMode = v;
      });
    }

    get editMode() {
      return this._editMode;
    }

    set preview(v) {
      if (this._preview === !!v) return;
      this._preview = !!v;
      this._signature = null;
      this._build();
    }

    get preview() {
      return this._preview;
    }

    // « grid » dans une section, où HA fixe la hauteur, « panel » en pleine page, sinon rien
    set layout(v) {
      this._layout = v;
      if (this._child && this._child.localName === "hui-card" && followsLayout(this._rendered.config)) this._child.layout = v;
    }

    get layout() {
      return this._layout;
    }

    connectedCallback() {
      this._entry().listeners.add(this._onLibrary);
      liveCards.add(this);
      // cartes déjà créées : laisser la page finir de les raccorder. Remplacées ici
      // (ouverture de l'éditeur), elles seraient dessinées hors de la page.
      if (this._child) Promise.resolve().then(this._onLibrary);
      else this._build();
    }

    disconnectedCallback() {
      this._entry().listeners.delete(this._onLibrary);
      liveCards.delete(this);
    }

    _entry() {
      return libraryEntry((this._config && this._config.library) || SHARED_DASHBOARD);
    }

    _editable() {
      return this._preview && this.constructor.kind === "card" && this._inEditor;
    }

    _detectEditor() {
      let el = this.parentNode || null;
      let guard = 0;
      while (el && guard < 200) {
        guard++;
        const tag = el.localName;
        // l'aperçu de la popup peut être dans une hui-section : remonter jusqu'au bout
        if (tag === "hui-dialog-edit-card" || tag === "hui-card-preview" || tag === "hui-card-element-editor") return true;
        // carte du template d'une autre carte Declutter Plus : elle se modifie dans son éditeur
        if (tag === "hui-root" || tag === CARD_TAG) return false;
        el = el.parentNode || el.host;
      }
      return false;
    }

    _build() {
      if (!this._config) return;
      if (this.isConnected) {
        const inEditor = this._detectEditor();
        if (inEditor !== this._inEditor) {
          this._inEditor = inEditor;
          this._signature = null;
        }
      }
      const lovelace = findLovelace(this);
      // version d'avant un renommage : page pas encore actualisée, ou boîte d'édition d'une autre extension
      const own = followMoves(this._config, lovelace, this._inEditor ? dialogSession() : null);
      const entry = libraryEntry(own.library || SHARED_DASHBOARD);
      if (!helpers || !entry.loaded) {
        // Création asynchrone : on redemandera une reconstruction au parent pour
        // qu'il relise getGridOptions (vue sections).
        this._deferred = true;
        if (this._hass) {
          Promise.all([loadHelpers(), loadLibrary(this._hass, entry.path)])
            .then(this._build.bind(this))
            .catch(function (e) {
              console.error("[declutter-plus] init failed", e);
            });
        }
        return;
      }
      const lang = resolveLang(this._hass);
      const name = own.template;

      if (!name && this._config.paste && this.constructor.kind === "card") {
        this._show({ config: this._config.paste, grid_options: null }, lang, "paste");
        return;
      }
      if (!name) {
        // pas encore de template (écran d'accueil) : rien à ajouter dans l'aperçu
        this._clear();
        this._syncAddButton(lang, null);
        return;
      }
      const session = this._editable() ? dialogSession() : null;
      if (session && session.creations[templateId(entry.path, name)]) {
        // template en cours de création : carte collée, et de quoi le remplir
        if (isObject(this._config.paste)) this._show({ config: this._config.paste, grid_options: null }, lang, "add");
        else {
          this._clear();
          this._syncAddButton(lang, "add");
        }
        return;
      }
      const found = allTemplates(entry, lovelace)[name];
      const tpl = found && normalizeTemplate(found.raw);
      if (!tpl) {
        this._showError(missingText(lang, entry, name, found));
        this._syncAddButton(lang, null);
        return;
      }
      const id = templateId(entry.path, name);
      const chain = this._config[CHAIN_KEY] || [];
      if (chain.indexOf(id) !== -1) {
        this._showError(tSub(lang, "templateLoop", { name: name }));
        return;
      }
      if (tpl.kind !== this.constructor.kind) {
        this._showError(tSub(lang, "kindMismatch", { name: name, kind: tpl.kind }));
        return;
      }
      let rendered;
      try {
        rendered = renderTemplate(tpl, listToObject(this._config.variables));
      } catch (e) {
        this._showError(tSub(lang, "tooLarge", { name: name }));
        return;
      }
      if (tpl.kind === "card") rendered.config = asGrid(rendered.config);
      if (isStack(rendered.config) && !this._editable()) rendered.config.cards = rendered.config.cards.filter(isGivenCard);
      // cartes Declutter Plus imbriquées : elles reçoivent les templates qui les
      // contiennent, pour s'arrêter si l'un d'eux se contient lui-même (boucle sans fin)
      walkConfig(rendered.config, function (node) {
        if (isTemplateCard(node)) node[CHAIN_KEY] = chain.concat(id);
      });
      this._show(rendered, lang, tpl.kind === "card" ? "add" : null);
      if (this._deferred && this.isConnected && tpl.kind === "card" && !this._inEditor) fireEvent(this, "ll-rebuild", {});
      this._deferred = false;
    }

    _createChild(kind, config) {
      // une pile n'a besoin de son propre conteneur que pour ses conditions d'affichage
      const plain = isStack(config) || config.type === GRID_TYPE;
      if (kind === "card" && !this._editable() && (!plain || isHiddenOutsideEdit(config))) {
        if (this._preview && isBubblePopup(config)) return createHiddenNote(this._hass, [], 1);
        const card = createHuiCard(config, this._hass, this._preview && !isHiddenOutsideEdit(config));
        if (followsLayout(config)) card.layout = this._layout;
        return card;
      }
      return createChild(kind, config);
    }

    _show(rendered, lang, button) {
      const signature = JSON.stringify([rendered, this._editable()]);
      if (signature !== this._signature || !this._child) {
        this._signature = signature;
        this._rendered = rendered;
        try {
          // aperçu : chaque carte d'un template multi-cartes a sa propre barre d'édition
          const list = this._editable() && isStack(rendered.config);
          const cards = list ? rendered.config.cards : [rendered.config];
          this._mount(
            cards.map((config) => {
              if (!isGivenCard(config)) return createEmptyCard();
              return this._editable() && isBubblePopup(config) ? createPopupPlaceholder(config, lang) : this._createChild(this.constructor.kind, config);
            }),
            list ? rendered.config.type : null,
            cards,
            list ? rendered.config.title : null
          );
          if (this.constructor.kind === "card") this._announceSize();
        } catch (e) {
          this._showError(tSub(lang, "error", { message: e.message }));
        }
      }
      this._syncAddButton(lang, button);
    }

    // Boutons de l'aperçu, après un changement d'écran à gauche
    _syncTools() {
      const picking = this._isPicking();
      this._frames.forEach(function (frame) {
        if (frame.localName === "hui-card-edit-mode") frame.hiddenOverlay = picking;
        else if (frame.className === "dp-frame") frame.firstChild.hidden = picking;
      });
      const sortable = this.shadowRoot.querySelector("ha-sortable");
      if (sortable) sortable.disabled = picking;
      this._syncAddButton(resolveLang(this._hass), this._addMode);
    }

    // « Choisir un template » affiché à gauche : rien à modifier dans l'aperçu
    _isPicking() {
      const editor = this._editable() ? editorFor(this._config) : null;
      return !!editor && editor._currentView() === VIEW_PICK;
    }

    // Bouton pointillé sous l'aperçu (éditeur uniquement), comme Bubble Card
    _syncAddButton(lang, mode) {
      let btn = this.shadowRoot.querySelector(".dp-add:not(.dp-import)");
      let importBtn = this.shadowRoot.querySelector(".dp-import");
      this._addMode = mode;
      if (!this._editable() || !mode || this._isPicking()) {
        if (btn) btn.remove();
        if (importBtn) importBtn.remove();
        return;
      }
      if (mode === "add") {
        if (!importBtn) {
          importBtn = document.createElement("button");
          importBtn.type = "button";
          importBtn.className = "dp-add dp-import";
          importBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            previewAction("importSection", { config: this._config, hass: this._hass });
          });
          this.shadowRoot.appendChild(importBtn);
        }
        importBtn.textContent = t(lang, "importSection");
      } else if (importBtn) {
        importBtn.remove();
      }
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dp-add";
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          previewAction(btn.dataset.mode, { config: this._config, hass: this._hass });
        });
        this.shadowRoot.insertBefore(btn, importBtn || null);
      }
      btn.dataset.mode = mode;
      btn.innerHTML = "";
      if (mode === "add" && customElements.get("ha-svg-icon")) {
        const icon = document.createElement("ha-svg-icon");
        icon.path = MDI_PLUS;
        btn.appendChild(icon);
      }
      const text = document.createElement("span");
      text.textContent =
        mode === "add" ? haLabel(this._hass, "ui.panel.lovelace.editor.section.add_card", lang, "addCard") : t(lang, "saveAsTemplate");
      btn.appendChild(text);
    }

    // Dans l'aperçu, la carte est entourée de la barre d'édition native de HA.
    _wrap(child, index) {
      if (!this._editable()) return child;
      const self = this;
      let frame;
      if (customElements.get("hui-card-edit-mode")) {
        frame = document.createElement("hui-card-edit-mode");
        frame.hass = this._hass;
        frame.lovelace = {
          editMode: true,
          saveConfig: function () {
            return Promise.resolve();
          }
        };
        frame.path = [0, 0, index];
        frame.hiddenOverlay = false;
      } else {
        frame = document.createElement("div");
        frame.className = "dp-frame";
        const tools = document.createElement("div");
        tools.className = "dp-tools";
        [
          ["edit", "✎"],
          ["delete", "✕"]
        ].forEach(function (item) {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = item[1];
          b.addEventListener("click", function (ev) {
            ev.stopPropagation();
            previewAction(item[0], { config: self._config, index: index, hass: self._hass });
          });
          tools.appendChild(b);
        });
        frame.appendChild(tools);
      }
      const map = {
        "ll-edit-card": "edit",
        "ll-delete-card": "delete",
        "ll-duplicate-card": "duplicate",
        "ll-copy-card": "copy",
        "ll-cut-card": "cut", // HA 2026.11 et plus ; avant : « ll-copy-card » + « ll-delete-card »
        "ll-paste-card": "pasteAfter"
      };
      Object.keys(map).forEach(function (type) {
        frame.addEventListener(type, function (ev) {
          ev.stopPropagation();
          previewAction(map[type], { config: self._config, index: index, hass: self._hass });
        });
      });
      frame.appendChild(child);
      return frame;
    }

    _mount(children, listType, configs, title) {
      const self = this;
      const signature = this._signature;
      this._clear();
      this._signature = signature;
      this._children = children;
      this._child = children[0] || null;
      this._listed = !!listType;
      this._frames = [];
      children.forEach(function (child, index) {
        child.addEventListener("ll-rebuild", function (ev) {
          ev.stopPropagation();
          if (self._children.indexOf(child) === -1) return;
          self._signature = null;
          self._build();
        });
        if (self._hass) child.hass = self._hass;
        child.editMode = self._editMode;
        // hui-card : déjà réglé à sa création, selon ce que la carte montre en mode édition
        if (child.localName !== "hui-card") child.preview = self._preview;
        self._frames.push(self._wrap(child, index));
      });
      let frame = this._frames[0];
      if (this._editable()) {
        // une cellule positionnée par carte (le calque d'édition de HA s'y cale)
        frame = document.createElement("div");
        frame.className = listType === "vertical-stack" ? "dp-stack" : listType ? "dp-grid" : "dp-one";
        const cells = this._frames.map(function (f, i) {
          const cell = document.createElement("div");
          cell.className = "dp-cell";
          if (listType && listType !== "vertical-stack" && followsLayout(configs[i])) children[i].layout = "grid";
          cell.appendChild(f);
          frame.appendChild(cell);
          return { el: cell, config: configs[i], card: children[i] };
        });
        if (listType && listType !== "vertical-stack") layoutGrid(cells);
        if (listType && cells.length > 1) frame = this._sortable(frame, cells);
        if (title) {
          // hors de la grille : le glisser-déposer compte les éléments de son conteneur
          const box = document.createElement("div");
          box.appendChild(createTitle(title));
          box.appendChild(frame);
          frame = box;
        }
      } else if (this._preview && children[0].localName === "hui-card" && isHiddenOutsideEdit(configs[0])) {
        // carte masquée par ses conditions : dite en mode édition, comme dans une grille
        const box = document.createElement("div");
        box.className = "dp-noted";
        box.appendChild(frame);
        box.appendChild(createHiddenNote(this._hass, children, 0));
        frame = box;
      }
      this._frame = frame;
      this.shadowRoot.insertBefore(frame, this.shadowRoot.querySelector(".dp-add"));
      if (this._isPicking()) this._syncTools();
    }

    // Réorganisation par glisser-déposer : ha-sortable de HA (souris et tactile),
    // sinon glisser-déposer du navigateur. Les données sont réécrites puis l'aperçu
    // redessiné (le DOM n'est pas gardé tel quel).
    _sortable(frame, cells) {
      const move = (from, to) => {
        if (from === to) return;
        previewAction("move", { config: this._config, index: from, to: to, hass: this._hass });
      };
      if (customElements.get("ha-sortable")) {
        const sortable = document.createElement("ha-sortable");
        sortable.style.display = "block";
        sortable.draggableSelector = ".dp-cell";
        sortable.options = { delay: 100, delayOnTouchOnly: true, invertedSwapThreshold: 0.7 };
        sortable.addEventListener("item-moved", (ev) => {
          ev.stopPropagation();
          const detail = ev.detail || {};
          move(detail.oldIndex, detail.newIndex);
        });
        sortable.appendChild(frame);
        return sortable;
      }
      let dragged = -1;
      cells.forEach(function (cell, i) {
        cell.el.draggable = true;
        cell.el.addEventListener("dragstart", function (ev) {
          dragged = i;
          if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
        });
        cell.el.addEventListener("dragover", function (ev) {
          if (dragged !== -1) ev.preventDefault();
        });
        cell.el.addEventListener("drop", function (ev) {
          ev.preventDefault();
          const from = dragged;
          dragged = -1;
          if (from !== -1) move(from, i);
        });
        cell.el.addEventListener("dragend", function () {
          dragged = -1;
        });
      });
      return frame;
    }

    _clear() {
      if (this._frame && this._frame.parentNode) this._frame.parentNode.removeChild(this._frame);
      const err = this.shadowRoot.querySelector(".dp-error");
      if (err) err.remove();
      this._frame = null;
      this._frames = [];
      this._child = null;
      this._children = [];
      this._signature = null;
    }

    _showError(message) {
      this._clear();
      const err = document.createElement("div");
      err.className = "dp-error";
      err.textContent = message;
      this.shadowRoot.insertBefore(err, this.shadowRoot.querySelector(".dp-add"));
    }

    getCardSize() {
      if (this._child && typeof this._child.getCardSize === "function") return this._child.getCardSize();
      return 1;
    }

    getGridOptions() {
      const own = this._rendered && this._rendered.grid_options;
      let inner;
      try {
        // aperçu d'un template à plusieurs cartes : _child n'est que la première
        if (this._child && !this._listed && typeof this._child.getGridOptions === "function") inner = this._child.getGridOptions();
      } catch (e) {}
      if (!own && !inner) return undefined;
      return Object.assign({}, inner || {}, numericSize(own || {}));
    }

    // Taille changée (template modifié) : la section de HA la relit à cet événement
    _announceSize() {
      const size = JSON.stringify(this.getGridOptions() || null);
      const changed = this._size !== undefined && size !== this._size;
      this._size = size;
      if (changed && this.isConnected && !this._inEditor) fireEvent(this, "card-updated", {});
    }

    getLayoutOptions() {
      try {
        if (this._child && typeof this._child.getLayoutOptions === "function") return this._child.getLayoutOptions();
      } catch (e) {}
      return undefined;
    }
  }

  class DeclutterPlusCard extends DeclutterPlusBase {
    static get kind() {
      return "card";
    }

    static getConfigElement() {
      return document.createElement(EDITOR_TAG);
    }

    static getStubConfig() {
      return { template: "" };
    }
  }

  // Entrée « coller la carte copiée » du sélecteur : produit une declutter-plus-card.
  class DeclutterPlusPasteCard extends DeclutterPlusCard {
    static getStubConfig() {
      const stub = { type: "custom:" + CARD_TAG };
      const copied = readHaClipboard();
      if (copied) stub.paste = copied;
      else stub.template = "";
      return stub;
    }
  }

  class DeclutterPlusElement extends DeclutterPlusBase {
    static get kind() {
      return "element";
    }

    _createChild(kind, config) {
      // picture-elements positionne l'hôte : on lui transfère le style du template, sauf ce que
      // cette carte règle elle-même
      const inner = Object.assign({}, config);
      const host = this;
      const own = isObject(this._config.style) ? this._config.style : {};
      // retire les propriétés posées par le template précédent
      (this._appliedStyle || []).forEach(function (prop) {
        host.style.removeProperty(prop);
      });
      this._appliedStyle = [];
      if (isObject(inner.style)) {
        Object.keys(inner.style).forEach(function (prop) {
          if (hasVar(own, prop)) return;
          host.style.setProperty(prop, inner.style[prop]);
          host._appliedStyle.push(prop);
        });
        delete inner.style;
      }
      return createChild(kind, inner);
    }
  }

  class DeclutterPlusRow extends DeclutterPlusBase {
    static get kind() {
      return "row";
    }
  }

  // ---------------------------------------------------------------------------
  // Éditeur (panneau de gauche : réglages de la carte uniquement)

  const EDITOR_STYLE = `
    :host { display:block; }
    .notice { padding:10px 12px; border-radius:8px; background:var(--secondary-background-color); font-size:13px; margin-bottom:12px; }
    .notice.err { color:var(--error-color); }
    .notice.ok { color:var(--success-color, #43a047); }
    .help { font-size:13px; color:var(--secondary-text-color); margin:4px 0 8px; line-height:1.45; }
    .help.err { color:var(--error-color); }
    input.text, select.text { box-sizing:border-box; width:100%; font:inherit; padding:9px 10px; border-radius:8px;
      border:1px solid var(--divider-color); background:var(--card-background-color); color:var(--primary-text-color); }
    label.lbl { display:block; font-size:12px; color:var(--secondary-text-color); margin:12px 0 4px; }
    .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:0 12px; }
    @media (max-width:600px) { .grid2 { grid-template-columns:1fr; } }
    .link { border:none; background:none; color:var(--primary-color); font:inherit; font-size:13px; cursor:pointer; padding:4px 0; }
    .links { display:flex; flex-wrap:wrap; gap:4px 18px; margin-top:12px; }
    .back { margin-bottom:8px; }
    h2 { font-size:20px; font-weight:500; margin:4px 0 8px; }
    h3 { font-size:16px; font-weight:500; margin:4px 0 8px; }
    h4 { font-size:14px; font-weight:500; margin:18px 0 4px; }
    ul.points { margin:8px 0 14px; padding-left:20px; font-size:13px; line-height:1.5; color:var(--primary-text-color); }
    .choices { display:grid; gap:10px; margin:14px 0 6px; }
    button.choice { display:block; width:100%; text-align:left; font:inherit; padding:14px 16px; border-radius:12px; cursor:pointer;
      border:1px solid var(--divider-color); background:var(--card-background-color); color:var(--primary-text-color); }
    button.choice strong { display:block; font-size:15px; font-weight:500; }
    button.choice span { display:block; font-size:12px; color:var(--secondary-text-color); margin-top:2px; }
    button.choice.primary { border-color:var(--primary-color); box-shadow:inset 0 0 0 1px var(--primary-color); }
    button.choice:disabled { opacity:.5; cursor:default; }
    button.action { font:inherit; font-size:14px; padding:9px 18px; border-radius:20px; cursor:pointer; border:1px solid var(--divider-color);
      background:transparent; color:var(--primary-text-color); }
    button.action.primary { background:var(--primary-color); border-color:var(--primary-color); color:var(--text-primary-color,#fff); }
    .actions { display:flex; gap:10px; justify-content:flex-end; margin-top:16px; }
    .actions[hidden] { display:none; }
    .box { border:1px solid var(--divider-color); border-radius:12px; padding:10px 14px; margin-top:14px; }
    .box .help { margin:0; }
    .gallery { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:10px; margin-top:8px;
      max-height:420px; overflow:auto; padding:2px; }
    .tile { border:2px solid var(--divider-color); border-radius:12px; overflow:hidden; cursor:pointer;
      background:var(--primary-background-color); display:flex; flex-direction:column; }
    .tile.sel { border-color:var(--primary-color); box-shadow:0 0 0 2px var(--primary-color); }
    .thumb { height:120px; overflow:hidden; pointer-events:none; }
    .thumb .scale { zoom:.55; width:182%; padding:6px; box-sizing:border-box; }
    .thumb .none { display:flex; align-items:center; justify-content:center; height:100%; font-size:12px;
      color:var(--secondary-text-color); padding:8px; text-align:center; }
    .meta { padding:6px 8px; border-top:1px solid var(--divider-color); background:var(--card-background-color); }
    .name { font-weight:500; font-size:13px; word-break:break-all; }
    .badge { display:inline-block; font-size:10px; padding:1px 6px; border-radius:8px; margin-left:6px; vertical-align:middle;
      background:var(--secondary-background-color); color:var(--secondary-text-color); }
    .badge.shared { background:var(--primary-color); color:var(--text-primary-color,#fff); }
    .current { display:flex; align-items:center; flex-wrap:wrap; gap:4px; font-size:15px; font-weight:500; }
    .tpl-row { border:1px solid var(--divider-color); border-radius:12px; padding:10px 14px; margin-top:8px; }
    .tpl-row.open { border-color:var(--primary-color); }
    .tpl-head { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
    .tpl-head .grow { flex:1; min-width:140px; }
    .tpl-sub { font-size:12px; color:var(--secondary-text-color); }
    .tpl-actions { display:flex; flex-wrap:wrap; gap:4px 14px; }
    .toolbar { display:flex; flex-wrap:wrap; gap:4px 18px; margin:6px 0 4px; }
    ul.places { margin:4px 0 0; padding-left:20px; font-size:13px; line-height:1.6; }
    ul.places a { color:var(--primary-color); text-decoration:none; }
    .trash-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; padding:6px 0; border-top:1px solid var(--divider-color); }
    .trash-row .grow { flex:1; min-width:160px; }
    .link.danger { color:var(--error-color); }
    details.fold { border:1px solid var(--divider-color); border-radius:12px; padding:0 14px; margin-top:14px; }
    details.fold summary { cursor:pointer; padding:11px 0; font-size:14px; font-weight:500; }
    details.fold summary .opt { font-weight:400; color:var(--secondary-text-color); font-size:12px; }
    details.fold .fold-body { padding-bottom:12px; }
    .head-row { display:flex; align-items:flex-end; justify-content:space-between; gap:8px; }
    .head-row .lbl { margin-bottom:4px; }
    button.small { font:inherit; font-size:12px; padding:3px 10px; border-radius:14px; cursor:pointer; margin-bottom:2px;
      border:1px solid var(--divider-color); background:transparent; color:var(--primary-color); }
    .offer { margin:0 0 14px; border-color:var(--primary-color); }
    .offer-title { font-weight:500; margin-bottom:4px; }
    .offer .actions { margin-top:10px; }
    label.check { display:flex; align-items:center; gap:6px; font-size:13px; margin-top:8px; cursor:pointer; }
    .version { font-size:11px; color:var(--secondary-text-color); text-align:right; opacity:.7; margin-top:10px; }
    .chips { display:flex; flex-wrap:wrap; gap:6px; margin:8px 0; }
    .chip { display:inline-flex; align-items:center; gap:4px; font-size:12px; padding:3px 4px 3px 10px; border-radius:14px;
      background:var(--secondary-background-color); }
    .chip code { font-size:11px; color:var(--secondary-text-color); }
    .chip button { border:none; background:none; color:var(--secondary-text-color); cursor:pointer; font-size:14px; padding:0 4px; }
  `;

  const MANAGE_POPUP_STYLE = `
    .popup-head { display:flex; align-items:center; gap:12px; padding:18px 22px 8px; position:sticky; top:0; z-index:2;
      background:var(--card-background-color,#fff); }
    .popup-head h2 { flex:1; margin:0; }
    .popup-close { border:none; background:none; color:inherit; font-size:20px; cursor:pointer; padding:4px 8px; border-radius:50%; }
    .popup-body { padding:0 22px 22px; }
    .row-thumb { width:170px; height:96px; flex:none; overflow:hidden; border-radius:10px; pointer-events:none;
      background:var(--primary-background-color); }
    .row-thumb .scale { zoom:.42; width:238%; padding:6px; box-sizing:border-box; }
    .row-thumb .none { display:flex; align-items:center; justify-content:center; height:100%; font-size:11px;
      color:var(--secondary-text-color); text-align:center; padding:6px; }
    @media (max-width:600px) { .row-thumb { width:100%; height:110px; } }
  `;

  // Redessine un panneau sans couper une saisie : le focus et le curseur reviennent dans le même
  // champ (comptage des utilisations, corbeille ou autre onglet qui arrivent pendant la frappe).
  function keepFocus(root, draw) {
    const fields = function () {
      return Array.from(root.querySelectorAll("input.text, select.text"));
    };
    const active = root.activeElement;
    const rank = active ? fields().indexOf(active) : -1;
    const caret = rank !== -1 && active.localName === "input" ? [active.selectionStart, active.selectionEnd] : null;
    draw();
    const field = rank === -1 ? null : fields()[rank];
    if (!field || field.localName !== active.localName) return;
    field.focus({ preventScroll: true });
    if (caret) field.setSelectionRange(caret[0], caret[1]);
  }

  const VIEW_HOME = "home";
  const VIEW_CREATE = "create";
  const VIEW_PICK = "pick";
  const VIEW_MANAGE = "manage";
  const VIEW_CARD = "card";

  class DeclutterPlusCardEditor extends HTMLElement {
    constructor() {
      super();
      this._config = {};
      this._source = null; // la même, telle qu'elle est dans la boîte d'édition
      this._hass = null;
      this.lovelace = null; // LovelaceConfig transmise par HA
      this._search = "";
      this._message = null;
      this._previews = [];
      this._built = false;
      this._lastLang = null;
      this._thumbs = new Map();
      this._previewsAt = 0;
      this._librarySignature = null;
      this._backup = undefined;
      this._view = null; // écran choisi ; null = déduit de la config
      this._picking = false; // « Choisir un template » affiché
      this._busy = false; // écriture en cours
      this._draftCreate = null; // saisie de l'écran de création
      this._manageOpen = null; // template déplié dans l'écran de gestion
      this._usage = null; // utilisations par template (écran de gestion) ; undefined = comptage en cours
      this._counting = null; // le dernier comptage demandé
      this._update = null; // fichier plus récent sur le serveur
      this._folds = {}; // blocs déroulants ouverts
      this._trash = null; // éléments de la corbeille ; null = pas encore lue
      this._trashRead = false; // à jour, ou lecture en cours
      this._decl = null; // templates decluttering-card à proposer, pour cette ouverture
      this._shownSession = null; // session de la carte affichée (voir _session)
      this._attached = false; // déjà affiché une fois
      // ne redessiner que si les templates ont vraiment changé
      this._onLibrary = (entry) => {
        const signature = JSON.stringify([entry.error ? 1 : 0, entry.legacy, entry.templates]);
        if (signature === this._librarySignature) return;
        this._librarySignature = signature;
        this._checkCreated();
        this._render();
      };
      this.attachShadow({ mode: "open" });
    }

    setConfig(config) {
      const previous = this._config;
      const before = this._entry();
      const session = dialogSession() || this._session();
      const other = !!this._shownSession && this._shownSession !== session;
      this._shownSession = session;
      this._config = Object.assign({}, followMoves(config, this._dash(), session));
      this._source = config;
      this._hookSave();
      if (other) {
        // HA garde le même éditeur pour une carte Declutter Plus ouverte par-dessus celle-ci
        this._draftCreate = null;
        this._message = null;
        this._backup = undefined;
      }
      const entry = this._entry();
      if (entry !== before) {
        // `library` changée : lire la nouvelle et suivre désormais ses modifications
        if (before.listeners.delete(this._onLibrary)) entry.listeners.add(this._onLibrary);
        if (this._hass) loadLibrary(this._hass, entry.path).then(this._onLibrary);
      }
      // saisie du nom en cours : ne pas redessiner (perte du focus)
      const draft = this._draftCreate;
      const name = this._config.template;
      if (this._built && entry === before && draft && (name || "") === (draft.known || draft.before.template || "")) return;
      if (!this._built || other || entry !== before || previous.template !== name || !!previous.paste !== !!config.paste) {
        this._view = null;
        this._draftCreate = null;
        this._render();
      } else {
        this._updateVariablesForm();
      }
    }

    set hass(hass) {
      const first = !this._hass;
      this._hass = hass;
      if (this._headless) {
        loadHelpers().catch(function () {});
        loadLibrary(hass, this._path());
        return;
      }
      if (first) {
        installGuard(hass);
        this._checkDecluttering(hass);
        checkForUpdate(hass).then((update) => {
          if (!update) return;
          this._update = update;
          this._render();
        });
        loadHelpers().then(this._render.bind(this), function () {});
        loadLibrary(hass, this._path(), true).then(this._onLibrary);
      } else if (resolveLang(hass) !== this._lastLang) {
        this._render();
        return;
      }
      // miniatures : rafraîchies au plus une fois par minute (cartes lourdes)
      const now = Date.now();
      if (now - this._previewsAt > PREVIEW_REFRESH_MS) {
        this._previewsAt = now;
        this._previews.forEach(function (p) {
          p.hass = hass;
        });
      }
      const form = this.shadowRoot.querySelector("ha-form");
      if (form) form.hass = hass;
    }

    connectedCallback() {
      this._entry().listeners.add(this._onLibrary);
      previewBus.editors.push(this);
      if (this._attached) {
        // retour d'un autre onglet de la boîte : les templates ont pu changer entre-temps
        this._checkCreated();
        this._render();
      }
      this._attached = true;
      this._syncSaveButton();
    }

    disconnectedCallback() {
      this._entry().listeners.delete(this._onLibrary);
      this._syncSaveButton();
      this._closeManage();
      const i = previewBus.editors.indexOf(this);
      if (i !== -1) previewBus.editors.splice(i, 1);
    }

    _path() {
      return this._config.library || SHARED_DASHBOARD;
    }

    _entry() {
      return libraryEntry(this._path());
    }

    // Session de la carte donnée par setConfig : quand une écriture se termine, la boîte peut être
    // fermée, ou montrer une autre carte
    _session() {
      if (!this._shownSession) this._shownSession = dialogSession() || newSession(null);
      return this._shownSession;
    }

    // Template que cette carte va créer : nom déjà saisi, pas encore écrit
    _creation() {
      const name = this._config.template;
      return (name && this._session().creations[templateId(this._path(), name)]) || null;
    }

    // Dashboard où la boîte a été ouverte, même si la page en affiche un autre depuis
    _lovelaceObj() {
      return openedOn(this._session().opening);
    }

    // Son adresse ; null : inconnue
    _dashboard() {
      return dashboardPath(this._lovelaceObj());
    }

    // Le même, ou à défaut { config } : celle que HA donne à l'éditeur
    _dash() {
      const given = isObject(this.lovelace) && Array.isArray(this.lovelace.views) ? { config: this.lovelace } : null;
      return this._lovelaceObj() || given;
    }

    _lang() {
      return resolveLang(this._hass);
    }

    _templates() {
      return allTemplates(this._entry(), this._dash());
    }

    // path et given (valeurs de cette carte) sont relevés à la lecture : quand le template est
    // écrit, l'éditeur peut déjà afficher une autre carte (Declutter Plus imbriquée).
    _templateByName(name) {
      const found = name ? this._templates()[name] : null;
      if (!found || !normalizeTemplate(found.raw)) return null;
      const given = name === this._config.template ? listToObject(this._config.variables) : {};
      return { name: name, found: found, path: this._path(), given: given };
    }

    _current() {
      return this._creation() ? null : this._templateByName(this._config.template);
    }

    // Template que les boutons de l'aperçu modifient : celui de la carte ou, s'il n'existe pas
    // encore, celui qu'elle va créer (nom déjà saisi, ou carte collée). draft() en donne un
    // brouillon neuf. null s'il n'y en a aucun.
    _target() {
      const current = this._current();
      if (current) return { current: current, draft: () => this._draft(current) };
      const creation = this._creation();
      if (creation) return { creation: creation, draft: () => this._creationDraft(creation) };
      const paste = this._config.paste;
      if (this._config.template || !isObject(paste)) return null;
      const path = this._path();
      const description = this._draftCreate ? this._draftCreate.description : "";
      const session = this._session();
      if (!session.pasted || !sameConfig(session.pasted.card, paste)) session.pasted = { card: paste, tries: newTries() };
      const { tries } = session.pasted;
      return { draft: () => Object.assign(draftFromCard(paste, paste.type, path), { description: description, tries: tries }) };
    }

    _changed(config) {
      const previous = this._source;
      const before = this._config;
      const session = this._session();
      this._config = config;
      this._source = config;
      // carte en cours d'enregistrement : c'est la nouvelle config qui doit l'être
      const at = savingSessions.has(session) ? findCardPath(session.card, previous) : null;
      if (at) session.card = withPath(session.card, at, withChanges(getPath(session.card, at), before, config));
      const shown = dialogSession() === session;
      if (!this._headless) {
        // boîte ouverte depuis sur une autre carte : HA, qui écoute encore, la remplacerait par celle-ci
        if (shown || this.isConnected) fireEvent(this, "config-changed", { config: config });
        return;
      }
      // éditeur détaché : HA ne l'écoute pas, la boîte est mise à jour directement
      if (sameConfig(previous, config) || (shown && pushDialogConfig(previous, config)) || at) return;
      if (config.template) showToast(tSub(this._lang(), "notLinked", { name: config.template }));
    }

    _el(tag, attrs, children) {
      const el = document.createElement(tag);
      if (attrs) {
        Object.keys(attrs).forEach(function (k) {
          if (k === "text") el.textContent = attrs[k];
          else if (k === "class") el.className = attrs[k];
          else el.setAttribute(k, attrs[k]);
        });
      }
      (children || []).forEach(function (c) {
        if (c) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      });
      return el;
    }

    _link(text, onClick, cls) {
      const link = this._el("button", { class: "link" + (cls ? " " + cls : ""), type: "button", text: text });
      link.addEventListener("click", onClick);
      return link;
    }

    _scopeLabel(lang, scope) {
      return t(lang, scope === SCOPE_SHARED ? "scopeShared" : scope === SCOPE_LEGACY ? "scopeLegacy" : "scopeLocal");
    }

    _badge(lang, scope) {
      return this._el("span", { class: "badge" + (scope === SCOPE_SHARED ? " shared" : ""), text: this._scopeLabel(lang, scope) });
    }

    _notify(text, type) {
      this._message = text ? { text: text, type: type } : null;
      // pas de panneau, ou boîte fermée depuis : une erreur doit se voir quand même
      if (text && (this._headless || (type === "err" && !this.isConnected))) showToast(text);
      this._render();
    }

    _go(view) {
      this._message = null;
      if (view === VIEW_MANAGE) {
        // la gestion s'ouvre en popup, au-dessus de la fenêtre d'édition
        this._usage = null;
        this._trashRead = false;
        this._openManage();
        return;
      }
      this._view = view;
      this._render();
    }

    _openManage() {
      if (!this._manage) {
        // dans <home-assistant> : c'est là que les cartes natives des miniatures trouvent
        // leurs données (contexte), et non plus dans hass
        const app = haHost();
        this._manage = openPopup((app && app.shadowRoot) || document.body, "min(880px,96vw)", () => {
          this._manage = null;
          this._manageOpen = null;
          this._manageEdit = null;
          if (this.isConnected) this._render();
        });
      }
      this._renderManagePopup();
    }

    _closeManage() {
      if (this._manage) this._manage.close();
    }

    _renderManagePopup() {
      const manage = this._manage;
      if (!manage || !this._hass) return;
      const lang = this._lang();
      const root = manage.root;
      keepFocus(root, () => {
        root.innerHTML = "";
        root.appendChild(this._el("style", { text: EDITOR_STYLE + MANAGE_POPUP_STYLE }));
        const close = this._el("button", { class: "popup-close", type: "button", title: t(lang, "close"), text: "✕" });
        close.addEventListener("click", () => this._closeManage());
        root.appendChild(this._el("div", { class: "popup-head" }, [this._el("h2", { text: t(lang, "manageTitle") }), close]));
        const body = this._el("div", { class: "popup-body" });
        if (this._message) body.appendChild(this._el("div", { class: "notice " + (this._message.type || ""), text: this._message.text }));
        body.appendChild(this._renderManage(lang));
        root.appendChild(body);
      });
      this._trimThumbs();
    }

    _currentView() {
      if (this._view) return this._view;
      if (this._draftCreate || this._creation()) return VIEW_CREATE;
      if (this._config.template) return VIEW_CARD;
      if (this._config.paste) return VIEW_CREATE;
      return VIEW_HOME;
    }

    _render() {
      if (!this._hass || this._headless) return;
      this._lastLang = this._lang();
      this._built = true;
      keepFocus(this.shadowRoot, () => this._draw(this.shadowRoot, this._lastLang));
      if (this._manage) this._renderManagePopup();
      this._trimThumbs();
    }

    _draw(root, lang) {
      root.innerHTML = "";
      this._previews = [];
      root.appendChild(this._el("style", { text: EDITOR_STYLE }));
      if (this._message) {
        root.appendChild(this._el("div", { class: "notice " + (this._message.type || ""), text: this._message.text }));
      }
      if (this._update) {
        const reload = this._el("button", { class: "action primary", type: "button", text: t(lang, "reloadNow") });
        reload.addEventListener("click", function () {
          location.reload();
        });
        root.appendChild(
          this._el("div", { class: "box offer" }, [
            this._el("div", { class: "help", text: tSub(lang, "updateAvailable", this._update) }),
            this._el("div", { class: "actions" }, [reload])
          ])
        );
      }
      const entry = this._entry();
      if (entry.error) root.appendChild(this._el("div", { class: "notice err", text: missingText(lang, entry) }));
      this._offer = this._el("div");
      root.appendChild(this._offer);
      this._renderDeclutteringOffer(lang);
      const view = this._currentView();
      this._syncSaveButton();
      if (this._picking !== (view === VIEW_PICK)) {
        this._picking = view === VIEW_PICK;
        liveCards.forEach(function (card) {
          if (card._editable()) card._syncTools();
        });
      }
      if (view === VIEW_CARD) root.appendChild(this._renderCard(lang));
      else if (view === VIEW_CREATE) root.appendChild(this._renderCreate(lang));
      else if (view === VIEW_PICK) root.appendChild(this._renderPick(lang));
      else root.appendChild(this._renderHome(lang));
      // version chargée : repère simple quand le navigateur garde un ancien fichier
      root.appendChild(this._el("div", { class: "version", text: "Declutter Plus v" + VERSION + " · build " + BUILD }));
    }

    _fold(key, lang, titleKey, content) {
      const details = this._el("details", { class: "fold" });
      details.open = !!this._folds[key];
      details.addEventListener("toggle", () => {
        this._folds[key] = details.open;
      });
      details.appendChild(
        this._el("summary", null, [this._el("span", { text: t(lang, titleKey) }), this._el("span", { class: "opt", text: " " + t(lang, "optional") })])
      );
      content.classList.add("fold-body");
      details.appendChild(content);
      return details;
    }

    _backLink(lang) {
      const back = this._link("← " + t(lang, "back"), () => {
        const draft = this._draftCreate;
        this._draftCreate = null;
        if (draft) this._nameCreation(draft, false);
        this._go(null);
      });
      back.classList.add("back");
      return back;
    }

    // --- Accueil (nouvelle carte)

    _renderHome(lang) {
      const box = this._el("div");
      const count = Object.keys(this._templates()).length;
      box.appendChild(this._el("h2", { text: t(lang, "homeTitle") }));
      box.appendChild(this._el("div", { class: "help", text: t(lang, "homeIntro") }));
      box.appendChild(
        this._el(
          "ul",
          { class: "points" },
          ["homePoint1", "homePoint2", "homePoint3", "homePoint4"].map((key) => this._el("li", { text: t(lang, key) }))
        )
      );
      this._renderLegacy(box, lang);
      this._renderBackup(box, lang);

      const admin = isAdmin(this._hass);
      const choices = this._el("div", { class: "choices" });
      const choice = (titleKey, textKey, onClick, primary, disabled) => {
        const button = this._el("button", { class: "choice" + (primary ? " primary" : ""), type: "button" }, [
          this._el("strong", { text: t(lang, titleKey) }),
          this._el("span", { text: textKey })
        ]);
        if (disabled) button.disabled = true;
        button.addEventListener("click", onClick);
        return button;
      };
      choices.appendChild(choice("createTemplate", t(lang, "createTemplateHint"), () => this._go(VIEW_CREATE), true, !admin));
      choices.appendChild(
        choice("useTemplate", tSub(lang, "homeCount", { count: count }), () => this._go(VIEW_PICK), false, !count)
      );
      box.appendChild(choices);
      if (!admin) box.appendChild(this._el("div", { class: "help", text: t(lang, "adminOnly") }));
      // sans template aussi : corbeille, import d'un fichier
      if (admin) box.appendChild(this._el("div", { class: "links" }, [this._link(t(lang, "manageTemplates"), () => this._go(VIEW_MANAGE))]));
      return box;
    }

    // --- Création d'un template

    _renderCreate(lang) {
      const box = this._el("div");
      if (!this._config.paste) box.appendChild(this._backLink(lang));
      box.appendChild(this._el("h3", { text: t(lang, "createTitle") }));
      if (this._config.paste) box.appendChild(this._el("div", { class: "notice", text: t(lang, "pasteIntoCreate") }));

      const draft = this._draftCreate || this._creation() || {
        name: "",
        description: "",
        path: this._path(),
        session: this._session(),
        before: { template: this._config.template, variables: this._config.variables }
      };
      this._draftCreate = draft;

      const nameInput = this._el("input", { class: "text", placeholder: t(lang, "namePlaceholder") });
      nameInput.value = draft.name;
      const nameState = this._el("div", { class: "help" });
      const syncName = () => {
        let error = null;
        if (!draft.name) error = t(lang, "nameNeeded");
        else if (!isValidName(draft.name)) error = t(lang, "invalidName");
        else if (this._templateByName(draft.name) || findCreation(draft.session, templateId(draft.path, draft.name), draft)) error = tSub(lang, "nameTaken", { name: draft.name });
        nameState.textContent = error || t(lang, "nameHint");
        nameState.classList.toggle("err", !!error && !!draft.name);
        return !error;
      };
      nameInput.addEventListener("input", () => {
        if (this._draftCreate !== draft) return; // création terminée ou abandonnée
        draft.name = nameInput.value.trim();
        this._nameCreation(draft, syncName());
      });
      syncName();
      box.appendChild(this._el("label", { class: "lbl", text: t(lang, "fieldName") }));
      box.appendChild(nameInput);
      box.appendChild(nameState);

      const descInput = this._el("input", { class: "text" });
      descInput.value = draft.description;
      descInput.addEventListener("input", function () {
        draft.description = descInput.value;
      });
      box.appendChild(this._el("label", { class: "lbl", text: t(lang, "fieldDescription") }));
      box.appendChild(descInput);

      box.appendChild(this._el("div", { class: "help", text: t(lang, "storageShared") }));

      box.appendChild(
        this._el("div", { class: "box" }, [this._el("h4", { text: t(lang, "createHelpTitle") }), this._el("div", { class: "help", text: t(lang, "createHelp") })])
      );
      return box;
    }

    // Sans template choisi (accueil, choix, nom pas encore valide), le bouton Enregistrer de la
    // popup de Home Assistant n'a pas de sens : on le masque. Éditeur retiré de la page (mode
    // code, autre onglet) : le bouton revient, et _beforeSave vérifie.
    _syncSaveButton() {
      const view = this._currentView();
      const hide = this.isConnected && (view === VIEW_HOME || view === VIEW_PICK || (view === VIEW_CREATE && !this._creation()));
      const dialog = activeEditDialog();
      const root = dialog && dialog.shadowRoot;
      if (!root) return;
      let style = root.getElementById(SAVE_HIDE_ID);
      if (hide && !style) {
        style = document.createElement("style");
        style.id = SAVE_HIDE_ID;
        style.textContent = 'ha-dialog-footer ha-button[slot="primaryAction"]{display:none !important}';
        root.appendChild(style);
      } else if (!hide && style) {
        style.remove();
      }
    }

    // Le template en cours de création est écrit, par cet éditeur ou depuis l'aperçu (éditeur
    // détaché), ou il est arrivé dans la bibliothèque alors que la réponse à son écriture s'est
    // perdue : la création est terminée, son nom n'est plus « déjà pris ».
    _checkCreated() {
      const creation = this._draftCreate || this._creation();
      if (!creation) return;
      const found = creation.tries ? this._templateByName(creation.name) : null;
      if (creation.done || (found && versionSeen(creation.tries, creation.name, found.found.raw) !== found.found.raw)) this._endCreation(creation);
    }

    _endCreation(creation) {
      creation.done = true;
      setCreation(creation, null);
      if (this._draftCreate !== creation) return;
      this._draftCreate = null;
      this._view = null;
    }

    // Nom valide : la carte pointe vers le futur template (Enregistrer devient actif) et l'aperçu
    // propose d'ajouter des cartes. Sinon, ou création abandonnée : elle redevient ce qu'elle était.
    _nameCreation(draft, valid) {
      draft.paste = this._config.paste || null;
      setCreation(draft, valid ? draft.name : null);
      const own = valid ? { template: draft.name } : draft.before;
      const next = Object.assign({}, this._config);
      ["template", "variables"].forEach(function (key) {
        if (own[key] === undefined) delete next[key];
        else next[key] = own[key];
      });
      if (!sameConfig(next, this._config)) this._changed(next);
      // template introuvable recréé sous le même nom : la carte est la même, mais il reste à écrire
      else if (valid) forceDialogDirty(activeEditDialog());
      this._syncSaveButton();
    }

    // Enregistrer de Home Assistant passe d'abord par _saveCard (une fois par ouverture)
    _hookSave() {
      const dialog = activeEditDialog();
      const params = dialog && dialog._params;
      if (!params || typeof params.saveCardConfig !== "function" || params.saveCardConfig.__declutterPlus) return;
      const original = params.saveCardConfig.whole || params.saveCardConfig;
      const session = this._session();
      const editor = this;
      const hooked = function (cardConfig) {
        const args = Array.from(arguments).slice(1);
        dialogSession(); // boîte rouverte par une autre extension : le dashboard a pu changer
        return untilClosed(editor._hass, (isLeft) => {
          return editor._saveCard(session, cardConfig, (config) => {
            // carte d'une autre extension, déjà quittée (pop-up de Bubble Card) : elle ne la reprendra pas
            if (isLeft() && !session.parent && !session.isPage) throw readableError(t(editor._lang(), "notSaved"));
            return original.apply(this, [config].concat(args));
          });
        });
      };
      hooked.__declutterPlus = true;
      hooked.session = session;
      try {
        params.saveCardConfig = hooked;
      } catch (e) {}
    }

    // Enregistre par HA (save) la carte ou la pile affichée
    _saveCard(session, cardConfig, save) {
      session.card = cardConfig;
      savingSessions.add(session);
      const prepare = () => this._beforeSave(session);
      const ready = session.parent ? prepare() : (lastReady = lastReady.then(prepare, prepare));
      const saved = ready.then(() => (session.parent ? save(session.card) : saveOnDashboard(this._hass, session, save)));
      const end = function () {
        savingSessions.delete(session);
      };
      session.saving = saved.then(end, end);
      return saved;
    }

    // Avant l'enregistrement de session.card : attend les écritures en cours, qui peuvent la
    // changer (template créé ou renommé), crée les templates nommés mais pas encore écrits, et
    // recommence si une autre écriture a été demandée entre-temps. Une erreur est affichée par HA, qui
    // n'enregistre alors rien.
    _beforeSave(session) {
      const lang = this._lang();
      const created = new Set(); // templates écrits ici, même si leur relecture a échoué
      const create = () => {
        const config = session.card;
        if (config.type === "custom:" + CARD_TAG && !config.template && !config.paste) throw readableError(t(lang, "templateNeeded"));
        const creations = new Map();
        walkConfig(config, function (node) {
          const id = isTemplateCard(node) ? templateId(node.library, node.template) : null;
          if (session.creations[id]) creations.set(id, session.creations[id]);
        });
        let ready = Promise.resolve();
        creations.forEach((creation, id) => {
          ready = ready.then(() => creation.writing || (creation.done ? null : this._createFromDraft(creation, []))).then(() => created.add(id));
        });
        return ready;
      };
      const prepare = () => {
        return writesDone(session)
          .then(create)
          .then(() => {
            if (running.size) return prepare();
            const lovelace = openedOn(session.opening) || this._dash();
            const config = clone(followMoves(session.card, lovelace, session));
            // la carte collée est dans le template (créé à l'instant, ou lors d'un premier essai)
            walkConfig(config, function (node) {
              if (!isTemplateCard(node) || !node.template) return;
              const known = allTemplates(libraryEntry(node.library || SHARED_DASHBOARD), lovelace);
              if (created.has(templateId(node.library, node.template)) || hasVar(known, node.template)) delete node.paste;
            });
            session.card = config;
          });
      };
      return prepare().catch(function (err) {
        throw new Error(errorText(lang, err));
      });
    }

    // Brouillon d'un template en cours de création, avec sa carte collée
    _creationDraft(creation) {
      const cards = isObject(creation.paste) ? [cleanCard(creation.paste)] : [];
      const ed = draftFromCard({ type: GRID_TYPE, cards: cards }, null, creation.path || this._path());
      creation.tries = creation.tries || newTries();
      return Object.assign(ed, { name: creation.name, description: creation.description || "", tries: creation.tries });
    }

    // Écrit le brouillon d'un template à modifier ou à créer (voir _target) ; résout ce brouillon.
    // Un enregistrement demandé entre-temps attend la fin d'une création (_beforeSave).
    _writeTarget(target, ed) {
      const creation = target && target.creation;
      const written = this._writeDraft(ed).then(() => {
        if (creation) this._endCreation(creation);
        return ed;
      });
      if (!creation) return written;
      const done = function () {
        if (creation.writing === written) creation.writing = null;
      };
      creation.writing = written;
      written.then(done, done);
      return written;
    }

    // Crée un template en cours de création, avec ces cartes après la carte collée
    _createFromDraft(creation, cards) {
      return this._writeTarget({ creation: creation }, changeDraft(this._creationDraft(creation), addCards(cards)));
    }

    // Relie cette carte au template qui vient d'être créé
    _linkTo(name) {
      const next = Object.assign({}, this._config, { template: name });
      delete next.paste;
      delete next.variables;
      this._view = null;
      this._draftCreate = null;
      this._changed(next);
      this._render();
    }

    // --- Choix d'un template existant

    _renderPick(lang) {
      const box = this._el("div");
      box.appendChild(this._backLink(lang));
      box.appendChild(this._el("h3", { text: t(lang, "pickTitle") }));
      box.appendChild(this._renderGallery(lang));
      return box;
    }

    // --- Carte existante : uniquement ses réglages

    _renderCard(lang) {
      const box = this._el("div");
      const current = this._current();
      if (!current) {
        // lecture impossible : déjà signalée en haut du panneau
        if (!this._entry().error) box.appendChild(this._el("div", { class: "notice err", text: missingText(lang, this._entry(), this._config.template, this._templates()[this._config.template]) }));
        this._renderBackup(box, lang);
        const links = [this._link(t(lang, "changeTemplate"), () => this._go(VIEW_PICK))];
        if (isAdmin(this._hass)) {
          links.push(this._link(t(lang, "createTemplate"), () => this._go(VIEW_CREATE)));
          links.push(this._link(t(lang, "manageTemplates"), () => this._go(VIEW_MANAGE)));
        }
        box.appendChild(this._el("div", { class: "links" }, links));
        return box;
      }
      const tpl = normalizeTemplate(current.found.raw);
      // en-tête : « Template » et, à droite, accès direct à la gestion
      const head = this._el("div", { class: "head-row" }, [this._el("label", { class: "lbl", text: t(lang, "templateLabel") })]);
      if (isAdmin(this._hass)) {
        const manage = this._el("button", { class: "small", type: "button", text: t(lang, "manageMine") });
        manage.addEventListener("click", () => this._go(VIEW_MANAGE));
        head.appendChild(manage);
      }
      box.appendChild(head);
      box.appendChild(this._el("div", { class: "current" }, [current.name, this._badge(lang, current.found.scope)]));
      if (tpl.description) box.appendChild(this._el("div", { class: "help", text: tpl.description }));

      const vars = this._el("div");
      const schema = this._variableSchema(tpl);
      if (schema.length) vars.appendChild(this._variablesForm(lang, tpl, schema));
      else vars.appendChild(this._el("div", { class: "help", text: t(lang, "noVariablesCard") }));
      box.appendChild(this._fold("card-vars", lang, "panelVariables", vars));

      if (tpl.kind === "card" && isAdmin(this._hass)) {
        box.appendChild(this._el("div", { class: "box" }, [this._el("div", { class: "help", text: t(lang, "editHint") })]));
      }
      box.appendChild(
        this._el("div", { class: "links" }, [
          this._link(t(lang, "changeTemplate"), () => this._go(VIEW_PICK)),
          isAdmin(this._hass) ? this._link(t(lang, "manageTemplates"), () => this._go(VIEW_MANAGE)) : null
        ])
      );
      return box;
    }

    // Une variable sans valeur par défaut ni champ n'est proposée que si son nom en a l'air : un
    // texte peut contenir des crochets pour une autre raison (JavaScript de button-card…).
    _variableSchema(tpl) {
      const names = new Set(Object.keys(tpl.fields));
      collectVars([tpl.config, tpl.grid_options, tpl.defaults]).forEach(function (v) {
        if (PLAIN_VAR_RE.test(v)) names.add(v);
      });
      Object.keys(tpl.defaults).forEach(function (v) {
        names.add(v);
      });
      const fields = tpl.fields;
      return Array.from(names).map((v) => {
        const f = isObject(fields[v]) ? fields[v] : {};
        const item = { name: v, selector: isObject(f.selector) ? f.selector : this._guessSelector(v, tpl.defaults[v]) };
        if (f.required) item.required = true;
        return item;
      });
    }

    // --- Gestion des templates

    _renderManage(lang) {
      const box = this._el("div");
      box.appendChild(this._el("div", { class: "help", text: t(lang, "manageHelp") }));
      this._renderLegacy(box, lang);
      this._renderBackup(box, lang);
      const templates = this._templates();
      const names = Object.keys(templates).sort();
      box.appendChild(
        this._el("div", { class: "toolbar" }, [
          names.length ? this._link(t(lang, "exportAll"), () => this._exportTemplates(names)) : null,
          this._link(t(lang, "importFile"), () => this._importFile())
        ])
      );

      if (this._usage === null) {
        this._usage = undefined;
        const count = countAllTemplateUsages(this._hass, true);
        this._counting = count;
        const counted = (usage) => {
          if (this._counting !== count) return; // recommencé entre-temps
          this._usage = usage;
          if (this._manage) this._renderManagePopup();
        };
        count.then(counted, () => counted(false)); // false : comptage impossible
      }

      const nested = this._usage ? nestedUses(this._entry(), this._usage.libraries) : null;
      if (!names.length) box.appendChild(this._el("div", { class: "help", text: t(lang, "noTemplates") }));
      // renommage écrit, mais réponse perdue : le template déplié a déjà son nouveau nom
      const edit = this._manageEdit;
      const moved = edit && edit.name === this._manageOpen && !hasVar(templates, edit.name) && hasVar(templates, edit.ed.name);
      const opened = moved ? edit.ed.name : this._manageOpen;
      names.forEach((name) => {
        const found = templates[name];
        const tpl = normalizeTemplate(found.raw);
        const open = opened === name;
        const row = this._el("div", { class: "tpl-row" + (open ? " open" : "") });
        const cardCount = tpl && isStack(tpl.config) ? tpl.config.cards.length : 1;
        const sub = [tpl ? tSub(lang, "cardsInTemplate", { count: cardCount }) : t(lang, "unreadable")];
        const usage = this._usage ? usageOf(this._usage, nested, this._which(this._path(), name, found.scope)) : null;
        if (usage) {
          sub.push(tSub(lang, "usedBy", { count: usage.cards }));
          if (usage.templates.length) sub.push(tSub(lang, "usedInTemplates", { count: usage.templates.length }));
          if (this._usage.unread) sub.push(tSub(lang, "usagePartial", { count: this._usage.unread }));
        } else {
          sub.push(t(lang, this._usage === false ? "usageFailed" : "usageLoading"));
        }
        // aperçu du template (miniature mise en cache, créée quand elle est visible)
        const thumb = this._el("div", { class: "row-thumb" }, [this._thumb(lang, name, tpl)]);
        row.appendChild(
          this._el("div", { class: "tpl-head" }, [
            thumb,
            this._el("div", { class: "grow" }, [
              this._el("div", { class: "current" }, [name, this._badge(lang, found.scope)]),
              this._el("div", { class: "tpl-sub", text: sub.join(" · ") })
            ]),
            this._el("div", { class: "tpl-actions" }, [
              tpl &&
                this._link(t(lang, open ? "close" : "edit"), () => {
                  this._manageOpen = open ? null : name;
                  this._manageEdit = null;
                  this._renderManagePopup();
                }),
              tpl && this._link(t(lang, "duplicate"), () => this._duplicateTemplate(name)),
              this._link(t(lang, "exportOne"), () => this._exportTemplates([name])),
              // original decluttering-card seul : rien à supprimer côté Declutter Plus
              found.scope === SCOPE_LEGACY ? null : this._link(t(lang, "remove"), () => this._deleteByName(name), "danger")
            ])
          ])
        );
        if (open && tpl) row.appendChild(this._renderTemplateDetail(lang, this._templateByName(name), tpl, usage));
        box.appendChild(row);
      });
      box.appendChild(this._renderTrash(lang));
      return box;
    }

    // --- Corbeille

    // Elle contient maintenant ces éléments, changés par un autre onglet
    _seeTrash(items) {
      const ids = (list) => list.map((item) => item.id).sort().join();
      if (!this._manage || !this._trash || ids(items) === ids(this._trash)) return;
      this._trashRead = false; // relue
      this._renderManagePopup();
    }

    _renderTrash(lang) {
      if (!this._trashRead) {
        this._trashRead = true;
        retry(this._hass, () => readTrash(this._hass))
          .then(
            (items) => {
              this._trash = items;
              this._trashError = null;
            },
            (e) => {
              this._trashError = e;
            }
          )
          .then(() => {
            if (this._manage) this._renderManagePopup();
          });
      }
      const items = this._trash || [];
      const body = this._el("div");
      body.appendChild(this._el("div", { class: "help", text: tSub(lang, "trashHelp", { max: TRASH_MAX }) }));
      if (this._trashError) body.appendChild(this._el("div", { class: "help err", text: errorText(lang, this._trashError) }));
      else if (this._trash && !items.length) body.appendChild(this._el("div", { class: "help", text: t(lang, "trashEmpty") }));
      items.forEach((item) => {
        body.appendChild(
          this._el("div", { class: "trash-row" }, [
            this._el("div", { class: "grow" }, [
              this._el("div", { class: "name", text: item.name }),
              this._el("div", {
                class: "tpl-sub",
                text: [t(lang, item.reason === "modified" ? "trashModified" : "trashDeleted"), this._date(lang, item.at)]
                  .concat(item.library && item.library !== this._path() ? tSub(lang, "trashLibrary", { name: item.library }) : [])
                  .concat(item.dashboard && !isDashboard(item.dashboard, this._dashboard()) ? tSub(lang, "trashDashboard", { name: dashboardName(this._hass, item.dashboard) }) : [])
                  .join(" · ")
              })
            ]),
            this._link(t(lang, "restore"), () => this._restoreFromTrash(item))
          ])
        );
      });
      if (items.length) body.appendChild(this._el("div", { class: "links" }, [this._link(t(lang, "trashClear"), () => this._clearTrash(), "danger")]));
      const title = t(lang, "trashTitle") + (items.length ? " (" + items.length + ")" : "");
      const details = this._el("details", { class: "fold" });
      details.open = !!this._folds.trash;
      details.addEventListener("toggle", () => {
        this._folds.trash = details.open;
      });
      details.appendChild(this._el("summary", { text: title }));
      body.classList.add("fold-body");
      details.appendChild(body);
      return details;
    }

    // Restaure dans la bibliothèque d'origine, qui n'est pas forcément celle de la carte ouverte
    // (inconnue pour les éléments les plus anciens : celle de la carte), ou dans le dashboard d'où
    // un template 1.x a été supprimé. Celui de ce dashboard, du même nom, est remplacé, sauf s'il doit
    // y rester (beside, voir _staying) : ce n'est pas lui qui avait été supprimé.
    _restoreFromTrash(item) {
      const lang = this._lang();
      const hass = this._hass;
      const name = item.name;
      const place = retry(hass, () => trashHome(hass, item)).then((home) => {
        return freshLibrary(hass, home || item.library || this._path()).then((entry) => {
          const own = !home && entry.path === this._path();
          return (own ? this._staying(entry.path, [name]) : Promise.resolve([])).then(function (here) {
            return { home: home, entry: entry, own: own && !here.length, beside: here.length > 0 };
          });
        });
      });
      const restore = ({ home, entry, own, beside }) => {
        const path = entry.path;
        const local = own && hasVar(this._dashTemplates(path).local, name);
        if ((local || hasVar(entry.templates, name)) && !window.confirm(tSub(lang, "confirmRestore", { name: name }))) return;
        const templates = { [name]: item.raw };
        const write = function (lib) {
          lib[name] = clone(item.raw);
        };
        // la version remplacée rejoint l'opération que l'on annule : restaurer un par un les
        // templates d'un gros import ne pousse pas les autres hors de la corbeille
        const options = { always: true, batch: trashBatch(item), dashboard: path !== SHARED_DASHBOARD };
        const elsewhere = home && !isDashboard(home, this._dashboard());
        const written = own
          ? this._putTemplates(path, templates, [], [], options)
          : (home ? Promise.resolve() : this._confirmShadow(path, templates)).then(() => saveShared(hass, path, write, options));
        const message = beside ? "restoredBeside" : elsewhere ? "restoredIn" : "restoredOne";
        const chain = written.then(function () {
          // template déjà restauré : un échec ici laisse seulement l'élément dans la corbeille
          return removeFromTrash(hass, item.id).catch(function (e) {
            console.warn("[declutter-plus] trash item not removed", e);
          });
        });
        this._run(chain, tSub(lang, message, { name: name, dashboard: dashboardName(hass, home) }))
          .then(() => {
            if (own || (home && !elsewhere)) {
              this._manageEdit = null;
              this._manageOpen = name;
              this._reattach(name);
            }
            this._render();
          })
          .catch(function () {});
      };
      this._check(place).then(restore, (e) => this._notify(tSub(lang, "templatesUnavailable", { message: errorMessage(e) }), "err"));
    }

    _clearTrash() {
      if (!window.confirm(t(this._lang(), "confirmTrashClear"))) return;
      this._run(clearTrash(this._hass), null).catch(function () {});
    }

    // --- Dupliquer, exporter, importer

    _duplicateTemplate(name) {
      const lang = this._lang();
      const target = this._templateByName(name);
      if (!target) return;
      const known = Object.assign({}, maskedTemplates(this._path()), this._templates());
      let copy = null;
      const write = (originals) => {
        return saveShared(this._hass, target.path, function (lib) {
          copy = uniqueName(name + "_copy", Object.assign({}, originals, known, lib));
          lib[copy] = clone(target.found.raw);
        });
      };
      this._run(this._originalNames().then(write), () => tSub(lang, "duplicated", { name: copy }))
        .then(() => {
          this._manageEdit = null;
          this._manageOpen = copy;
          this._render();
        })
        .catch(function () {});
    }

    // Fichier JSON (aussi lisible comme du YAML) : { format, version, templates }
    _exportTemplates(names) {
      const templates = this._templates();
      const out = {};
      names.forEach(function (name) {
        if (templates[name]) out[name] = clone(templates[name].raw);
      });
      if (!Object.keys(out).length) return;
      const data = { format: EXPORT_FORMAT, version: 1, exported_at: new Date().toISOString(), templates: out };
      const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "declutter-plus-" + (names.length === 1 ? names[0] : "templates") + "-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 10000);
    }

    _importFile() {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json,application/json";
      input.addEventListener("change", () => {
        const file = input.files && input.files[0];
        if (!file) return;
        file.text().then(
          (text) => this._importText(text),
          (e) => this._notify(errorText(this._lang(), e), "err")
        );
      });
      input.click();
    }

    // Accepte un export Declutter Plus, { decluttering_templates: … } ou { nom: template }.
    _importText(text) {
      const lang = this._lang();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        this._notify(errorText(lang, e), "err");
        return;
      }
      let source = null;
      if (isObject(data) && isObject(data.templates)) source = data.templates;
      else if (isObject(data) && data[LEGACY_KEY] !== undefined) source = listToObject(data[LEGACY_KEY]);
      else if (isObject(data)) source = data;
      const valid = {};
      let skipped = 0;
      Object.keys(source || {}).forEach(function (name) {
        if (isStorableName(name) && normalizeTemplate(source[name])) valid[name] = source[name];
        else skipped++;
      });
      const names = Object.keys(valid);
      if (!names.length) {
        this._notify(t(lang, "importNone"), "err");
        return;
      }
      const path = this._path();
      const message = tSub(lang, "importDone", { count: names.length }) + (skipped ? " " + tSub(lang, "importSkipped", { count: skipped }) : "");
      const put = (here) => {
        const conflicts = names.filter((name) => this._replacedBy(path, name, here).some((raw) => !sameConfig(raw, valid[name])));
        const overwrite =
          !conflicts.length ||
          window.confirm(tSub(lang, "importConflict", { count: conflicts.length, names: conflicts.slice(0, 10).join(", ") + (conflicts.length > 10 ? "…" : "") }));
        // template déplié remplacé par l'import : son brouillon porte sur l'ancienne version
        if (overwrite && this._manageEdit && conflicts.indexOf(this._manageEdit.name) !== -1) this._manageEdit = null;
        this._run(this._putTemplates(path, valid, here, overwrite ? [] : conflicts, { always: true, batch: randomId() }), message).catch(function () {});
      };
      this._check(this._staying(path, names)).then(put, (e) => this._notify(errorText(lang, e), "err"));
    }

    // Versions que remplacerait un template de ce nom : celle de ce dashboard (1.x), et celle de la
    // bibliothèque s'il n'y reste pas (here : voir _staying) ; à défaut, celle qui s'affiche ici.
    _replacedBy(path, name, here) {
      const { local, legacy } = this._dashTemplates(path);
      const stored = here.indexOf(name) === -1 ? libraryEntry(path).templates : {};
      const versions = (lists) => lists.filter((list) => hasVar(list, name)).map((list) => list[name]);
      const written = versions([local, stored]);
      return written.length ? written : versions([legacy, maskedTemplates(path)]);
    }

    // Template renommé par une autre page : déplié dans la gestion, il le reste, avec la saisie en cours
    _seeRename(rename) {
      const { from, to } = rename;
      if (this._manageOpen !== from || rename.path !== this._path() || !isRenamedOn(this._dashboard(), rename)) return;
      this._manageOpen = to;
      const edit = this._manageEdit;
      if (!edit || edit.name !== from) return;
      const { ed } = edit;
      Object.assign(edit, { name: to, original: JSON.stringify([to].concat(JSON.parse(edit.original).slice(1))) });
      if (ed.name === from) ed.name = to;
      ed.originalName = to;
    }

    // Brouillon de la popup de gestion : les changements (nom, description,
    // variables) ne sont écrits qu'au clic sur Enregistrer. Template modifié entre-temps
    // (import, autre onglet) : on repart de sa nouvelle version, sauf saisie en cours.
    _manageDraft(target) {
      const edit = this._manageEdit;
      const source = JSON.stringify(target.found.raw);
      const same = edit && (edit.name === target.name || edit.ed.name === target.name);
      if (same && (edit.source === source || this._draftSignature(edit.ed) !== edit.original)) return edit;
      const ed = this._draft(target);
      this._manageEdit = { name: target.name, source: source, ed: ed, original: this._draftSignature(ed) };
      return this._manageEdit;
    }

    _draftSignature(ed) {
      return JSON.stringify([ed.name, ed.description || "", draftLinks(ed)]);
    }

    _renderTemplateDetail(lang, target, tpl, usage) {
      const box = this._el("div");
      const edit = this._manageDraft(target);
      const ed = edit.ed;
      const save = this._el("button", { class: "action primary", type: "button", text: haLabel(this._hass, "ui.common.save", lang, "save") });
      const actions = this._el("div", { class: "actions" }, [save]);
      const refresh = () => {
        actions.hidden = this._draftSignature(ed) === edit.original;
      };
      save.addEventListener("click", () => this._saveManageEdit());

      const nameInput = this._el("input", { class: "text" });
      nameInput.value = ed.name;
      nameInput.addEventListener("input", () => {
        ed.name = nameInput.value.trim();
        refresh();
      });
      const descInput = this._el("input", { class: "text" });
      descInput.value = ed.description || "";
      descInput.addEventListener("input", () => {
        ed.description = descInput.value;
        refresh();
      });
      box.appendChild(this._el("label", { class: "lbl", text: t(lang, "fieldName") }));
      box.appendChild(nameInput);
      if (target.found.scope !== SCOPE_SHARED) {
        // ancien emplacement : proposer de le ranger dans le stockage système
        box.appendChild(
          this._el("div", { class: "box" }, [
            this._el("div", { class: "help", text: t(lang, target.found.scope === SCOPE_LEGACY ? "legacyTemplateHelp" : "localTemplateHelp") }),
            this._link(t(lang, "moveToSystem"), () => this._move(target.name))
          ])
        );
      }
      box.appendChild(this._el("label", { class: "lbl", text: t(lang, "fieldDescription") }));
      box.appendChild(descInput);

      if (tpl.kind === "card") box.appendChild(this._renderTemplateVariables(lang, target, ed));
      else box.appendChild(this._el("div", { class: "help", text: tSub(lang, "nonCardHelp", { kind: tpl.kind }) }));

      box.appendChild(actions);
      refresh();
      box.appendChild(this._renderPlaces(lang, usage));

      if (target.name !== this._config.template) {
        box.appendChild(this._el("div", { class: "links" }, [this._link(t(lang, "useInCard"), () => this._select(target.name))]));
      }
      return box;
    }

    // Dashboards et vues où le template est utilisé (liens ouverts dans un nouvel onglet), et
    // autres templates qui le contiennent
    _renderPlaces(lang, usage) {
      const box = this._el("div");
      box.appendChild(this._el("h4", { text: t(lang, "usedIn") }));
      if (!usage) {
        box.appendChild(this._el("div", { class: "help", text: t(lang, this._usage === false ? "usageUnknown" : "usageLoading") }));
        return box;
      }
      const dashboard = (place) => dashboardName(this._hass, place.dashboard, place.dashboardTitle);
      const list = this._el("ul", { class: "places" });
      usage.places.forEach((place) => {
        const label = dashboard(place) + (place.view === null ? "" : " › " + place.view);
        const link = this._el("a", { href: place.url, target: "_blank", rel: "noopener", text: label });
        list.appendChild(this._el("li", null, [link, " · " + tSub(lang, "cardsInTemplate", { count: place.cards })]));
      });
      usage.templates.forEach((outer) => {
        const where = hasVar(outer, "dashboard") ? dashboard(outer) : outer.library && tSub(lang, "trashLibrary", { name: outer.library });
        list.appendChild(this._el("li", { text: tSub(lang, "placeTemplate", { name: outer.name }) + (where ? " (" + where + ")" : "") }));
      });
      if (list.children.length) box.appendChild(list);
      if (this._usage.unread) box.appendChild(this._el("div", { class: "help err", text: tSub(lang, "usagePartial", { count: this._usage.unread }) }));
      else if (!list.children.length) box.appendChild(this._el("div", { class: "help", text: t(lang, "usedNowhere") }));
      return box;
    }

    _saveManageEdit() {
      const lang = this._lang();
      const edit = this._manageEdit;
      if (!edit) return;
      const ed = edit.ed;
      if (ed.name !== edit.name && !isValidName(ed.name)) {
        this._notify(t(lang, "invalidName"), "err");
        return;
      }
      // template changé ailleurs entre-temps : le nom et la description peuvent être reportés sur
      // la nouvelle version, pas les variables (réglages de la version ouverte)
      const [, description, links] = JSON.parse(edit.original);
      ed.redo = function (fresh) {
        if (ed.description !== description) fresh.description = ed.description;
        return sameConfig(links, draftLinks(ed));
      };
      const saved = () => {
        this._manageEdit = null;
        this._manageOpen = ed.name;
        this._render();
      };
      if (ed.name === edit.name) {
        this._run(this._writeDraft(ed), t(lang, "saved")).then(saved, function () {});
        return;
      }
      const which = this._which(this._path(), edit.name, ed.originScope);
      const usage = countAllTemplateUsages(this._hass).catch(function () {
        return null; // inconnues : dit dans la confirmation
      });
      this._check(Promise.all([usage, describeUsage(this._hass, lang, which)])).then(([found, text]) => {
        const home = templateHome(which) || which.dashboard;
        // les cartes d'un autre dashboard y afficheraient ensuite son propre template, qui porte déjà ce nom (1.x)
        const taken = this._usersOf(found, which, (path) => !isDashboard(path, home) && hasOwnTemplate(found, path, ed.name));
        if (taken.length) {
          this._notify(tSub(lang, "renameTaken", { name: ed.name, dashboards: taken.join(", ") }), "err");
          return;
        }
        const outer = found && which.scope === SCOPE_LOCAL ? unmaskedIn(found, which.dashboard, edit.name).map((x) => x.name) : [];
        const fixed = this._usersOf(found, which, (path) => found.dashboards[path || DEFAULT_DASHBOARD].isYaml);
        const notes = [
          outer.length && tSub(lang, "renameUnmasks", { templates: outer.join(", ") }),
          fixed.length && tSub(lang, "renameYaml", { names: fixed.join(", ") })
        ].filter(Boolean);
        if (!window.confirm([tSub(lang, "confirmRename", { old: edit.name, name: ed.name, usage: text })].concat(notes).join("\n\n"))) return;
        this._run(this._rename(ed, edit.name), null).then(
          (result) => {
            saved();
            const failed = result.failed ? " " + tSub(lang, "renameFailed", { failed: result.failed, names: result.names.join(", ") }) : "";
            this._notify(tSub(lang, "renamedCards", result) + failed, failed ? "err" : "ok");
          },
          function () {}
        );
      });
    }

    // Noms des dashboards qui utilisent ce template (usage : voir countAllTemplateUsages, null si inconnu) et
    // répondent à test(adresse)
    _usersOf(usage, which, test) {
      const { places, templates } = usage ? usageOf(usage, Object.create(null), which) : { places: [], templates: [] };
      const found = places.concat(templates).filter((place) => test(place.dashboard));
      return Array.from(new Set(found.map((place) => dashboardName(this._hass, place.dashboard, place.dashboardTitle))));
    }

    // Renomme un template : écrit le brouillon, puis met à jour les cartes qui l'utilisent. Résout
    // le bilan de renameCardsEverywhere.
    _rename(ed, from) {
      const hass = this._hass;
      // liste des dashboards lue avant d'écrire : si elle est illisible, rien ne change
      const list = retry(hass, () => listDashboards(hass));
      const others = countAllTemplateUsages(hass).then((usage) => usage.libraries);
      return Promise.all([list, others, this._settle(ed)]).then(([dashboards, libs]) => {
        const rename = { path: ed.path, scope: ed.originScope, from: from, to: ed.name, dashboard: this._dashboard(), legacy: libraryEntry(ed.path).legacy, others: [] };
        return this._writeDraft(ed)
          .catch((e) => {
            // le template est peut-être renommé, mais pas ses cartes
            throw isConnectionLost(e) ? readableError(t(this._lang(), "renameUnsure")) : e;
          })
          .then(() => {
            rename.nested = ed.nested;
            addMove(renameMove(rename));
            renameSteps(rename);
            return renameCardsEverywhere(hass, dashboards, rename);
          })
          .then((result) => (rename.nested ? renameInLibraries(hass, libs, rename, result) : result))
          .then((result) => {
            const config = renamedCopy(this._config, renameOn(rename.dashboard, rename));
            if (!followRename(rename) && config !== this._config) this._changed(config);
            return result;
          });
      });
    }

    // Variables du template : liste (✕ pour retirer) et « Rendre un réglage variable… »,
    // appliquées au brouillon (enregistrées avec Enregistrer)
    _renderTemplateVariables(lang, target, ed) {
      const box = this._el("div");
      box.appendChild(this._el("div", { class: "help", text: t(lang, "templateVarsHelp") }));
      const chips = this._el("div", { class: "chips" });
      ed.vars.forEach((v) => {
        const chip = this._el("span", { class: "chip" }, [v.name + " ", this._el("code", { text: v.path.join(".") })]);
        chips.appendChild(chip);
        // sans la variable, le réglage prend sa valeur : impossible si elle n'en a pas
        const value = varValue(ed, v);
        if (value === undefined) return;
        const remove = this._el("button", { type: "button", title: tSub(lang, "removeVar", { name: v.name }), text: "✕" });
        remove.addEventListener("click", () => {
          setPath(ed.card, v.path, clone(value));
          ed.vars = ed.vars.filter(function (x) {
            return !samePath(x.path, v.path);
          });
          forgetUnused(ed, [v.name]);
          this._renderManagePopup();
        });
        chip.appendChild(remove);
      });
      box.appendChild(chips);

      const candidates = leafPaths(ed.card).filter(function (leaf) {
        return !ed.vars.some(function (v) {
          return samePath(v.path, leaf.path);
        });
      });
      if (candidates.length) {
        const pick = this._el("select", { class: "text" });
        pick.appendChild(this._el("option", { value: "", text: t(lang, "addVariable") }));
        candidates.forEach(function (c, i) {
          const opt = document.createElement("option");
          opt.value = String(i);
          opt.textContent = c.path.join(" › ") + " = " + String(c.value).slice(0, 50);
          pick.appendChild(opt);
        });
        pick.addEventListener("change", () => {
          if (pick.value === "") return;
          const leaf = candidates[Number(pick.value)];
          // noms déjà pris : variables liées, citées dans un texte, ou ayant une valeur par défaut
          const raw = draftToRaw(ed);
          const taken = Array.from(collectVars(raw)).concat(Object.keys(raw.default || {}));
          ed.vars.push({ name: suggestVarName(leaf.path, taken), path: leaf.path, label: "" });
          this._renderManagePopup();
        });
        box.appendChild(pick);
      }
      return this._fold("tpl-vars-" + target.name, lang, "templateVars", box);
    }

    // À chaque ouverture (administrateur), sauf « Ne plus demander ». Les copies vont dans la
    // bibliothèque principale, celle des nouvelles cartes, quelle que soit celle de cette carte.
    _checkDecluttering(hass) {
      if (!isAdmin(hass)) return;
      readPrefs(hass)
        .then((prefs) => {
          // préférence lue d'abord : inutile de parcourir tous les dashboards pour rien
          if (prefs.skip_decluttering_import) return null;
          return Promise.all([scanDeclutteringTemplates(hass), readDeclCopied(hass), loadLibrary(hass, SHARED_DASHBOARD)]).then(([scan, copied]) => {
            this._prefs = prefs;
            // anciennes copies notées dans les préférences de l'utilisateur (≤ 2.0.2)
            this._declCopied = Object.assign({}, prefs.decluttering_copied, copied);
            this._decl = scan;
            this._renderDeclutteringOffer(this._lang());
          });
        })
        .catch(function (e) {
          console.warn("[declutter-plus] decluttering-card scan failed", e);
        });
    }

    // Dessinée à part : elle arrive après la lecture de tous les dashboards
    _renderDeclutteringOffer(lang) {
      if (!this._offer) return;
      this._offer.innerHTML = "";
      if (!this._decl || this._session().opening.declHidden || !isAdmin(this._hass)) return;
      const pending = pendingDecluttering(this._decl.templates, libraryEntry(SHARED_DASHBOARD).templates, this._declCopied);
      const count = pending.length;
      if (!count) return;
      const never = this._el("input", { type: "checkbox", id: "decl-never" });
      const box = this._el("div", { class: "box offer" }, [
        this._el("div", { class: "offer-title", text: tSub(lang, "declFound", { count: count, dashboards: this._decl.dashboards }) }),
        this._el("div", { class: "help", text: t(lang, "declHelp") }),
        this._el("label", { class: "check", for: "decl-never" }, [never, " " + t(lang, "declNever")])
      ]);
      const copy = this._el("button", { class: "action primary", type: "button", text: t(lang, "declCopy") });
      copy.addEventListener("click", () => this._copyDecluttering(pending, never.checked));
      const later = this._el("button", { class: "action", type: "button", text: t(lang, "declLater") });
      later.addEventListener("click", () => {
        this._session().opening.declHidden = true;
        this._renderDeclutteringOffer(lang);
        if (never.checked) this._neverAsk();
      });
      box.appendChild(this._el("div", { class: "actions" }, [later, copy]));
      this._offer.appendChild(box);
    }

    // « Ne plus demander » : préférence de cet utilisateur
    _neverAsk() {
      this._prefs = Object.assign({}, this._prefs, { skip_decluttering_import: true });
      return writePrefs(this._hass, this._prefs).catch((e) => {
        this._notify(tSub(this._lang(), "neverFailed", { message: errorMessage(e) }), "err");
      });
    }

    // Un nom déjà pris reçoit un suffixe. Pris aussi : des cartes affichent, sur leur dashboard, un
    // autre original de ce nom, que la copie remplacerait.
    _copyDecluttering(pending, never) {
      const hass = this._hass;
      const usage = countAllTemplateUsages(hass).catch(function () {
        return null;
      });
      const copy = ([counted, originals]) =>
        saveShared(hass, SHARED_DASHBOARD, function (lib) {
          pendingDecluttering(pending, lib, {}).forEach(function ({ name, raw }) {
            const taken = hasVar(lib, name) || (!!counted && shadowedOn(counted, SHARED_DASHBOARD, name, raw).length > 0);
            lib[taken ? uniqueName(name + DECLUTTERING_SUFFIX, Object.assign({}, originals, lib)) : name] = clone(raw);
          });
        });
      const chain = Promise.all([usage, this._originalNames()]).then(copy).then(() => {
        this._session().opening.declHidden = true;
        return this._noteDeclCopied(pending);
      });
      this._run(chain, tSub(this._lang(), "declCopied", { count: pending.length }))
        .then(() => (never ? this._neverAsk() : null))
        .catch(function () {});
    }

    // Mémorise ces originaux copiés [{ name, raw }] pour tous les administrateurs : même modifiée
    // ensuite, une copie n'est plus reproposée
    _noteDeclCopied(originals) {
      this._declCopied = withCopies(this._declCopied, originals);
      return retry(this._hass, () => addDeclCopied(this._hass, originals)).catch(function (e) {
        console.warn("[declutter-plus] copies not noted", e);
      });
    }

    // Templates encore dans l'ancien dashboard : proposer de les déplacer, jamais imposé. left :
    // ils sont déjà copiés, mais le déplacement a été interrompu avant de les en retirer.
    _renderLegacy(box, lang) {
      const entry = this._entry();
      const dash = !entry.legacy && this._usage ? this._usage.dashboards[entry.path] : null;
      const left = dash ? Object.keys(ownTemplates(dash.config)).length : 0;
      if (!isAdmin(this._hass) || !(entry.legacy || left)) return;
      const count = left || Object.keys(entry.templates).length;
      box.appendChild(
        this._el("div", { class: "box" }, [
          this._el("div", { class: "help", text: tSub(lang, left ? "legacyLeft" : "legacyFound", { count: count, path: entry.path }) }),
          left ? null : this._el("div", { class: "help", text: t(lang, "legacyCopyHelp") }),
          this._link(t(lang, left ? "legacyFinish" : "legacyCopy"), () => {
            this._run(copyLegacyToSystem(this._hass, entry.path), null)
              .then((result) => {
                const key = { deleted: "legacyCopied", cleaned: "legacyCleaned", already: "legacyAlready", gone: "legacyGone", kept: "legacyNotDeleted" }[result.outcome];
                this._notify(tSub(lang, key, { count: result.count, path: entry.path }), result.outcome === "kept" ? "err" : "ok");
              })
              .catch(function () {});
          })
        ])
      );
    }

    // Noms des templates de la sauvegarde disparus du stockage : tous s'il est vide, sinon ceux
    // que writeBackup a notés comme perdus. La sauvegarde est lue une fois par ouverture.
    _lostNames() {
      const entry = this._entry();
      if (!isAdmin(this._hass) || !entry.loaded || entry.error || entry.legacy) return [];
      if (this._backup === undefined) {
        this._backup = null;
        loadLibrary(this._hass, entry.path)
          .then(() => backupWrites[entry.path])
          .then(() => readBackup(this._hass, entry.path))
          .then((backup) => {
            this._backup = backup;
            if (this._lostNames().length) this._render();
          })
          .catch(function (e) {
            console.warn("[declutter-plus] backup not read", e);
          });
      }
      const backup = this._backup || { templates: {}, lost: [] };
      const names = Object.keys(entry.templates).length ? backup.lost : Object.keys(backup.templates);
      return names.filter(function (name) {
        return hasVar(backup.templates, name) && !hasVar(entry.templates, name);
      });
    }

    // Proposer de les restaurer
    _renderBackup(box, lang) {
      const names = this._lostNames();
      if (!names.length) return;
      const entry = this._entry();
      const backup = this._backup;
      const empty = !Object.keys(entry.templates).length;
      const details = { count: names.length, names: names.join(", "), date: this._date(lang, backup.saved_at) };
      const then = (chain, message) => {
        this._run(chain, message)
          .then(() => {
            this._backup = undefined;
            this._render();
          })
          .catch(function () {});
      };
      box.appendChild(this._el("div", { class: "notice err", text: tSub(lang, empty ? "backupFound" : "backupLost", details) }));
      const restore = this._link(t(lang, "backupRestore"), () => {
        // comme avant leur disparition : ils étaient affichés partout, rien à demander (_confirmShadow)
        const chain = saveShared(this._hass, entry.path, function (lib) {
          names.forEach(function (name) {
            if (!hasVar(lib, name)) lib[name] = clone(backup.templates[name]);
          });
        });
        then(chain, tSub(lang, "restored", details));
      });
      const discard = this._link(t(lang, "backupDiscard"), () => {
        if (window.confirm(tSub(lang, "confirmBackupDiscard", details))) then(setBackup(this._hass, entry.path, clone(entry.templates), []), null);
      });
      box.appendChild(this._el("div", { class: "links" }, [restore, discard]));
    }

    _date(lang, iso) {
      const date = new Date(iso);
      return isNaN(date) ? String(iso) : date.toLocaleString(lang);
    }

    _renderGallery(lang) {
      const box = this._el("div");
      const templates = this._templates();
      const names = Object.keys(templates).sort();
      if (!names.length) {
        box.appendChild(this._el("div", { class: "help", text: t(lang, "noTemplates") }));
        return box;
      }
      const search = this._el("input", { class: "text", type: "search", placeholder: t(lang, "search") });
      search.value = this._search;
      const grid = this._el("div", { class: "gallery" });
      box.appendChild(search);
      box.appendChild(grid);

      const fill = () => {
        grid.innerHTML = "";
        this._previews = [];
        const q = this._search.toLowerCase();
        names
          .filter(function (n) {
            const d = (templates[n].raw && templates[n].raw.description) || "";
            return !q || n.toLowerCase().indexOf(q) !== -1 || String(d).toLowerCase().indexOf(q) !== -1;
          })
          .forEach((name) => {
            const found = templates[name];
            const tile = this._el("div", { class: "tile" + (name === this._config.template ? " sel" : "") });
            tile.appendChild(this._el("div", { class: "thumb" }, [this._thumb(lang, name, normalizeTemplate(found.raw))]));
            tile.appendChild(this._el("div", { class: "meta" }, [this._el("div", { class: "name" }, [name, this._badge(lang, found.scope)])]));
            tile.addEventListener("click", () => this._select(name));
            grid.appendChild(tile);
          });
      };
      search.addEventListener("input", () => {
        this._search = search.value;
        fill();
      });
      fill();
      return box;
    }

    // Miniature d'un template, ou une mention s'il ne peut pas en avoir
    _thumb(lang, name, tpl) {
      if (tpl && tpl.kind === "card" && helpers) {
        try {
          return this._thumbnail(name, tpl);
        } catch (e) {} // trop de contenu (renderTemplate)
      }
      return this._el("div", { class: "none", text: tSub(lang, "noPreview", { kind: tpl ? tpl.kind : "?" }) });
    }

    // Miniature d'un template : réutilisée tant que le template ne change pas, et
    // créée seulement quand elle devient visible (puis rafraîchie avec hass).
    _thumbnail(name, tpl) {
      const config = asGrid(renderTemplate(tpl, {}).config);
      const key = name + ":" + JSON.stringify(config);
      let scale = this._thumbs.get(key);
      if (!scale) {
        scale = this._el("div", { class: "scale" });
        this._thumbs.set(key, scale);
        const build = () => {
          if (scale._built) return;
          scale._built = true;
          try {
            const card = createChild("card", config);
            card.hass = this._hass;
            scale.appendChild(card);
            scale._card = card;
            this._trackPreview(card);
          } catch (e) {}
        };
        if (typeof IntersectionObserver === "function") {
          const observer = new IntersectionObserver(function (entries) {
            if (entries.some((e) => e.isIntersecting)) {
              observer.disconnect();
              build();
            }
          });
          scale._observer = observer;
          observer.observe(scale);
        } else {
          build();
        }
      }
      if (scale._card) this._trackPreview(scale._card);
      return scale;
    }

    _trackPreview(card) {
      if (this._previews.indexOf(card) === -1) this._previews.push(card);
    }

    // Cache borné : les plus anciennes miniatures qui ne sont plus affichées sont oubliées. À
    // appeler une fois l'écran dessiné : avant, celles qu'il montre ne sont pas encore affichées.
    _trimThumbs() {
      Array.from(this._thumbs.keys()).some((key) => {
        if (this._thumbs.size <= THUMB_CACHE_MAX) return true;
        const scale = this._thumbs.get(key);
        if (scale.isConnected) return false;
        if (scale._observer) scale._observer.disconnect();
        this._thumbs.delete(key);
        return false;
      });
    }

    _select(name) {
      const next = Object.assign({}, this._config, { template: name });
      delete next.paste;
      const found = this._templates()[name];
      const tpl = found && normalizeTemplate(found.raw);
      if (tpl && this._config.variables) {
        // garde les variables encore utilisées par le nouveau template
        const given = listToObject(this._config.variables);
        const own = Object.keys(tpl.defaults).map((k) => "[[" + k + "]]");
        const used = usedVars([tpl.config, tpl.grid_options, tpl.defaults, own], [given]);
        const kept = {};
        Object.keys(given).forEach(function (k) {
          if (used.has(k)) kept[k] = given[k];
        });
        if (Object.keys(kept).length) next.variables = kept;
        else delete next.variables;
      }
      this._message = null;
      this._view = null;
      this._closeManage();
      this._changed(next);
      this._render();
    }

    _guessSelector(name, def) {
      const n = name.toLowerCase();
      if (typeof def === "boolean") return { boolean: {} };
      if (typeof def === "number") return { number: { mode: "box" } };
      if (isObject(def) || Array.isArray(def)) return { object: {} };
      if (typeof def === "string" && ENTITY_RE.test(def)) return { entity: {} };
      if (n === "entity" || /(^|_)entity($|_)/.test(n)) return { entity: {} };
      if (n === "icon" || /(^|_)icon($|_)/.test(n)) return { icon: {} };
      if (n === "area" || /(^|_)area($|_)/.test(n)) return { area: {} };
      return { text: {} };
    }

    _variablesForm(lang, tpl, schema) {
      const data = listToObject(this._config.variables);
      const fields = tpl.fields;
      if (!customElements.get("ha-form")) {
        const wrap = this._el("div");
        schema.forEach((s) => {
          const input = this._el("input", { class: "text" });
          input.value = hasVar(data, s.name) ? valueToText(data[s.name]) : "";
          input.addEventListener("change", () => this._setVariable(s.name, input.value));
          wrap.appendChild(this._el("label", { class: "lbl", text: s.name }));
          wrap.appendChild(input);
        });
        return wrap;
      }
      const form = document.createElement("ha-form");
      form.hass = this._hass;
      form.data = data;
      form.schema = schema;
      form.computeLabel = function (s) {
        const f = fields[s.name];
        return (isObject(f) && f.label) || s.name;
      };
      form.computeHelper = function (s) {
        const f = fields[s.name];
        if (isObject(f) && f.description) return f.description;
        return hasVar(tpl.defaults, s.name) ? tSub(lang, "defaultValue", { value: valueToText(tpl.defaults[s.name]) }) : "";
      };
      form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const value = Object.assign({}, ev.detail.value);
        const before = listToObject(this._config.variables);
        Object.keys(value).forEach(function (k) {
          // champ vidé : la variable reprend sa valeur par défaut ; déjà vide dans la carte (texte
          // masqué exprès), elle le reste
          const empty = value[k] === "" || value[k] === undefined || value[k] === null;
          if (empty && !(hasVar(before, k) && before[k] === value[k])) delete value[k];
        });
        const next = Object.assign({}, this._config);
        if (Object.keys(value).length) next.variables = value;
        else delete next.variables;
        form.data = value;
        this._changed(next);
      });
      return form;
    }

    _updateVariablesForm() {
      const form = this.shadowRoot.querySelector("ha-form");
      if (form) form.data = listToObject(this._config.variables);
    }

    _setVariable(name, value) {
      const vars = listToObject(this._config.variables);
      if (value === "") delete vars[name];
      else vars[name] = value;
      const next = Object.assign({}, this._config);
      if (Object.keys(vars).length) next.variables = vars;
      else delete next.variables;
      this._changed(next);
    }

    // --- Écriture des templates

    // successText : texte, ou fonction qui le donne une fois l'écriture faite. Résout le résultat
    // de promise.
    _run(promise, successText) {
      const lang = this._lang();
      this._setBusy(true);
      const done = () => {
        this._setBusy(false);
        // la corbeille et les utilisations ont pu changer, même après un échec
        this._trashRead = false;
        this._usage = null;
      };
      return trackWrite(
        Promise.resolve(promise).then(
          (result) => {
            done();
            this._notify(typeof successText === "function" ? successText() : successText, "ok");
            return result;
          },
          (err) => {
            done();
            this._notify(errorText(lang, err), "err");
            throw err;
          }
        ),
        this._session()
      );
    }

    // Vérifications avant une question (promise) : pas de double clic non plus
    _check(promise) {
      this._setBusy(true);
      const done = () => this._setBusy(false);
      promise.then(done, done);
      return promise;
    }

    // Écriture en cours : panneau et popup de gestion inactifs (pas de double clic)
    _setBusy(busy) {
      this._busy = busy;
      this.toggleAttribute("inert", busy);
      this.style.opacity = busy ? "0.6" : "";
      if (this._manage) this._manage.dialog.toggleAttribute("inert", busy);
    }

    // Écrit dans le stockage système (path, mutate, options : voir saveShared), puis retire de ce
    // dashboard les templates 1.x de retire { nom : nom dans la corbeille } : prioritaires, ils
    // masqueraient ceux qui viennent d'être écrits.
    _store(path, mutate, options, retire) {
      const hass = this._hass;
      const lovelace = this._lovelaceObj();
      const local = this._dashTemplates(path).local;
      const names = Object.keys(retire).filter(function (name) {
        return hasVar(local, name);
      });
      if (!names.length) return saveShared(hass, path, mutate, options);
      if (!isLovelace(lovelace)) return Promise.reject(new Error("dashboard unavailable"));
      return retry(hass, () => readDashboard(hass, lovelace.urlPath))
        .then(function (config) {
          // un autre onglet a pu les changer : ce sont ces versions que l'on retire
          const now = config ? ownTemplates(config) : local;
          const followed = config ? followOwn({ config: config, urlPath: lovelace.urlPath }) : [];
          if (options.followed) options.followed.push(...followed);
          options.own = now;
          options.trash = names
            .filter(function (name) {
              return hasVar(now, name);
            })
            .map(function (name) {
              return trashItem(path, retire[name], now[name], "modified");
            });
          return saveShared(hass, path, mutate, options);
        })
        .then(() => retry(hass, () => removeLocal(hass, lovelace, names, path)))
        .then(() => followMove(lovelace.urlPath, names, path));
    }

    // Templates propres à ce dashboard, pour une bibliothèque (voir localTemplates)
    _dashTemplates(path) {
      return localTemplates(this._dash(), libraryEntry(path));
    }

    // Template vu de ce dashboard (voir templateHome)
    _which(path, name, scope) {
      return { entry: libraryEntry(path), name: name, scope: scope, dashboard: this._dashboard() };
    }

    // Bibliothèque encore stockée dans un autre dashboard que celui-ci (1.x, option `library`)
    _isOtherStorage(path) {
      return isOldLibrary(path) && !isDashboard(path, this._dashboard());
    }

    // Écrit le brouillon dans le stockage système, en retirant l'ancienne version si le nom a
    // changé ou si elle était dans l'ancien stockage local. Un template decluttering-card n'est
    // jamais retiré de son dashboard. Tout est vérifié sur les templates relus juste avant :
    // - template changé ailleurs entre-temps : les deux modifications sont réunies (rebaseDraft),
    //   ou la question est posée ;
    // - nom déjà pris : question avant de remplacer un autre template, erreur pour un nouveau.
    _writeDraft(ed) {
      return this._settle(ed).then(() => this._writeSettled(ed));
    }

    _writeSettled(ed) {
      const lang = this._lang();
      const path = ed.path;
      const orig = ed.originalName;
      const dash = this._dashTemplates(path);
      const masked = maskedTemplates(path);
      const tries = (ed.tries = ed.tries || newTries());
      const options = { always: !!ed.always, ids: tries.ids, followed: tries.followed };
      const keepsName = !!orig && ed.name === orig;
      // question à poser avant d'écrire ; refusée, elle devient l'erreur affichée
      const question = function (key, name, current) {
        return Object.assign(readableError(t(lang, "notSaved")), { question: key, name: name, current: current });
      };
      const mutate = (lib, written) => {
        options.renames = [];
        options.rebase = {};
        const seen = function (name) {
          return versionSeen(tries, name, ownValue(lib, name));
        };
        // template 1.x qu'une autre page vient de mettre ici ; le dashboard l'a peut-être encore. Renommé des deux côtés :
        // ses cartes ont l'un ou l'autre nom, les deux doivent exister
        const isOwn = ed.originScope === SCOPE_LOCAL && !ed.elsewhere;
        const newName = isOwn && movedName(this._dashboard(), path, orig, options.followed);
        const moved = newName && hasVar(lib, newName) && (keepsName || newName === orig) ? newName : null;
        // template 1.x ou decluttering-card déplacé ici depuis qu'on l'a ouvert : c'est celui-là (elsewhere :
        // on le déplace dans une autre bibliothèque, où le même nom est celui d'un autre)
        const isHere = !!orig && (ed.originScope === SCOPE_SHARED || !!moved || (!ed.elsewhere && !hasVar(options.own || dash.local, orig)));
        // renommé par une autre page depuis : c'est lui que l'on change
        const from = moved || (isHere && keepsName && !hasVar(lib, orig) && newNameOf(ed, lib, this._dashboard())) || orig;
        if (keepsName) ed.name = from;
        const shared = isHere && (ed.originScope === SCOPE_SHARED || seen(from) !== undefined);
        // créé au premier essai, puis changé ailleurs : c'est toujours lui
        const created = orig || !written ? null : Object.keys(tries.versions).find((n) => hasVar(lib, n) && tries.versions[n].sent.indexOf(JSON.stringify(draftToRaw(ed))) !== -1);
        if (created) {
          ed.name = created;
          return;
        }
        if (ed.autoName) {
          const taken = Object.assign({}, ed.originals, masked, dash.legacy, dash.local);
          Object.keys(lib).forEach(function (name) {
            if (seen(name) !== undefined) taken[name] = true;
          });
          ed.name = uniqueName(plainName(ed.autoName), taken);
        }
        const name = ed.name;
        if (name !== from && hasVar(masked, name)) throw new Error(tSub(lang, "nameTaken", { name: name }));
        let raw;
        if (shared) {
          const stored = ownValue(lib, from);
          const unchanged = sameConfig(stored, ed.source);
          const current = unchanged ? stored : seen(from);
          const first = written && name === from && !unchanged && current === stored ? ownValue(tries.versions, from) : null;
          if (first) {
            // écrit au premier essai, puis changé ailleurs : ne pas refaire la même modification
            const same = rebaseDraft(ed, first.before);
            if (same && first.sent.indexOf(JSON.stringify(same)) !== -1) return;
          }
          raw = first ? null : rebaseDraft(ed, current);
          if (!raw) throw question("confirmConflict", from, current);
          // jamais sur un autre template, dont on prend le nom
          if (name === from || seen(name) === undefined) options.rebase[name] = (now) => rebaseDraft(ed, now);
        } else {
          raw = draftToRaw(ed);
        }

        const others = shared && name === from ? [] : [seen(name)];
        if (name !== from) others.push(ownValue(dash.local, name), ownValue(dash.legacy, name));
        const other = others.find(function (x) {
          const accepted = (ed.replaces || []).some(function (r) {
            return sameConfig(r, x);
          });
          return x !== undefined && !accepted && !sameConfig(x, raw);
        });
        if (other !== undefined) throw orig ? question("confirmOverwrite", name, other) : new Error(tSub(lang, "nameTaken", { name: name }));

        const names = shared && name !== from ? [from, name] : [name];
        const before = names.map(seen);
        if (names.length > 1) {
          // modifié en même temps : la version précédente va dans la corbeille, sous le nouveau nom
          options.renamed = hasVar(lib, from) ? [trashItem(path, name, lib[from], "modified")] : [];
          delete lib[from];
        }
        if (orig && name !== from) {
          // les templates qui contiennent celui-ci suivent, si l'ancien nom n'est plus celui d'un
          // template (original decluttering-card, ou autre template du stockage système)
          ed.nested = shared || (ed.originScope === SCOPE_LOCAL && !hasVar(lib, orig));
          const rename = { path: path, from: from, to: name };
          const followers = Object.keys(lib).filter(function (k) {
            return ed.nested && renameTemplateRefs(lib[k], rename) && k !== name; // celui que l'on remplace
          });
          options.noTrash = [from].concat(followers);
          followers.forEach((k) => (options.rebase[k] = (stored) => renamedCopy(stored, rename)));
          if (shared) options.renames.push({ from: from, to: name });
        }
        // les autres pages suivent (voir followOthers)
        if (isOwn && !shared) options.renames.push({ from: orig, to: name, dashboard: this._dashboard() });
        lib[name] = raw;
        names.forEach(function (n, i) {
          const sent = hasVar(tries.versions, n) ? tries.versions[n].sent : [];
          tries.versions[n] = { before: before[i], sent: sent.concat([JSON.stringify(lib[n])]) };
        });
      };
      const retire = ed.name ? { [ed.name]: ed.name } : {};
      if (ed.originScope === SCOPE_LOCAL) retire[orig] = ed.name;
      return this._store(path, mutate, options, retire).then(
        () => {
          // original decluttering-card copié : ne plus le proposer
          if (ed.originScope === SCOPE_LEGACY && path === SHARED_DASHBOARD && hasVar(dash.legacy, orig)) this._noteDeclCopied([{ name: orig, raw: dash.legacy[orig] }]);
          ed.originalName = ed.name;
          ed.originScope = SCOPE_SHARED;
        },
        (err) => {
          if (keepsName) ed.name = ed.originalName; // un nouvel essai cherche de nouveau son nom actuel
          if (!err || !err.question) throw err;
          const replaced = err.question === "confirmOverwrite" && err.current !== ownValue(dash.legacy, err.name);
          const text = tSub(lang, err.question, { name: err.name }) + (replaced ? "\n\n" + t(lang, "goesToTrash") : "");
          if (!window.confirm(text)) throw err;
          if (err.question === "confirmConflict") Object.assign(ed, { source: err.current, redo: null });
          else ed.replaces = (ed.replaces || []).concat([err.current]);
          ed.always = true; // version remplacée gardée, même si une autre l'a été il y a peu
          return this._writeDraft(ed);
        }
      );
    }

    // Avant la première écriture. Template 1.x de ce dashboard : il va dans le stockage système ou
    // reste ici (_homeOf). Nouveau nom : voir _confirmShadow ; automatique, il évite ceux des
    // originaux decluttering-card de tous les dashboards.
    _settle(ed) {
      const local = ed.originScope === SCOPE_LOCAL && !ed.settled;
      return (local ? this._homeOf(ed.originalName, ed.path) : Promise.resolve(null))
        .then((home) => {
          ed.settled = true;
          if (home) Object.assign(ed, { path: home.path, originScope: SCOPE_SHARED });
          if (ed.autoName) return this._originalNames().then((names) => (ed.originals = names));
          const refused = ed.name !== ed.originalName && hasVar(maskedTemplates(ed.path), ed.name); // voir _writeSettled
          return refused || ed.confirmed === ed.name ? null : this._confirmShadow(ed.path, { [ed.name]: draftToRaw(ed) });
        })
        .then(() => {
          // variable qui ne sert plus dans le template : une carte la cite-t-elle encore ? (voir citingValues)
          const isDropped = this._goneVars(ed, Object.keys(ed.defaults)).length > 0;
          return isDropped ? countAllTemplateUsages(this._hass).catch(function () {}) : null;
        })
        .then(function () {
          ed.confirmed = ed.name;
        });
    }

    // Noms des templates decluttering-card de tous les dashboards : { nom : true }. Ils sont relus si
    // l'inventaire de l'ouverture n'a pas été fait (« Ne plus demander », éditeur détaché) ou est
    // incomplet.
    _originalNames() {
      const scan = this._decl && !this._decl.unread ? Promise.resolve(this._decl) : null;
      const read = scan
        ? scan.then((found) => found.templates.map((item) => item.name))
        : countAllTemplateUsages(this._hass).then(
            (usage) => Object.values(usage.dashboards).flatMap((dash) => Object.keys(listToObject(dash.config[LEGACY_KEY]))),
            () => []
          );
      return read.then((names) => Object.fromEntries(names.map((name) => [name, true])));
    }

    // Templates { nom : contenu } à créer dans cette bibliothèque. Des cartes affichent peut-être un
    // autre template de ce nom, dont celui-ci prendrait la place (shadowedOn) : demande alors
    // confirmation ; refusée, la promesse est rejetée.
    _confirmShadow(path, templates) {
      const lang = this._lang();
      const created = Object.keys(templates).filter((name) => !hasVar(libraryEntry(path).templates, name));
      if (!created.length) return Promise.resolve();
      return this._originalNames().then((originals) => {
        const names = created.filter((name) => isOldLibrary(path) || hasVar(originals, name));
        if (!names.length) return null;
        return countAllTemplateUsages(this._hass).then(
          (usage) => {
            const dashboards = new Set();
            const changed = names.filter((name) => {
              const others = shadowedOn(usage, path, name, templates[name], this._dashboard());
              others.forEach((dash) => dashboards.add(dashboardName(this._hass, dash.urlPath, dash.title)));
              return others.length > 0;
            });
            if (!changed.length) return;
            const text = tSub(lang, "confirmShadow", { names: changed.join(", "), dashboards: Array.from(dashboards).join(", ") });
            if (!window.confirm(text)) throw readableError(t(lang, "notSaved"));
          },
          function () {} // dashboards illisibles : rien à comparer
        );
      });
    }

    // Template 1.x de ce dashboard, qui irait dans la bibliothèque library. Il doit rester ici si
    // des cartes ou des templates l'utilisent avec « library: <ce dashboard> » (ils ne le
    // trouveraient plus), ou si cette bibliothèque est un autre dashboard (il pourrait y prendre la
    // place d'un autre). Résout alors { path, sure }, sinon null. Dans le doute (sure = false : un
    // dashboard illisible l'utilise peut-être), il reste aussi.
    _homeOf(name, library) {
      const hass = this._hass;
      const path = this._dashboard();
      if (!path) return Promise.resolve(null);
      const id = templateId(path, name);
      const home = function (sure) {
        return freshLibrary(hass, path).then(function (entry) {
          return entry.legacy && hasVar(entry.templates, name) ? { path: path, sure: sure } : null;
        });
      };
      if (this._isOtherStorage(library)) return home(true);
      return countAllTemplateUsages(hass).then(
        (usage) => {
          if (usage.byId[id] || nestedUses(this._entry(), usage.libraries)[id]) return home(true);
          return usage.unread ? home(false) : null;
        },
        function (e) {
          if (isConnectionLost(e)) throw e;
          return home(false);
        }
      );
    }

    // Parmi ces noms, ceux des templates 1.x de ce dashboard qui doivent y rester (_homeOf)
    _staying(path, names) {
      const local = this._dashTemplates(path).local;
      const own = names.filter(function (name) {
        return hasVar(local, name);
      });
      return Promise.all(own.map((name) => this._homeOf(name, path))).then(function (homes) {
        return own.filter(function (_, i) {
          return !!homes[i];
        });
      });
    }

    // Écrit des templates entiers, { nom : contenu } (import, restauration). renamed : ceux qui ne
    // gardent pas leur nom, déjà pris. Les autres vont dans ce dashboard s'ils y remplacent un
    // template 1.x qui doit y rester (here : voir _staying), sinon dans le stockage système.
    _putTemplates(path, templates, here, renamed, options) {
      const lang = this._lang();
      const keeps = function (name) {
        return renamed.indexOf(name) === -1;
      };
      const own = here.filter(keeps);
      const others = Object.keys(templates).filter(function (name) {
        return own.indexOf(name) === -1;
      });
      const created = {};
      const retire = {};
      others.filter(keeps).forEach(function (name) {
        created[name] = templates[name];
        retire[name] = name;
      });
      const existing = Object.assign({}, maskedTemplates(path), this._templates());
      const targets = Object.create(null);
      const write = function (names, originals) {
        return function (lib) {
          const taken = Object.assign({}, originals, existing, lib);
          names.forEach(function (name) {
            targets[name] = keeps(name) ? name : uniqueName(name + "_import", taken);
            taken[targets[name]] = true;
          });
          names.forEach(function (name) {
            const raw = clone(templates[name]);
            // ceux qui en contiennent un autre suivent son nouveau nom
            walkConfig(raw, function (node) {
              if (isTemplateCard(node) && (node.library || SHARED_DASHBOARD) === path) node.template = targets[node.template] || node.template;
            });
            lib[targets[name]] = raw;
          });
        };
      };
      const toDashboard = () => {
        return saveShared(this._hass, this._dashboard(), write(own), Object.assign({}, options)).catch(function (e) {
          if (!others.length) throw e;
          throw readableError(tSub(lang, "importPartly", { count: others.length, names: own.join(", "), message: errorMessage(e) }));
        });
      };
      return this._confirmShadow(path, created)
        .then(() => (renamed.length ? this._originalNames() : null))
        .then((originals) => (others.length ? this._store(path, write(others, originals), Object.assign({}, options), retire) : null))
        .then(() => (own.length ? toDashboard() : null));
    }

    // Brouillon d'un template (voir _templateByName) ; ses variables sans défaut prennent la
    // valeur de cette carte
    _draft(current) {
      return draftFromTemplate(current.name, current.found, current.given, current.path);
    }

    // « Déplacer vers le stockage système »
    _move(name) {
      const lang = this._lang();
      const current = this._templateByName(name);
      if (!current) return;
      this._manageEdit = null;
      const ed = this._draft(current);
      if (this._isOtherStorage(ed.path)) Object.assign(ed, { path: SHARED_DASHBOARD, elsewhere: true });
      const stays = current.found.scope === SCOPE_LOCAL ? this._homeOf(name, ed.path) : Promise.resolve(null);
      const moved = stays.then((home) => {
        if (home) throw readableError(tSub(lang, home.sure ? "notMoved" : "notMovedUnread", { path: home.path }));
        return this._writeDraft(ed);
      });
      this._run(moved, t(lang, "saved")).catch(function () {});
    }

    // --- Actions de l'aperçu (boutons à droite)

    _previewAction(action, payload) {
      const lang = this._lang();
      const index = payload && typeof payload.index === "number" ? payload.index : 0;
      if (this._busy) return; // écriture en cours : ignorer le double clic
      if (this._currentView() === VIEW_PICK && action !== "copy") return; // boutons masqués (_syncTools)
      if (!isAdmin(this._hass) && action !== "copy") {
        this._notify(t(lang, "adminOnly"), "err");
        return;
      }
      const list = ["edit", "delete", "duplicate", "cut", "pasteAfter", "move"].indexOf(action) === -1 ? null : this._listVariable();
      if (list) {
        this._notify(tSub(lang, "cardIsVariable", { name: list }), "err");
        return;
      }
      if (action === "add") this._addCard();
      else if (action === "paste") this._savePaste();
      else if (action === "edit") this._editCard(index);
      else if (action === "delete") this._removeCard(index);
      else if (action === "duplicate") this._duplicateCard(index);
      else if (action === "copy") this._copyCard(index);
      else if (action === "cut") this._cutCard(index);
      else if (action === "pasteAfter") this._pasteCard(index);
      else if (action === "move") this._moveCard(index, payload.to);
      else if (action === "importSection") this._chooseSection();
    }

    // Variable qui donne toutes les cartes du template (cards: "[[liste]]") ; null sinon
    _listVariable() {
      const target = this._target();
      const card = target && target.draft().card;
      const list = isObject(card) && isStack({ type: card.type, cards: [] }) ? card.cards : null;
      const found = typeof list === "string" && list.match(EXACT_VAR_RE);
      return found ? found[1] : null;
    }

    _dialogFailed(result) {
      if (result && result.ok) return;
      const message = tSub(this._lang(), "dialogUnavailable", { reason: (result && result.reason) || "?" });
      console.warn("[declutter-plus] " + message);
      if (this.isConnected) showToast(message); // sur mobile, le panneau peut être hors écran
      this._notify(message, "err");
    }

    // Modification faite depuis l'aperçu sur le template à modifier (voir _target), ou qui crée
    // celui de cette carte (change : voir changeDraft)
    _modify(target, change, successText) {
      const ed = target && changeDraft(target.draft(), change);
      if (!ed) return;
      this._run(this._writeTarget(target, ed), successText)
        .then(() => {
          if (target.current) return;
          this._session().pasted = null;
          this._linkTo(ed.name);
        })
        .catch(function () {});
    }

    // Écriture (written : brouillon écrit) demandée par un éditeur de carte de HA, qui affiche
    // l'erreur et reste ouvert (opts : voir openNativeCardDialog). Résout la nouvelle config de la
    // carte Declutter Plus, complétée par finish.
    _saveFrom(written, opts, finish) {
      return written.then(
        function (ed) {
          const config = Object.assign({}, opts.ownConfig, { template: ed.name });
          delete config.paste;
          finish(config);
          return config;
        },
        (err) => {
          throw new Error(errorText(this._lang(), err));
        }
      );
    }

    // Ajoute une carte à la fin du template affiché ou en cours de création, ou en crée un.
    // Brouillon neuf à chaque essai de l'éditeur : un enregistrement raté puis réessayé
    // ajouterait sinon la carte deux fois.
    _addCard() {
      const shown = this._target();
      const target = shown && shown.draft().kind === "card" ? shown : null;
      const path = this._path();
      const tries = newTries();
      const opts = {
        hass: this._hass,
        mode: "add",
        ownConfig: Object.assign({ type: "custom:" + CARD_TAG }, this._config),
        source: this._source,
        target: target
      };
      opts.onSave = (card) => {
        const ed = target ? changeDraft(target.draft(), addCards([card])) : draftFromCard(card, card.type, path);
        ed.tries = ed.tries || tries;
        return this._saveFrom(this._writeTarget(target, ed), opts, function (config) {
          if (!target || !target.current) delete config.variables;
        });
      };
      openNativeCardDialog(opts).then(this._dialogFailed.bind(this));
    }

    _editCard(index) {
      const lang = this._lang();
      const target = this._target();
      if (!target) return;
      const shown = target.draft();
      if (shown.kind !== "card") {
        this._notify(tSub(lang, "nonCardHelp", { kind: shown.kind }), "err");
        return;
      }
      if (!draftCards(shown)[index]) index = 0;
      const variable = String(draftCards(shown)[index]).match(EXACT_VAR_RE);
      if (variable) {
        // toute la carte est la valeur d'une variable : rien à ouvrir dans l'éditeur de cartes
        this._notify(tSub(lang, "cardIsVariable", { name: variable[1] }), "err");
        return;
      }
      const tries = newTries();
      const opts = {
        hass: this._hass,
        mode: "edit",
        card: cardToEdit(shown, index),
        ownConfig: Object.assign({ type: "custom:" + CARD_TAG }, this._config),
        source: this._source,
        target: target
      };
      opts.onSave = (card) => {
        const given = target.current ? target.current.given : {};
        const answers = {};
        const everywhere = function (name) {
          if (!hasVar(answers, name)) answers[name] = window.confirm(tSub(lang, "confirmSharedVar", { name: name }));
          return answers[name];
        };
        let own; // valeurs de cette carte, pour les variables sans défaut
        let notices;
        let removed;
        const ed = changeDraft(target.draft(), function (draft, place) {
          const at = place(index);
          if (at === -1) return false;
          const lost = replaceDraftCard(draft, at, card);
          const values = updateVarValues(draft, everywhere);
          const kept = Object.keys(values).filter(function (name) {
            return hasVar(draft.defaults, name) && hasVar(given, name);
          });
          own = {};
          Object.keys(values).forEach(function (name) {
            if (!hasVar(draft.defaults, name)) own[name] = values[name];
          });
          notices = [];
          removed = lost;
          if (kept.length) notices.push(tSub(lang, "ownValueKept", { names: kept.join(", ") }));
          return true;
        });
        ed.tries = ed.tries || tries;
        return this._saveFrom(this._writeTarget(target, ed), opts, (config) => {
          if (!target.current) delete config.variables;
          if (Object.keys(own).length) config.variables = Object.assign({}, given, own);
          const gone = this._goneVars(ed, removed);
          if (gone.length) notices.unshift(tSub(lang, "varsRemoved", { names: gone.join(", ") }));
          // après le message « Enregistré » de HA, qui le remplacerait
          if (notices.length) setTimeout(showToast, NOTICE_DELAY_MS, notices.join(" "));
        });
      };
      openNativeCardDialog(opts).then(this._dialogFailed.bind(this));
    }

    // « Enregistrer comme template » : crée celui de la carte collée, telle quelle
    _savePaste() {
      this._modify(this._target(), addCards([]), t(this._lang(), "saved"));
    }

    // Parmi ces variables d'un brouillon, celles qui ne servent plus : une autre carte en cite peut-être une
    _goneVars(ed, names) {
      return names.filter((name) => !hasVar(listToObject(draftToRaw(ed).default), name));
    }

    // Message de confirmation : type Declutter Plus, stockage et utilisations, puis note() une fois celles-ci connues
    _confirmTemplate(key, current, note) {
      const lang = this._lang();
      const scope = current.found.scope;
      const where = t(lang, scope === SCOPE_SHARED ? "whereShared" : "whereLocal");
      return this._check(describeUsage(this._hass, lang, this._which(current.path, current.name, scope))).then(function (usage) {
        const more = note ? note() : "";
        return window.confirm(tSub(lang, key, { name: current.name, where: where, usage: usage }) + (more ? "\n\n" + more : ""));
      });
    }

    // La dernière carte d'un template ne se retire pas : c'est le template qu'on supprime.
    _removeCard(index) {
      const lang = this._lang();
      const target = this._target();
      const current = target && target.current;
      const count = current ? draftCards(target.draft()).length : 0;
      if (count <= 1) {
        this._deleteTemplate();
        return;
      }
      if (index >= count) return;
      // variables qui ne servaient qu'à cette carte : nommées avant, et après
      let lost;
      const remove = (ed, place) => (lost = removeDraftCard(ed, place(index)));
      const note = function () {
        remove(target.draft(), (i) => i);
        return lost.length ? tSub(lang, "varsLeaving", { names: lost.join(", ") }) : "";
      };
      this._confirmTemplate("confirmRemoveCard", current, note).then((ok) => {
        if (!ok) return;
        this._modify(target, remove, () => [t(lang, "saved")].concat(lost.length ? tSub(lang, "varsRemoved", { names: lost.join(", ") }) : []).join(" "));
      });
    }

    _chooseSection() {
      const lang = this._lang();
      const dash = this._dash();
      const sections = listDashboardSections(dash && dash.config, lang);
      const { root, close } = openPopup(document.body, "min(520px,94vw)");
      const style = document.createElement("style");
      style.textContent =
        ".wrap{padding:20px}h2{margin:0 0 4px;font-size:20px;font-weight:500}p{margin:0 0 16px;font-size:13px;color:var(--secondary-text-color)}" +
        "button.item{display:flex;justify-content:space-between;gap:12px;width:100%;text-align:left;font:inherit;font-size:14px;padding:12px 14px;" +
        "margin-bottom:8px;border-radius:12px;border:1px solid var(--divider-color);background:transparent;color:inherit;cursor:pointer}" +
        "button.item:hover{border-color:var(--primary-color)}button.item span{color:var(--secondary-text-color);white-space:nowrap}" +
        ".foot{display:flex;justify-content:flex-end}button.close{font:inherit;border:none;background:none;color:var(--primary-color);cursor:pointer;padding:8px}";
      root.appendChild(style);
      const wrap = this._el("div", { class: "wrap" }, [
        this._el("h2", { text: t(lang, "importTitle") }),
        this._el("p", { text: sections.length ? t(lang, "importHelp") : t(lang, "importEmpty") })
      ]);
      sections.forEach((section) => {
        const item = this._el("button", { class: "item", type: "button" }, [
          section.label,
          this._el("span", { text: tSub(lang, "importCount", { count: section.cards.length }) })
        ]);
        item.addEventListener("click", () => {
          close();
          this._importCards(section);
        });
        wrap.appendChild(item);
      });
      const closeBtn = this._el("button", { class: "close", type: "button", text: haLabel(this._hass, "ui.common.close", lang, "close") });
      closeBtn.addEventListener("click", close);
      wrap.appendChild(this._el("div", { class: "foot" }, [closeBtn]));
      root.appendChild(wrap);
    }

    // Copie les cartes d'une section dans le template affiché ou en cours de création, ou en
    // crée un. Une section se copie en grille, cartes telles quelles (taille, visibilité).
    _importCards(section) {
      const lang = this._lang();
      const cards = section.cards.map(clone);
      let target = this._target();
      if (!target || target.draft().kind !== "card") {
        const title = String(section.title).toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "section";
        const path = this._path();
        target = { draft: () => draftFromCard({ type: GRID_TYPE, cards: [] }, title, path) };
      }
      const skipped = section.skipped ? " " + tSub(lang, "importedSkipped", { count: section.skipped }) : "";
      this._modify(target, addCards(cards), tSub(lang, "imported", { count: cards.length }) + skipped);
    }

    _moveCard(from, to) {
      if (typeof to !== "number") return;
      this._modify(this._target(), (ed, place) => moveDraftCard(ed, place(from), place(to)), null);
    }

    _duplicateCard(index) {
      this._modify(this._target(), (ed, place) => duplicateDraftCard(ed, place(index)), t(this._lang(), "saved"));
    }

    _deleteTemplate() {
      if (this._config.paste && !this._current()) {
        // carte collée, pas encore dans un template : elle est retirée, la création continue
        const creation = this._creation();
        if (creation) creation.paste = null;
        const next = Object.assign({}, this._config, creation ? {} : { template: "" });
        delete next.paste;
        this._changed(next);
        this._render();
        return;
      }
      const current = this._current();
      if (!current) return;
      if (current.found.scope === SCOPE_LEGACY) {
        this._notify(t(this._lang(), "declNotDeleted"), "err");
        return;
      }
      this._confirmDelete(current);
    }

    _deleteByName(name) {
      const found = this._templates()[name]; // peut-être illisible
      if (found && found.scope !== SCOPE_LEGACY) this._confirmDelete({ name: name, found: found, path: this._path() });
    }

    _confirmDelete(current) {
      const hidden = current.found.scope === SCOPE_LOCAL && hasVar(libraryEntry(current.path).templates, current.name);
      this._confirmTemplate(hidden ? "confirmDeleteOwn" : "confirmDelete", current).then((ok) => {
        if (ok) this._doDeleteTemplate(current);
      });
    }

    // Supprime le template affiché, et lui seul : celui de ce dashboard (1.x) ou celui du
    // stockage système. Il passe d'abord par la corbeille.
    _doDeleteTemplate(current) {
      const { name, path } = current;
      const hass = this._hass;
      const lovelace = this._lovelaceObj();
      const dashboard = this._dashboard();
      const removeOwn = function () {
        return readDashboard(hass, lovelace.urlPath)
          .then(function (config) {
            // un autre onglet a pu le changer, ou l'avoir déjà retiré
            const raw = ownValue(ownTemplates(config || lovelace.config), name);
            return addToTrash(hass, raw === undefined ? [] : [Object.assign(trashItem(path, name, raw, "deleted"), { dashboard: dashboard })]);
          })
          .then(function () {
            return removeLocal(hass, lovelace, [name]);
          });
      };
      let chain;
      if (current.found.scope === SCOPE_LOCAL) {
        chain = isLovelace(lovelace) ? retry(hass, removeOwn) : Promise.reject(new Error("dashboard unavailable"));
      } else {
        chain = saveShared(hass, path, function (lib) {
          delete lib[name];
        });
      }
      this._run(chain, t(this._lang(), "deleted"))
        .then(() => {
          if (this._manageOpen === name) this._manageOpen = null;
          // un autre template de ce nom peut rester (stockage système, decluttering-card)
          if (this._config.template === name && this._path() === path && !this._templateByName(name)) {
            const { variables } = this._config;
            const root = dialogConfig();
            const next = Object.assign({}, this._config, { template: "" });
            delete next.variables;
            const given = Object.assign({ template: name }, variables ? { variables: variables } : null);
            this._session().detached = { at: root && findCardPath(root, this._source), card: next, path: path, given: given };
            this._changed(next);
          }
          this._render();
        })
        .catch(function () {});
    }

    // Template restauré : la carte qui l'a perdu quand il a été supprimé d'ici le retrouve avec ses valeurs. Dans une
    // pile, ce n'est pas forcément celle de l'onglet ouvert.
    _reattach(name) {
      const { detached } = this._session();
      if (!detached || detached.given.template !== name || detached.path !== this._path() || !this._templateByName(name)) return;
      const root = dialogConfig();
      const own = root && findCardPath(root, this._source);
      const isEmpty = (card) => isObject(card) && isTemplateCard(card) && !card.template && !card.paste;
      const at = own ? [detached.at, findConfigPath(root, detached.card)].find((x) => !!x && isEmpty(getPath(root, x))) : null;
      if (own ? !at : !isEmpty(this._config)) return;
      this._session().detached = null;
      if (!own || samePath(at, own)) this._changed(Object.assign({}, this._config, detached.given));
      else changeDialogConfig((config) => withPath(config, at, Object.assign({}, getPath(config, at), detached.given)));
    }

    // Résout false s'il n'y a pas de carte à copier.
    _copyCard(index) {
      const lang = this._lang();
      const current = this._current();
      let card = null;
      if (current) {
        const shown = renderTemplate(normalizeTemplate(current.found.raw), listToObject(this._config.variables));
        card = shown.config;
        if (isStack(card)) card = card.cards[index] || card;
        else if (shown.grid_options) card = Object.assign({}, card, { grid_options: shown.grid_options }); // sa taille est celle du template
      } else if (this._config.paste) {
        card = this._config.paste;
      }
      if (!card) return Promise.resolve(false);
      return copyToHaClipboard(this._hass, cleanCard(card)).then((native) => {
        this._notify(t(lang, native ? "copied" : "copiedReload"), "ok");
        return true;
      });
    }

    // Couper : copie, puis retrait du template avec confirmation
    _cutCard(index) {
      this._copyCard(index).then((copied) => {
        if (copied) this._removeCard(index);
      });
    }

    // Coller (HA 2026.11 et plus) : la carte copiée est ajoutée après celle-ci
    _pasteCard(index) {
      const lang = this._lang();
      const card = readHaClipboard();
      if (!card) {
        this._notify(t(lang, "pasteEmpty"), "err");
        return;
      }
      const paste = function (ed, place) {
        const at = place(index);
        if (at === -1) appendDraftCard(ed, card);
        else insertDraftCard(ed, at + 1, card);
        return true;
      };
      this._modify(this._target(), paste, t(lang, "saved"));
    }
  }

  // ---------------------------------------------------------------------------
  // Enregistrement

  function define(tag, cls) {
    if (!customElements.get(tag)) customElements.define(tag, cls);
  }

  // ressource déclarée deux fois : les éléments du premier fichier chargé restent en place
  if (customElements.get(CARD_TAG)) {
    console.warn("[declutter-plus] loaded twice (now v" + VERSION + ", build " + BUILD + "): keep only one resource for this file in the dashboard resources.");
  }

  define(CARD_TAG, DeclutterPlusCard);
  define(PASTE_TAG, DeclutterPlusPasteCard);
  define(ELEMENT_TAG, DeclutterPlusElement);
  define(ROW_TAG, DeclutterPlusRow);
  define(GRID_TAG, DeclutterPlusGrid);
  define(EDITOR_TAG, DeclutterPlusCardEditor);

  // Une entité convient-elle à un sélecteur d'entité ? Filtres de HA : un seul suffit, mais en
  // entier.
  function acceptsEntity(hass, entityId, selector) {
    const spec = isObject(selector) ? selector : {};
    const state = (hass.states || {})[entityId];
    const facts = {
      domain: entityId.split(".")[0],
      device_class: state && state.attributes && state.attributes.device_class,
      integration: ((hass.entities || {})[entityId] || {}).platform
    };
    const keys = Object.keys(facts);
    // filtres écrits directement dans le sélecteur (ancien format)
    const own = keys.some(function (key) {
      return spec[key] !== undefined;
    });
    const filters = [].concat(spec.filter || [], own ? spec : []).filter(isObject);
    const listed = function (list, fallback) {
      return Array.isArray(list) ? list.indexOf(entityId) !== -1 : fallback;
    };
    if (!listed(spec.include_entities, true) || listed(spec.exclude_entities, false)) return false;
    return (
      !filters.length ||
      filters.some(function (filter) {
        return keys.every(function (key) {
          return filter[key] === undefined || [].concat(filter[key]).indexOf(facts[key]) !== -1;
        });
      })
    );
  }

  // Suggestion de template dans le sélecteur de cartes (HA 2026.6+)
  function entitySuggestion(hass, entityId) {
    const entry = libraries[SHARED_DASHBOARD];
    if (!entry || !entry.loaded) {
      loadLibrary(hass, SHARED_DASHBOARD);
      return null;
    }
    const templates = allTemplates(entry, findLovelace(null));
    const names = Object.keys(templates).sort();
    for (let i = 0; i < names.length; i++) {
      const tpl = normalizeTemplate(templates[names[i]].raw);
      if (!tpl || tpl.kind !== "card") continue;
      const fieldNames = Object.keys(tpl.fields);
      for (let j = 0; j < fieldNames.length; j++) {
        const sel = isObject(tpl.fields[fieldNames[j]]) && tpl.fields[fieldNames[j]].selector;
        if (!isObject(sel) || !("entity" in sel) || !acceptsEntity(hass, String(entityId), sel.entity)) continue;
        const several = isObject(sel.entity) && sel.entity.multiple;
        const variables = { [fieldNames[j]]: several ? [entityId] : entityId };
        return { label: names[i], config: { type: "custom:" + CARD_TAG, template: names[i], variables: variables } };
      }
    }
    return null;
  }

  // Une seule entrée par carte dans le sélecteur, même si le fichier est chargé deux fois
  function addToPicker(card) {
    window.customCards = window.customCards || [];
    const known = window.customCards.some(function (c) {
      return c && c.type === card.type;
    });
    if (!known) window.customCards.push(card);
  }

  const pickerLang = resolveLang(null);
  addToPicker({
    type: CARD_TAG,
    name: t(pickerLang, "cardName"),
    description: t(pickerLang, "cardDescription"),
    preview: false,
    documentationURL: "https://github.com/Flybrow/lovelace-declutter-plus",
    getEntitySuggestion: entitySuggestion
  });
  addToPicker({
    type: PASTE_TAG,
    name: t(pickerLang, "pasteName"),
    description: t(pickerLang, "pasteDescription"),
    preview: false,
    documentationURL: "https://github.com/Flybrow/lovelace-declutter-plus"
  });

  console.info("%c DECLUTTER-PLUS %c v" + VERSION + " (build " + BUILD + ") ", "color:#fff;background:#3f51b5;font-weight:700", "color:#3f51b5");
})();
