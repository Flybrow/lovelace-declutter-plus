/*
 * Declutter Plus — templates de cartes Lovelace réutilisables, stockés dans les
 * données système de Home Assistant (tous les dashboards), édités avec les popups
 * natives de Home Assistant. Compatible avec la syntaxe de decluttering-card.
 */
(function () {
  "use strict";

  const VERSION = "2.0.5";
  // repère de build, changé à chaque publication d'une même version (cache navigateur)
  const BUILD = "2026-12-25.1";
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
  const VAR_RE = /\[\[([A-Za-z0-9_-]+)\]\]/g;
  const EXACT_VAR_RE = /^\[\[([A-Za-z0-9_-]+)\]\]$/;
  const NAME_RE = /^[A-Za-z0-9_-]+$/;
  const ENTITY_RE = /^[a-z0-9_]+\.[a-z0-9_]+$/;
  const CLIPBOARD_KEY = "dashboardCardClipboard";
  const TEMPLATE_TYPES = ["custom:declutter-plus-card", "custom:declutter-plus-element", "custom:declutter-plus-row"];
  const MAX_VAR_PASSES = 10;
  const PREVIEW_LIMIT = 24;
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
  const FALLBACK_LANG = "en";

  const STRINGS = {
    en: {
      cardName: "Declutter Plus",
      cardDescription: "Reusable card templates, available on every dashboard and edited with Home Assistant's own card editors.",
      pasteName: "Declutter Plus: paste copied card",
      pasteDescription: "Turn the card you copied (card menu > Copy) into a reusable template.",
      templateNotFound: "Template not found: {name}",
      templatesUnavailable: "Declutter Plus templates cannot be read for now: {message}",
      templateLoop: "Template \"{name}\" contains itself: remove this card from the template.",
      kindMismatch: "Template \"{name}\" is a {kind} template.",
      addCard: "Add card",
      saveAsTemplate: "Save as template",
      importSection: "Import a section",
      importTitle: "Import the cards of a section",
      importHelp: "The cards are copied into the template; the original section is not changed.",
      importEmpty: "No section with cards on this dashboard.",
      importCount: "{count} card(s)",
      imported: "{count} card(s) imported.",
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
      usedBy: "used by {count} card(s)",
      usageLoading: "counting uses…",
      usageFailed: "uses unknown",
      usagePartial: "{count} dashboard(s) could not be read.",
      edit: "Edit",
      remove: "Delete",
      useInCard: "Use in this card",
      templateLabel: "Template",
      editHint: "Edit the cards of this template in the preview on the right: changes apply wherever it is used.",
      noVariablesCard: "This template has no variables. Add some from \"Manage templates\".",
      changeTemplate: "Change template",
      confirmRename: "Rename template \"{old}\" to \"{name}\"? {usage}\nThe Declutter Plus cards using it are updated to the new name on every dashboard.",
      legacyFound: "{count} shared template(s) are still in the old storage dashboard (Declutter Plus 1.x). They keep working there.",
      legacyCopyHelp: "You can move them to Home Assistant's system data, the new storage: usable on every dashboard, updated live, included in backups. Once the copy is checked, the old storage dashboard is deleted.",
      legacyCopy: "Move to the new storage",
      moveToSystem: "Move to the system storage",
      localTemplateHelp: "This template is still stored in this dashboard (older storage). Move it to the system storage to use it on every dashboard; it will be removed from this dashboard. Editing it moves it too.",
      legacyTemplateHelp: "This template comes from decluttering-card. Moving it copies it to the system storage; the decluttering-card original is not changed.",
      legacyNotDeleted: "Templates copied to the new storage: {count}. Nothing was removed from the dashboard \"{path}\": the copy could not be checked or the dashboard could not be changed (YAML mode?). Its 1.x templates are kept under the declutter_plus_templates key; delete the dashboard only if it is the old Declutter Plus storage dashboard.",
      legacyCopied: "Templates moved to the new storage: {count}. The copy was checked and the old storage dashboard has been deleted.",
      legacyCleaned: "Templates moved to the new storage: {count}. The copy was checked and the templates were removed from the dashboard \"{path}\"; its views were kept.",
      legacyAlready: "These templates have already been moved, from another tab or by another administrator. Nothing was changed.",
      declFound: "{count} decluttering-card template(s) found in {dashboards} dashboard(s). Copy them into Declutter Plus?",
      declHelp: "They are copied to Declutter Plus templates (system storage). The original decluttering-card templates and cards are not changed and keep working; delete them yourself if you wish.",
      declCopy: "Copy into Declutter Plus",
      declLater: "Later",
      declNever: "Don't ask again",
      declCopied: "{count} decluttering-card template(s) copied into Declutter Plus. Your decluttering-card cards still use decluttering-card: to use a copy, add a Declutter Plus card and choose the template.",
      declNotDeleted: "This card cannot be deleted from here: it is the only card of a decluttering-card template, which Declutter Plus never changes. Delete the template from the dashboard code (decluttering_templates).",
      hiddenCards: "+{count} hidden card(s)",
      hiddenCardsHint: "Hidden outside edit mode (closed pop-ups, visibility conditions).",
      popupNoHash: "Pop-up without hash",
      backupFound: "No shared template found, but a backup of {count} template(s) from {date} exists.",
      backupRestore: "Restore templates",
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
      noVariables: "This template has no variables.",
      defaultValue: "Default: {value}",
      templateVars: "Variable settings of the template",
      templateVarsHelp: "These card settings can be changed on each Declutter Plus card.",
      addVariable: "Make a setting variable…",
      removeVar: "Remove variable {name}",
      nonCardHelp: "This {kind} template is edited in YAML (code editor of this card).",
      confirmDelete: "Delete the Declutter Plus template \"{name}\"?\n\nIt is stored {where} and may be used by other Declutter Plus cards. {usage}\nThose cards will show \"Template not found\" once it is deleted.\n\nIt can be restored from the trash (Manage templates).",
      confirmRemoveCard: "Remove this card from the Declutter Plus template \"{name}\"?\n\nThe template is stored {where}: the change applies to every Declutter Plus card using it. {usage}",
      whereShared: "in the system storage (all dashboards)",
      whereLocal: "in this dashboard (old storage)",
      usageCount: "It is currently used by {cards} card(s) on {dashboards} dashboard(s).",
      usageUnknown: "Its use on other dashboards could not be checked.",
      confirmOverwrite: "Template \"{name}\" already exists there. Overwrite?",
      saved: "Template saved.",
      varsRemoved: "Variable(s) removed along with their setting: {names}.",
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
      importConflict: "{count} template(s) already exist with a different content: {names}.\n\nOK: replace them (the current versions go to the trash).\nCancel: import them under a new name.",
      usedIn: "Used in",
      usedNowhere: "Not used on any dashboard.",
      defaultDashboard: "Overview",
      renamedCards: "Template renamed: {cards} card(s) updated on {dashboards} dashboard(s).",
      renameFailed: "{failed} dashboard(s) could not be read or updated (connection lost, YAML mode?): {names}. Their cards using this template show \"Template not found\": correct the name in these cards, or give the template its old name back.",
      trashTitle: "Trash",
      trashHelp: "Deleted templates and versions replaced by a change (the version before each editing session), an import or a restore can be restored. The last {max} operations are kept, shared by all administrators.",
      trashLibrary: "library {name}",
      trashEmpty: "The trash is empty.",
      trashDeleted: "deleted",
      trashModified: "previous version",
      restore: "Restore",
      restoredOne: "Template \"{name}\" restored.",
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
      templatesUnavailable: "Les templates Declutter Plus sont illisibles pour l'instant : {message}",
      templateLoop: "Le template « {name} » se contient lui-même : retirez cette carte du template.",
      kindMismatch: "Le template « {name} » est de type {kind}.",
      addCard: "Ajouter une carte",
      saveAsTemplate: "Enregistrer comme template",
      importSection: "Importer une section",
      importTitle: "Importer les cartes d'une section",
      importHelp: "Les cartes sont copiées dans le template ; la section d'origine n'est pas modifiée.",
      importEmpty: "Aucune section avec des cartes sur ce dashboard.",
      importCount: "{count} carte(s)",
      imported: "{count} carte(s) importée(s).",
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
      usedBy: "utilisé par {count} carte(s)",
      usageLoading: "comptage des utilisations…",
      usageFailed: "utilisations inconnues",
      usagePartial: "{count} dashboard(s) n'ont pas pu être lus.",
      edit: "Modifier",
      remove: "Supprimer",
      useInCard: "Utiliser dans cette carte",
      templateLabel: "Template",
      editHint: "Modifiez les cartes de ce template dans l'aperçu à droite : les changements s'appliquent partout où il est utilisé.",
      noVariablesCard: "Ce template n'a pas de variable. Ajoutez-en depuis « Gérer les templates ».",
      changeTemplate: "Changer de template",
      confirmRename: "Renommer le template « {old} » en « {name} » ? {usage}\nLes cartes Declutter Plus qui l'utilisent passent au nouveau nom sur tous les dashboards.",
      legacyFound: "{count} template(s) partagé(s) sont encore dans l'ancien dashboard de stockage (Declutter Plus 1.x). Ils continuent d'y fonctionner.",
      legacyCopyHelp: "Vous pouvez les déplacer dans les données système de Home Assistant, le nouveau stockage : utilisables sur tous les dashboards, mis à jour en direct, inclus dans les sauvegardes. Une fois la copie vérifiée, l'ancien dashboard de stockage est supprimé.",
      legacyCopy: "Déplacer vers le nouveau stockage",
      moveToSystem: "Déplacer vers le stockage système",
      localTemplateHelp: "Ce template est encore stocké dans ce dashboard (ancien stockage). Déplacez-le vers le stockage système pour l'utiliser sur tous les dashboards ; il sera retiré de ce dashboard. Le modifier le déplace aussi.",
      legacyTemplateHelp: "Ce template vient de decluttering-card. Le déplacer le copie dans le stockage système ; l'original decluttering-card n'est pas modifié.",
      legacyNotDeleted: "Templates copiés dans le nouveau stockage : {count}. Rien n'a été retiré du dashboard « {path} » : la copie n'a pas pu être vérifiée ou le dashboard n'a pas pu être modifié (mode YAML ?). Ses templates 1.x restent sous la clé declutter_plus_templates ; ne supprimez ce dashboard que s'il s'agit de l'ancien dashboard de stockage de Declutter Plus.",
      legacyCopied: "Templates déplacés dans le nouveau stockage : {count}. La copie a été vérifiée et l'ancien dashboard de stockage a été supprimé.",
      legacyCleaned: "Templates déplacés dans le nouveau stockage : {count}. La copie a été vérifiée et les templates ont été retirés du dashboard « {path} » ; ses vues sont conservées.",
      legacyAlready: "Ces templates ont déjà été déplacés, depuis un autre onglet ou par un autre administrateur. Rien n'a été modifié.",
      declFound: "{count} template(s) decluttering-card trouvé(s) dans {dashboards} dashboard(s). Les copier dans Declutter Plus ?",
      declHelp: "Ils sont copiés dans les templates de Declutter Plus (stockage système). Les templates et cartes decluttering-card d'origine ne sont pas modifiés et continuent de fonctionner ; supprimez-les vous-même si vous le souhaitez.",
      declCopy: "Copier dans Declutter Plus",
      declLater: "Plus tard",
      declNever: "Ne plus demander",
      declCopied: "{count} template(s) decluttering-card copié(s) dans Declutter Plus. Vos cartes decluttering-card utilisent toujours decluttering-card : pour utiliser une copie, ajoutez une carte Declutter Plus et choisissez le template.",
      declNotDeleted: "Cette carte ne peut pas être supprimée d'ici : c'est la seule d'un template decluttering-card, que Declutter Plus ne modifie jamais. Supprimez le template dans le code du dashboard (decluttering_templates).",
      hiddenCards: "+{count} autre(s) carte(s) masquée(s)",
      hiddenCardsHint: "Masquées hors mode édition (pop-ups fermées, conditions de visibilité).",
      popupNoHash: "Pop-up sans hash",
      backupFound: "Aucun template partagé trouvé, mais une sauvegarde de {count} template(s) du {date} existe.",
      backupRestore: "Restaurer les templates",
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
      noVariables: "Ce template n'a pas de variable.",
      defaultValue: "Défaut : {value}",
      templateVars: "Réglages variables du template",
      templateVarsHelp: "Ces réglages de la carte peuvent changer sur chaque carte Declutter Plus.",
      addVariable: "Rendre un réglage variable…",
      removeVar: "Retirer la variable {name}",
      nonCardHelp: "Ce template {kind} se modifie en YAML (éditeur de code de cette carte).",
      confirmDelete: "Supprimer le template Declutter Plus « {name} » ?\n\nIl est stocké {where} et peut être utilisé par d'autres cartes Declutter Plus. {usage}\nCes cartes afficheront « Template introuvable » une fois le template supprimé.\n\nIl pourra être restauré depuis la corbeille (Gérer les templates).",
      confirmRemoveCard: "Retirer cette carte du template Declutter Plus « {name} » ?\n\nLe template est stocké {where} : la modification s'applique à toutes les cartes Declutter Plus qui l'utilisent. {usage}",
      whereShared: "dans le stockage système (tous les dashboards)",
      whereLocal: "dans ce dashboard (ancien stockage)",
      usageCount: "Il est actuellement utilisé par {cards} carte(s) sur {dashboards} dashboard(s).",
      usageUnknown: "Son utilisation sur les autres dashboards n'a pas pu être vérifiée.",
      confirmOverwrite: "Le template « {name} » existe déjà à cet endroit. L'écraser ?",
      saved: "Template enregistré.",
      varsRemoved: "Variable(s) retirée(s) avec leur réglage : {names}.",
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
      importConflict: "{count} template(s) existent déjà avec un contenu différent : {names}.\n\nOK : les remplacer (les versions actuelles vont dans la corbeille).\nAnnuler : les importer sous un nouveau nom.",
      usedIn: "Utilisé dans",
      usedNowhere: "Utilisé sur aucun dashboard.",
      defaultDashboard: "Aperçu",
      renamedCards: "Template renommé : {cards} carte(s) mise(s) à jour sur {dashboards} dashboard(s).",
      renameFailed: "{failed} dashboard(s) n'ont pas pu être lus ou mis à jour (connexion coupée, mode YAML ?) : {names}. Leurs cartes qui utilisent ce template affichent « Template introuvable » : corrigez le nom dans ces cartes, ou redonnez son ancien nom au template.",
      trashTitle: "Corbeille",
      trashHelp: "Les templates supprimés et les versions remplacées par une modification (la version d'avant chaque session de modifications), un import ou une restauration peuvent être restaurés. Les {max} dernières opérations sont gardées, communes à tous les administrateurs.",
      trashLibrary: "bibliothèque {name}",
      trashEmpty: "La corbeille est vide.",
      trashDeleted: "supprimé",
      trashModified: "version précédente",
      restore: "Restaurer",
      restoredOne: "Template « {name} » restauré.",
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

  // Chemin d'un objet égal à target dans root ; [] si c'est root, null si absent.
  function findConfigPath(root, target) {
    const stack = [{ node: root, path: [] }];
    let guard = 0;
    while (stack.length && guard < DOM_GUARD) {
      guard++;
      const item = stack.pop();
      if (item.node === null || typeof item.node !== "object") continue;
      if (sameConfig(item.node, target)) return item.path;
      Object.keys(item.node).forEach(function (key) {
        stack.push({ node: item.node[key], path: item.path.concat(Array.isArray(item.node) ? Number(key) : key) });
      });
    }
    return null;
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

  function isTemplateCard(node) {
    return TEMPLATE_TYPES.indexOf(node.type) !== -1 && typeof node.template === "string";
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

  // Remplace les [[variables]]. Une chaîne réduite à « [[x]] » reprend la valeur
  // brute (objet, nombre, booléen) ; sinon la valeur est insérée comme texte.
  function substitute(node, vars) {
    if (typeof node === "string") {
      const exact = node.match(EXACT_VAR_RE);
      if (exact) return hasVar(vars, exact[1]) ? clone(vars[exact[1]]) : node;
      return node.replace(VAR_RE, function (m, name) {
        return hasVar(vars, name) && vars[name] !== undefined ? valueToText(vars[name]) : m;
      });
    }
    if (Array.isArray(node)) {
      return node.map(function (item) {
        return substitute(item, vars);
      });
    }
    if (isObject(node)) {
      const out = {};
      Object.keys(node).forEach(function (key) {
        out[substitute(key, vars)] = substitute(node[key], vars);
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

  // Défauts + valeurs données, puis résolution des variables qui en référencent d'autres.
  function resolveVariables(defaults, given) {
    let merged = Object.assign({}, defaults, given);
    for (let i = 0; i < MAX_VAR_PASSES; i++) {
      const before = JSON.stringify(merged);
      merged = substitute(merged, merged);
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

  function renderTemplate(tpl, given) {
    const vars = resolveVariables(tpl.defaults, given);
    return {
      config: substitute(tpl.config, vars),
      grid_options: tpl.grid_options ? substitute(tpl.grid_options, vars) : null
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
  function errorMessage(err) {
    const e = err && isObject(err.error) ? err.error : err;
    return (e && (e.message || e.code)) || String(err);
  }

  function errorText(lang, err) {
    const msg = errorMessage(err);
    if (msg === "dashboard unavailable") return t(lang, "dashboardUnavailable");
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
        const cards = (Array.isArray(section.cards) ? section.cards : []).filter(function (card) {
          return isObject(card) && typeof card.type === "string" && card.type.indexOf("custom:declutter-plus") !== 0;
        });
        if (!cards.length) return;
        const heading = cards.find(function (card) {
          return card.type === "heading" && card.heading;
        });
        const title = (heading && heading.heading) || section.title || tSub(lang, "sectionLabel", { index: i + 1 });
        out.push({ label: viewName + " › " + title, title: title, cards: cards });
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

  function activeEditDialog() {
    const host = haHost();
    try {
      return host && host.shadowRoot ? host.shadowRoot.querySelector("hui-dialog-edit-card") : null;
    } catch (e) {
      return null;
    }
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

  // Échap ne doit fermer que cette popup : HA écoute la touche sur le document et
  // fermerait aussi sa boîte d'édition. Après un clic sur du texte ou sur un bouton
  // redessiné, le focus retombe sur la page : la touche part alors de body.
  function holdEscape(dialog) {
    const page = document.documentElement;
    const hold = function (ev) {
      if (!dialog.isConnected) page.removeEventListener("keydown", hold);
      else if (ev.key === "Escape" && (ev.target === document.body || ev.composedPath().indexOf(dialog) !== -1)) ev.stopPropagation();
    };
    page.addEventListener("keydown", hold);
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

  // Mode YAML : sans éditeur graphique, la nouvelle config d'une carte passe par
  // l'éditeur d'élément de la boîte. false si la carte n'y est pas retrouvée.
  function pushDialogConfig(previous, next) {
    const dialog = activeEditDialog();
    const editor =
      dialog && dialog._params
        ? bfsFind(dialog, function (el) {
            return el.localName === "hui-card-element-editor";
          })
        : null;
    const path = editor && isObject(editor.value) ? findConfigPath(editor.value, previous) : null;
    if (!path) return false;
    let root = clone(next);
    if (path.length) {
      root = clone(editor.value);
      setPath(root, path, clone(next));
    }
    editor.value = root;
    syncDialogYaml(dialog, dialog._params);
    return true;
  }

  // Éditeurs enfants ouverts dans la boîte d'édition de HA, du plus ancien au plus
  // récent (templates imbriqués) : seul le dernier réagit à la fermeture de la boîte.
  const openChildren = [];

  // opts : { hass, mode: "add" | "edit", card, ownConfig, onSave(card) -> Promise<nouvelle config> }
  // Résout { ok, reason }.
  function openNativeCardDialog(opts) {
    const dialog = activeEditDialog();
    const host = haHost();
    if (!host) return Promise.resolve({ ok: false, reason: "no home-assistant" });
    if (!dialog) return Promise.resolve({ ok: false, reason: "no hui-dialog-edit-card" });
    if (!dialog._params) return Promise.resolve({ ok: false, reason: "no dialog params" });

    const parent = Object.assign({}, dialog._params);
    // config affichée par la boîte, avec les réglages changés mais pas encore enregistrés
    const rootConfig = isObject(dialog._cardConfig) ? dialog._cardConfig : parent.cardConfig;
    let ownPath = findConfigPath(rootConfig, opts.ownConfig);
    if (!ownPath && isObject(rootConfig) && rootConfig.type === "custom:" + CARD_TAG) ownPath = [];
    const wasDirty = !!dialog.isDirtyState;
    const page = location.pathname;
    let nextOwnConfig = null;

    // Retour à la carte Declutter Plus. Boîte déjà fermée : HA la rouvre lui-même, ce
    // qui garde le fonctionnement du bouton Retour du navigateur ou du téléphone.
    const reopenParent = function () {
      const own = nextOwnConfig || opts.ownConfig;
      let config = clone(own);
      if (!ownPath || ownPath.length) {
        config = clone(rootConfig);
        if (ownPath) setPath(config, ownPath, clone(own));
        else if (nextOwnConfig && !sameConfig(nextOwnConfig, opts.ownConfig)) {
          showToast(tSub(resolveLang(opts.hass), "notLinked", { name: nextOwnConfig.template }));
        }
      }
      const params = Object.assign({}, parent, { cardConfig: config });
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
      if (nextOwnConfig || wasDirty) {
        whileShown(dialog, params, DIRTY_TICKS, function () {
          forceDialogDirty(dialog);
        });
      }
    };

    let otherClose = null;
    const child = {
      // false si l'éditeur enfant était déjà terminé
      end: function (leaving) {
        const i = openChildren.indexOf(child);
        if (i === -1) return false;
        openChildren.splice(i, 1);
        window.removeEventListener("dialog-closed", onClosed, true);
        if (otherClose && !leaving) dialog.closeDialog = otherClose;
        return true;
      }
    };

    // HA ferme en deux temps (animation, puis paramètres effacés et « dialog-closed »).
    // Seul cet événement couvre toutes les façons de fermer : boutons, Échap, clic à
    // côté, retour du téléphone.
    const onClosed = function (ev) {
      if (!ev.detail || ev.detail.dialog !== "hui-dialog-edit-card") return;
      if (openChildren[openChildren.length - 1] !== child) return;
      setTimeout(function () {
        // boîte rouverte aussitôt par un autre éditeur (Bubble Card) : pas encore fini
        if (dialog._params || openChildren[openChildren.length - 1] !== child) return;
        if (location.pathname !== page) {
          // page quittée : ne rien rouvrir par-dessus la nouvelle
          openChildren.slice().forEach(function (c) {
            c.end(true);
          });
        } else if (child.end()) {
          reopenParent();
        }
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

    // enregistrement d'une carte par l'éditeur enfant
    const saveCard = function (card) {
      if (!isObject(card)) return Promise.reject(new Error("no card to save"));
      return Promise.resolve(opts.onSave(clone(card))).then(function (own) {
        if (own) nextOwnConfig = own;
      });
    };

    // Édition : l'éditeur enfant s'ouvre directement dans la boîte courante
    // (paramètres actuels de HA : cardConfig + saveCardConfig), sans élément fantôme.
    if (opts.mode === "edit") {
      const card = clone(opts.card);
      showChild({
        lovelaceConfig: parent.lovelaceConfig,
        saveCardConfig: saveCard,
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
      pendingChild = Object.assign({}, detail.dialogParams, { saveCardConfig: saveCard });
    };

    const onCreateClosed = function (ev) {
      if (!ev.detail || ev.detail.dialog !== "hui-dialog-create-card") return;
      stopWatching();
      setTimeout(function () {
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
    return askHomeAssistant(opts.hass, lovelace, "ll-create-card", function () {
      return asked;
    }).then(function (opened) {
      if (opened) return { ok: true };
      stopWatching();
      return { ok: false, reason: "no answer from hui-view or hui-section" };
    });
  }

  // ---------------------------------------------------------------------------
  // Stockage partagé (données système de HA) et local

  const libraries = {};
  const liveCards = new Set();

  function libraryEntry(path) {
    if (!libraries[path]) {
      libraries[path] = {
        path: path,
        loaded: false,
        legacy: false,
        error: null,
        templates: {},
        promise: null,
        subscribed: false,
        listeners: new Set()
      };
    }
    return libraries[path];
  }

  function notifyLibrary(entry) {
    entry.listeners.forEach(function (fn) {
      try {
        fn(entry);
      } catch (e) {
        console.error("[declutter-plus] listener error", e);
      }
    });
  }

  // Clé des données système de Home Assistant (lisibles par tous, écrites par un
  // administrateur, abonnement aux modifications) : plus de dashboard caché.
  function systemKey(path) {
    return path === SHARED_DASHBOARD ? SYSTEM_KEY : SYSTEM_KEY + "_" + path;
  }

  // Sauvegarde des templates partagés dans les données utilisateur de HA (côté
  // serveur), pour restaurer après un effacement accidentel.
  const backupSignatures = {};

  function writeBackup(hass, path, templates, always) {
    if (!isAdmin(hass) || !hass.callWS) return;
    const count = Object.keys(templates).length;
    if (!count && !always) return; // ne pas écraser une sauvegarde par un stockage vide
    const signature = JSON.stringify(templates);
    if (backupSignatures[path] === signature) return;
    backupSignatures[path] = signature;
    hass
      .callWS({
        type: "frontend/set_user_data",
        key: BACKUP_KEY + path,
        value: { path: path, saved_at: new Date().toISOString(), templates: clone(templates) }
      })
      .catch(function (e) {
        delete backupSignatures[path];
        console.warn("[declutter-plus] backup failed", e);
      });
  }

  function readBackup(hass, path) {
    return hass.callWS({ type: "frontend/get_user_data", key: BACKUP_KEY + path }).then(
      function (result) {
        const value = result && result.value;
        return isObject(value) && isObject(value.templates) && Object.keys(value.templates).length ? value : null;
      },
      function () {
        return null;
      }
    );
  }

  // Demande confirmation avant de supprimer un dashboard qui stocke des templates.
  // Ne protège que les suppressions faites dans un onglet où le plugin est chargé.
  const guardBypass = {};

  function installDeleteGuard(hass) {
    const conn = hass && hass.connection;
    if (!conn || conn.__declutterPlusGuard || typeof conn.sendMessagePromise !== "function") return;
    conn.__declutterPlusGuard = true;
    const original = conn.sendMessagePromise;
    conn.sendMessagePromise = function (message) {
      const args = arguments;
      if (!message || message.type !== "lovelace/dashboards/delete") return original.apply(conn, args);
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
              return Object.keys(listToObject(config && config[TEMPLATES_KEY])).length;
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
        if (!templates) return readLegacyDashboard(hass, entry);
        entry.templates = templates;
        entry.legacy = false;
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

  function subscribeLibrary(hass, entry) {
    const conn = hass.connection;
    if (entry.subscribed || !conn || typeof conn.subscribeMessage !== "function") return;
    entry.subscribed = true;
    try {
      Promise.resolve(
        conn.subscribeMessage(
          function (event) {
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
            const moved = entry.legacy;
            entry.legacy = false;
            if (!moved && JSON.stringify(templates) === JSON.stringify(entry.templates)) return;
            entry.templates = templates;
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
      entry.templates = listToObject(isObject(config) ? config[TEMPLATES_KEY] : null);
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

  // mutate(templates) modifie l'objet reçu et peut renvoyer une promesse à attendre.
  function saveLegacyDashboard(hass, path, mutate) {
    return hass.callWS({ type: "lovelace/config", url_path: path, force: true }).then(function (config) {
      const next = Object.assign({}, config);
      next[TEMPLATES_KEY] = listToObject(next[TEMPLATES_KEY]);
      return Promise.resolve(mutate(next[TEMPLATES_KEY]))
        .then(function () {
          return hass.callWS({ type: "lovelace/config/save", url_path: path, config: next });
        })
        .then(function () {
          return next[TEMPLATES_KEY];
        });
    });
  }

  // Migration 1.x : copie vers les données système, vérification par relecture,
  // puis suppression de l'ancien dashboard caché seulement si la copie est identique.
  // Déjà faite ailleurs (autre onglet, autre administrateur) : rien n'est écrit.
  // Résout { count, outcome }.
  function copyLegacyToSystem(hass, path) {
    let templates = {};
    let config = null;
    const copy = function () {
      return hass
        .callWS({ type: "frontend/set_system_data", key: systemKey(path), value: { version: 1, templates: templates } })
        .then(function () {
          return hass.callWS({ type: "frontend/get_system_data", key: systemKey(path) });
        })
        .then(function (result) {
          const copied = readSystemTemplates(result);
          const verified = !!copied && JSON.stringify(copied) === JSON.stringify(templates);
          if (!verified) return "kept";
          return removeOldStorage(hass, path, config).catch(function (e) {
            console.warn("[declutter-plus] old storage not removed", e);
            return "kept";
          });
        });
    };
    return hass
      .callWS({ type: "frontend/get_system_data", key: systemKey(path) })
      .then(function (result) {
        if (readSystemTemplates(result)) return "already";
        return readDashboard(hass, path).then(function (dashboard) {
          config = isObject(dashboard) ? dashboard : null;
          templates = listToObject(config ? config[TEMPLATES_KEY] : null);
          return Object.keys(templates).length ? copy() : "already";
        });
      })
      .then(function (outcome) {
        return loadLibrary(hass, path, true).then(function () {
          return { count: Object.keys(templates).length, outcome: outcome };
        });
      });
  }

  // `library` peut viser un dashboard ordinaire : le dashboard n'est supprimé que
  // s'il est sûrement celui créé par la 1.x ; dans tous les autres cas (doute,
  // dashboard introuvable dans la liste), seule la clé des templates est retirée.
  // Résout "deleted" ou "cleaned".
  function removeOldStorage(hass, path, config) {
    return hass.callWS({ type: "lovelace/dashboards/list" }).then(function (list) {
      const dash = (Array.isArray(list) ? list : []).find(function (d) {
        return d.url_path === path;
      });
      if (dash && dash.show_in_sidebar === false && isOwnStorageDashboard(config)) {
        // suppression voulue : la confirmation de installDeleteGuard ne s'applique pas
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
    const names = Object.keys(listToObject(config[TEMPLATES_KEY]));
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

  // Retire uniquement la clé des templates 1.x d'un dashboard (vues conservées).
  function removeTemplatesKey(hass, path) {
    return hass.callWS({ type: "lovelace/config", url_path: path, force: true }).then(function (config) {
      if (!isObject(config) || !(TEMPLATES_KEY in config)) return null;
      const next = Object.assign({}, config);
      delete next[TEMPLATES_KEY];
      return hass.callWS({ type: "lovelace/config/save", url_path: path, config: next });
    });
  }

  // Relit les templates frais et n'écrit que la clé de la bibliothèque. Les templates
  // retirés ou remplacés sont d'abord mis dans la corbeille : si elle ne peut pas être
  // lue ou écrite, rien n'est modifié. opts :
  // - noTrash : noms à ne pas y mettre (ancien nom d'un renommage) ;
  // - trash : versions à y mettre en plus ;
  // - always : garder chaque version remplacée (import, restauration), même si une
  //   autre l'a été dans la même session d'édition.
  function saveShared(hass, path, mutate, opts) {
    const key = systemKey(path);
    const entry = libraryEntry(path);
    const options = opts || {};
    const change = function (templates) {
      const before = clone(templates);
      mutate(templates);
      const items = (options.trash || []).concat(trashDiff(before, templates, options.noTrash || [], path));
      return addToTrash(hass, items, options.always);
    };
    return hass
      .callWS({ type: "frontend/get_system_data", key: key })
      .then(function (result) {
        const system = readSystemTemplates(result);
        // pas encore déplacés (1.x) : on continue d'écrire dans l'ancien dashboard
        if (!system && entry.legacy) return saveLegacyDashboard(hass, path, change);
        const templates = system || clone(entry.templates);
        return change(templates)
          .then(function () {
            return hass.callWS({ type: "frontend/set_system_data", key: key, value: { version: 1, templates: templates } });
          })
          .then(function () {
            return templates;
          });
      })
      .then(function (templates) {
        writeBackup(hass, path, templates, true);
        return loadLibrary(hass, path, true);
      });
  }

  // ---------------------------------------------------------------------------
  // Corbeille (données système, commune aux administrateurs) : derniers templates
  // supprimés et versions remplacées, restaurables depuis la gestion.
  // Élément : { id, batch, name, library, raw, reason, at[, always] }

  function trashItem(path, name, raw, reason) {
    return { name: name, library: path, raw: clone(raw), reason: reason, at: new Date().toISOString() };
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
    return a.name === b.name && (a.library || SHARED_DASHBOARD) === (b.library || SHARED_DASHBOARD);
  }

  function readTrash(hass) {
    return hass.callWS({ type: "frontend/get_system_data", key: TRASH_KEY }).then(function (result) {
      const value = result && result.value;
      return isObject(value) && Array.isArray(value.items) ? value.items.filter(isObject) : [];
    });
  }

  // Garde les TRASH_MAX dernières opérations (toujours la dernière en entier), dans la
  // limite de taille d'un message.
  function writeTrash(hass, items) {
    const batches = [];
    let size = 0;
    const kept = items.filter(function (item) {
      const batch = item.batch || item.id;
      if (batches.indexOf(batch) === -1) batches.push(batch);
      size += JSON.stringify(item).length;
      return batches.length === 1 || (batches.length <= TRASH_MAX && size <= TRASH_MAX_CHARS);
    });
    return hass.callWS({ type: "frontend/set_system_data", key: TRASH_KEY, value: { version: 1, items: kept } });
  }

  function randomId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // Relit la corbeille fraîche puis ajoute en tête. Une version remplacée n'est gardée
  // qu'une fois par session d'édition : celle d'avant les modifications. Une version
  // déjà en tête pour ce template (nouvel essai après un échec) n'est pas répétée.
  // Rejette avec trashFailed si la corbeille n'a pas pu être lue ou écrite.
  function addToTrash(hass, added, always) {
    if (!added.length) return Promise.resolve();
    return readTrash(hass)
      .then(function (items) {
        const batch = randomId();
        const fresh = added.filter(function (item) {
          const last = items.find(function (x) {
            return sameTemplate(x, item);
          });
          const recent = last && Math.abs(Date.now() - Date.parse(last.at)) < TRASH_SESSION_MS;
          if (!recent) return true;
          if (last.reason === item.reason && JSON.stringify(last.raw) === JSON.stringify(item.raw)) return false;
          return always || item.reason !== "modified" || last.reason !== "modified" || !!last.always;
        });
        if (!fresh.length) return null;
        return writeTrash(
          hass,
          fresh
            .map(function (item) {
              return Object.assign({ id: randomId(), batch: batch }, item, always ? { always: true } : null);
            })
            .concat(items)
        );
      })
      .catch(function (e) {
        throw Object.assign(new Error(errorMessage(e)), { trashFailed: true });
      });
  }

  function removeFromTrash(hass, id) {
    return readTrash(hass).then(function (items) {
      return writeTrash(
        hass,
        items.filter(function (x) {
          return x.id !== id;
        })
      );
    });
  }

  // Remplace, en place, le nom de template des cartes Declutter Plus de cette
  // bibliothèque. Les cartes decluttering-card ne sont jamais touchées.
  function renameTemplateRefs(root, oldName, newName, path) {
    let count = 0;
    walkConfig(root, function (node) {
      if (!isTemplateCard(node) || node.template !== oldName || (node.library || SHARED_DASHBOARD) !== path) return;
      node.template = newName;
      count++;
    });
    return count;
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
      return listed ? dashboards : [{ url_path: null, title: null }].concat(dashboards);
    });
  }

  function dashboardName(hass, path, title) {
    return title || path || haLabel(hass, "panel.overview", resolveLang(hass), "defaultDashboard");
  }

  // Renommage : met à jour les cartes des dashboards donnés (listDashboards). Le
  // dashboard courant passe par l'objet lovelace et les configs tenues par la boîte
  // d'édition (HA les enregistre telles quelles) ; les autres par lovelace/config/save.
  // Un dashboard illisible ou refusé est signalé : ses cartes gardent l'ancien nom.
  // Résout { cards, dashboards, failed, names }.
  function renameCardsEverywhere(hass, dashboards, oldName, newName, path, lovelace, extraConfigs) {
    const result = { cards: 0, dashboards: 0, failed: 0, names: [] };
    const known = isLovelace(lovelace) && lovelace.urlPath !== undefined;
    const renameExtras = function () {
      extraConfigs.forEach(function (c) {
        if (!isObject(c) || (lovelace && c === lovelace.config)) return;
        try {
          renameTemplateRefs(c, oldName, newName, path);
        } catch (e) {}
      });
    };
    const update = function (dash) {
      const current = known && (dash.url_path || DEFAULT_DASHBOARD) === (lovelace.urlPath || DEFAULT_DASHBOARD);
      return (current ? Promise.resolve(clone(lovelace.config)) : readDashboard(hass, dash.url_path))
        .then(function (config) {
          const count = renameTemplateRefs(config, oldName, newName, path);
          if (current) renameExtras();
          if (!count) return null;
          const saved = current ? lovelace.saveConfig(config) : hass.callWS({ type: "lovelace/config/save", url_path: dash.url_path, config: config });
          return Promise.resolve(saved).then(function () {
            result.cards += count;
            result.dashboards++;
          });
        })
        .catch(function (e) {
          console.warn("[declutter-plus] cards not renamed", dash.url_path, e);
          result.failed++;
          result.names.push(dashboardName(hass, dash.url_path, dash.title));
        });
    };
    return Promise.all(
      dashboards
        .filter(function (d) {
          return d.url_path !== SHARED_DASHBOARD;
        })
        .map(update)
    ).then(function () {
      // dashboard courant non identifié : ses configs en mémoire suivent quand même
      if (!known) renameExtras();
      usageScan = null;
      return result;
    });
  }

  // Enregistre dans le dashboard courant via l'objet lovelace (config en mémoire
  // à jour). La config tenue par la boîte d'édition est aussi mise à jour : HA
  // l'enregistre telle quelle et écraserait sinon les templates.
  // Seule la clé Declutter Plus est écrite : decluttering_templates n'est jamais touché.
  function saveLocal(lovelace, extraConfigs, mutate) {
    if (!isLovelace(lovelace)) return Promise.reject(new Error("dashboard unavailable"));
    const next = Object.assign({}, lovelace.config);
    const local = listToObject(next[TEMPLATES_KEY]);
    mutate(local);
    const targets = [next].concat(
      extraConfigs.filter(function (c) {
        return isObject(c) && c !== lovelace.config;
      })
    );
    targets.forEach(function (target) {
      try {
        if (Object.keys(local).length) target[TEMPLATES_KEY] = local;
        else delete target[TEMPLATES_KEY];
      } catch (e) {}
    });
    // la signature de chaque carte suffit : seules les cartes changées sont remontées
    return Promise.resolve(lovelace.saveConfig(next)).then(function () {
      liveCards.forEach(function (card) {
        card._build();
      });
    });
  }

  function localTemplates(config) {
    return {
      local: config ? listToObject(config[TEMPLATES_KEY]) : {},
      legacy: config ? listToObject(config[LEGACY_KEY]) : {}
    };
  }

  // Priorité : ancien stockage dans ce dashboard (1.x), puis système, puis
  // decluttering-card (une copie dans le système l'emporte sur l'original).
  function allTemplates(entry, dashConfig) {
    const out = {};
    const loc = localTemplates(dashConfig);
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

  // Templates decluttering-card (`decluttering_templates`) de tous les dashboards.
  // Le premier trouvé l'emporte quand un nom existe dans plusieurs dashboards.
  let declutteringScan = null;

  function scanDeclutteringTemplates(hass) {
    if (declutteringScan && Date.now() - declutteringScan.at < SCAN_TTL_MS) return declutteringScan.promise;
    const promise = listDashboards(hass)
      .then(function (list) {
        return Promise.all(
          list.map(function (dash) {
            return readDashboard(hass, dash.url_path).then(
              function (config) {
                return listToObject(isObject(config) ? config[LEGACY_KEY] : null);
              },
              function () {
                return {};
              }
            );
          })
        );
      })
      .then(function (perDashboard) {
        const templates = {};
        let dashboards = 0;
        perDashboard.forEach(function (found) {
          const names = Object.keys(found);
          if (names.length) dashboards++;
          names.forEach(function (name) {
            if (!hasVar(templates, name) && normalizeTemplate(found[name])) templates[name] = found[name];
          });
        });
        return { templates: templates, dashboards: dashboards };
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

  // Templates decluttering-card pas encore copiés : absents de la bibliothèque, ou
  // présents sous un autre contenu (copiés alors avec un suffixe).
  function pendingDecluttering(scan, shared, copied) {
    const pending = {};
    copied = isObject(copied) ? copied : {};
    Object.keys(scan.templates).forEach(function (name) {
      const raw = scan.templates[name];
      // déjà copié et original inchangé depuis : ne plus proposer
      if (copied[name] === fingerprint(raw)) return;
      if (hasVar(shared, name) && JSON.stringify(shared[name]) === JSON.stringify(raw)) return;
      if (hasVar(shared, name + DECLUTTERING_SUFFIX) && JSON.stringify(shared[name + DECLUTTERING_SUFFIX]) === JSON.stringify(raw)) return;
      pending[name] = raw;
    });
    return pending;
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
    return hass.callWS({ type: "frontend/get_system_data", key: DECL_COPIED_KEY }).then(
      function (result) {
        const value = result && result.value;
        return isObject(value) && isObject(value.copied) ? value.copied : {};
      },
      function () {
        return {};
      }
    );
  }

  // Relit la valeur fraîche puis ajoute les nouvelles copies.
  function addDeclCopied(hass, added) {
    return readDeclCopied(hass).then(function (copied) {
      return hass.callWS({
        type: "frontend/set_system_data",
        key: DECL_COPIED_KEY,
        value: { version: 1, copied: Object.assign({}, copied, added) }
      });
    });
  }

  // Compte, en un passage sur tous les dashboards, les cartes Declutter Plus par
  // template, avec les vues où elles sont (places : dashboard, vue, lien).
  // Résout { byName, unread } ; unread = nombre de dashboards illisibles.
  // Résultat gardé USAGE_TTL_MS (confirmations successives) ; force = recompter.
  let usageScan = null;

  function countAllTemplateUsages(hass, force) {
    if (!force && usageScan && Date.now() - usageScan.at < USAGE_TTL_MS) return usageScan.promise;
    const collect = function (view) {
      const found = Object.create(null);
      walkConfig(view, function (node) {
        if (isTemplateCard(node) && node.template) found[node.template] = (found[node.template] || 0) + 1;
      });
      return found;
    };
    let unread = 0;
    const promise = listDashboards(hass)
      .then(function (list) {
        return Promise.all(
          list
            .filter(function (d) {
              return d.url_path !== SHARED_DASHBOARD;
            })
            .map(function (dash) {
              return readDashboard(hass, dash.url_path).then(
                function (config) {
                  const views = isObject(config) && Array.isArray(config.views) ? config.views : [];
                  return views.map(function (view, index) {
                    return {
                      dashboard: dash.url_path,
                      dashboardTitle: dash.title || null,
                      view: (isObject(view) && (view.title || view.path)) || "#" + (index + 1),
                      url: "/" + (dash.url_path || DEFAULT_DASHBOARD) + "/" + ((isObject(view) && view.path) || index),
                      found: collect(view)
                    };
                  });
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
        perDashboard.forEach(function (views) {
          const seen = Object.create(null);
          views.forEach(function (v) {
            Object.keys(v.found).forEach(function (name) {
              const u = (usage[name] = usage[name] || { cards: 0, dashboards: 0, places: [] });
              u.cards += v.found[name];
              if (!seen[name]) {
                seen[name] = true;
                u.dashboards += 1;
              }
              u.places.push({ dashboard: v.dashboard, dashboardTitle: v.dashboardTitle, view: v.view, url: v.url, cards: v.found[name] });
            });
          });
        });
        if (unread) usageScan = null; // comptage incomplet : à refaire la prochaine fois
        return { byName: usage, unread: unread };
      });
    usageScan = { at: Date.now(), promise: promise };
    promise.catch(function () {
      usageScan = null;
    });
    return promise;
  }

  // Phrase des confirmations : utilisations du template, ou ce qui n'a pas pu être lu.
  function describeUsage(hass, lang, name) {
    return countAllTemplateUsages(hass).then(
      function (usage) {
        const text = tSub(lang, "usageCount", usage.byName[name] || { cards: 0, dashboards: 0 });
        return text + (usage.unread ? " " + tSub(lang, "usagePartial", { count: usage.unread }) : "");
      },
      function () {
        return t(lang, "usageUnknown");
      }
    );
  }

  function uniqueName(base, taken) {
    base = String(base || "template").replace(/^custom:/, "").replace(/[^A-Za-z0-9_-]/g, "_") || "template";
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
      else field.selector = { text: {} };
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

  // Template -> brouillon : chaque « [[x]] » exact reprend sa valeur par défaut
  // (ou celle de la carte) pour que l'éditeur natif reçoive de vraies valeurs.
  function draftFromTemplate(name, found, given) {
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
      const value = hasDefault ? tpl.defaults[m[1]] : values[m[1]];
      if (value === undefined || value === null || typeof value === "object") return;
      if (typeof value === "string" && value.indexOf("[[") !== -1) return;
      setPath(card, leaf.path, value);
      delete extra[m[1]];
      const field = tpl.fields[m[1]];
      vars.push({ name: m[1], path: leaf.path, label: (isObject(field) && field.label) || "", noDefault: !hasDefault });
    });
    const asGridCard = asGrid(card);
    if (asGridCard !== card) card.type = GRID_TYPE;
    return {
      originalName: name,
      originScope: found.scope,
      name: name,
      description: tpl.description,
      kind: tpl.kind,
      scope: SCOPE_SHARED, // stockage système uniquement : une modification y range le template
      card: card,
      vars: vars,
      extraDefaults: extra,
      fields: clone(tpl.fields),
      grid_options: clone(tpl.grid_options)
    };
  }

  function draftFromCard(card, name, scope) {
    const gridOptions = isObject(card.grid_options) ? clone(card.grid_options) : null;
    const config = cleanCard(card);
    delete config.grid_options;
    delete config.visibility;
    // aucune variable par défaut : on en crée avec « Rendre un réglage variable »
    const vars = [];
    return {
      originalName: null,
      originScope: null,
      name: name,
      description: "",
      kind: "card",
      scope: scope,
      card: config,
      vars: vars,
      extraDefaults: {},
      fields: {},
      grid_options: gridOptions
    };
  }

  // Brouillon -> format stocké (compatible decluttering-card).
  function draftToRaw(ed) {
    const config = clone(ed.card);
    const defaults = Object.assign({}, ed.extraDefaults);
    const fields = {};
    const oldFields = isObject(ed.fields) ? ed.fields : {};
    const liveVars = ed.vars.filter(function (v) {
      return getPath(ed.card, v.path) !== undefined;
    });
    liveVars.forEach(function (v) {
      setPath(config, v.path, "[[" + v.name + "]]");
    });
    const used = collectVars([config, ed.grid_options]);
    Object.keys(oldFields).forEach(function (k) {
      if (used.has(k) || hasVar(defaults, k)) fields[k] = oldFields[k];
    });
    liveVars.forEach(function (v) {
      const value = getPath(ed.card, v.path);
      if (!hasVar(defaults, v.name) && !v.noDefault) defaults[v.name] = value;
      fields[v.name] = guessField(value, oldFields[v.name], v.label);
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

  // grid_options est gardé : il fixe la largeur de la carte dans la grille.
  function cleanCard(card) {
    const out = clone(card);
    if (isObject(out)) {
      delete out.view_layout;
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

  function rowEntity(row) {
    const entity = isObject(row) ? row.entity : row;
    return typeof entity === "string" ? entity : undefined;
  }

  // Lignes d'une liste (entités, boutons…) entre deux versions d'une carte : lignes
  // inchangées, puis même entité, puis même place entre deux lignes retrouvées.
  // Résultat : nouvel indice de chaque ancienne ligne, -1 si elle a été retirée.
  function matchRows(before, after) {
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
    pass(rowEntity);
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

  // Remplace une carte ; ses variables suivent leur réglage. Renvoie les noms des
  // variables retirées avec leur réglage (ligne supprimée, option effacée).
  function replaceDraftCard(ed, index, card) {
    const list = isStack(ed.card);
    const before = list ? ed.card.cards[index] : ed.card;
    const after = cleanCard(card);
    if (list) {
      // les anciens vertical-stack passent en grille : la largeur des cartes s'applique
      ed.card.type = GRID_TYPE;
      ed.card.cards[index] = after;
    } else {
      // carte unique : sa taille est celle du template
      ed.card = after;
      if (isObject(after.grid_options)) ed.grid_options = after.grid_options;
      delete after.grid_options;
    }
    const names = varNames(ed);
    const base = list ? ["cards", index] : [];
    ed.vars = ed.vars.filter(function (v) {
      if (list && (v.path[0] !== "cards" || Number(v.path[1]) !== index)) return true;
      const path = followPath(before, after, v.path.slice(base.length));
      if (path) v.path = base.concat(path);
      return !!path;
    });
    const kept = varNames(ed);
    return names.filter(function (name) {
      return kept.indexOf(name) === -1;
    });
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

  // Retire une carte ; false si c'était la dernière.
  function removeDraftCard(ed, index) {
    if (!isStack(ed.card) || ed.card.cards.length <= 1) return false;
    ed.card.type = GRID_TYPE;
    ed.vars = ed.vars.filter(function (v) {
      return !(v.path[0] === "cards" && Number(v.path[1]) === index);
    });
    ed.card.cards.splice(index, 1);
    shiftVars(ed, index + 1, -1);
    // une pile avec un titre reste une pile : le titre s'affiche au-dessus de la carte
    if (ed.card.cards.length === 1 && !ed.card.title) {
      ed.card = ed.card.cards[0];
      // carte unique : sa taille devient celle du template (comme replaceDraftCard)
      if (isObject(ed.card.grid_options)) ed.grid_options = ed.card.grid_options;
      delete ed.card.grid_options;
      ed.vars.forEach(function (v) {
        v.path = v.path.slice(2);
      });
    }
    return true;
  }

  // Déplace une carte (glisser-déposer de l'aperçu) ; les chemins des variables suivent.
  function moveDraftCard(ed, from, to) {
    if (!isStack(ed.card)) return false;
    const cards = ed.card.cards;
    if (from === to || from < 0 || to < 0 || from >= cards.length || to >= cards.length) return false;
    ed.card.type = GRID_TYPE;
    const order = cards.map(function (c, i) {
      return i;
    });
    order.splice(to, 0, order.splice(from, 1)[0]);
    ed.card.cards = order.map(function (i) {
      return cards[i];
    });
    ed.vars.forEach(function (v) {
      if (v.path[0] === "cards") v.path = ["cards", order.indexOf(Number(v.path[1]))].concat(v.path.slice(2));
    });
    return true;
  }

  function resizeDraftCard(ed, index, gridOptions) {
    if (!isObject(gridOptions)) return false;
    if (!isStack(ed.card)) {
      // carte unique : sa taille est celle du template
      ed.grid_options = Object.assign({}, ed.grid_options, gridOptions);
      return true;
    }
    const card = ed.card.cards[index];
    if (!isObject(card)) return false;
    ed.card.type = GRID_TYPE;
    card.grid_options = Object.assign({}, card.grid_options, gridOptions);
    return true;
  }

  // Valeurs actuelles des variables liées (pour la carte qui vient de créer le template)
  function draftValues(ed) {
    const values = {};
    ed.vars.forEach(function (v) {
      const value = getPath(ed.card, v.path);
      if (value !== undefined) values[v.name] = value;
    });
    return values;
  }

  // ---------------------------------------------------------------------------
  // Grille à 12 colonnes (comme une section de HA)

  const GRID_STYLE =
    ".dp-grid{display:grid;grid-template-columns:repeat(" + GRID_COLUMNS + ",minmax(0,1fr));" +
    "gap:var(--row-gap,8px) var(--column-gap,8px);align-items:start}" +
    ".dp-cell{position:relative;min-width:0;grid-column:span " + GRID_COLUMNS + "}" +
    ".dp-cell>*{display:block}" +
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

  // Largeur : grid_options de la carte, sinon getGridOptions() de la carte, sinon pleine largeur.
  function gridColumns(config, el) {
    let columns = isObject(config) && isObject(config.grid_options) ? config.grid_options.columns : undefined;
    if (columns === undefined && el) {
      try {
        const options = typeof el.getGridOptions === "function" ? el.getGridOptions() : null;
        if (options) columns = options.columns;
      } catch (e) {}
    }
    if (columns === undefined || columns === null || columns === "full") return GRID_COLUMNS;
    columns = Math.round(Number(columns));
    return isFinite(columns) ? Math.max(1, Math.min(GRID_COLUMNS, columns)) : GRID_COLUMNS;
  }

  // Les cartes chargées à la demande ne connaissent leur taille qu'une fois définies.
  function layoutGrid(cells) {
    const apply = function () {
      cells.forEach(function (cell) {
        cell.el.style.gridColumn = "span " + gridColumns(cell.config, cell.card);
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
      const cells = [];
      this._cards = [];
      if (this._observer) this._observer.disconnect();
      let skipped = 0;
      this._config.cards.forEach((config) => {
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
        if (this._hass) card.hass = this._hass;
        cell.appendChild(card);
        grid.appendChild(cell);
        this._cards.push(card);
        cells.push(item);
      });
      root.appendChild(grid);
      layoutGrid(cells);
      if (this._preview) this._watchHidden(grid, skipped);
    }

    // Mention « +N cartes masquées » : pop-ups écartées + cartes masquées par leurs conditions
    _watchHidden(grid, skipped) {
      const note = document.createElement("div");
      note.className = "dp-hidden";
      const lang = resolveLang(this._hass);
      note.title = t(lang, "hiddenCardsHint");
      const update = () => {
        const hidden =
          skipped +
          this._cards.filter(function (card) {
            return card.hasAttribute("hidden") || card.style.display === "none";
          }).length;
        note.textContent = tSub(lang, "hiddenCards", { count: hidden });
        note.hidden = !hidden;
      };
      grid.appendChild(note);
      update();
      if (typeof MutationObserver === "function") {
        this._observer = new MutationObserver(update);
        this._cards.forEach((card) => {
          this._observer.observe(card, { attributes: true, attributeFilter: ["hidden", "style"] });
        });
      }
    }

    disconnectedCallback() {
      if (this._observer) this._observer.disconnect();
    }

    connectedCallback() {
      if (this._observer && this._cards.length) {
        this._cards.forEach((card) => {
          this._observer.observe(card, { attributes: true, attributeFilter: ["hidden", "style"] });
        });
      }
    }

    getCardSize() {
      const title = this._config && this._config.title ? 1 : 0;
      return Promise.all(
        this._cards.map(function (card) {
          return typeof card.getCardSize === "function" ? card.getCardSize() : 1;
        })
      ).then(function (sizes) {
        return sizes.reduce(function (a, b) {
          return a + b;
        }, title);
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Canal aperçu -> éditeur

  // pendingDraft : template en cours de création (nom, description, stockage),
  // créé à la première carte ajoutée ou au clic sur Enregistrer de Home Assistant.
  const previewBus = { editors: [], pendingDraft: null, headless: null };

  // Ne reconstruit que les cartes qui pointent vers l'ancien ou le nouveau nom,
  // et seulement si le brouillon a changé (appelé à chaque rendu de la création).
  let pendingKey = JSON.stringify(null);

  function setPendingDraft(draft) {
    const key = JSON.stringify(draft ? [draft.name, draft.paste || null] : null);
    previewBus.pendingDraft = draft;
    if (key === pendingKey) return;
    const names = [JSON.parse(pendingKey), JSON.parse(key)].map(function (k) {
      return k ? k[0] : null;
    });
    pendingKey = key;
    liveCards.forEach(function (card) {
      if (!card._config || names.indexOf(card._config.template) === -1) return;
      card._signature = null;
      card._build();
    });
  }

  function previewAction(action, payload) {
    const editors = previewBus.editors;
    const editor = editors.length ? editors[editors.length - 1] : null;
    if (editor) {
      editor._previewAction(action, payload);
      return;
    }
    // En mode YAML, HA retire l'éditeur graphique : un éditeur détaché reprend
    // les actions de l'aperçu (le template est écrit dans le stockage, pas ici).
    const hass = payload && payload.hass;
    const config = payload && payload.config;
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
    headless.setConfig(config);
    headless.hass = hass;
    headless._previewAction(action, payload);
  }

  // ---------------------------------------------------------------------------
  // Carte / élément / ligne

  // Template absent, ou templates illisibles pour l'instant (connexion coupée…)
  function missingText(lang, entry, name) {
    if (entry.error) return tSub(lang, "templatesUnavailable", { message: errorMessage(entry.error) });
    return tSub(lang, "templateNotFound", { name: name });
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

  const MDI_PLUS = "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z";

  class DeclutterPlusBase extends HTMLElement {
    constructor() {
      super();
      this._config = null;
      this._hass = null;
      this._child = null;
      this._children = [];
      this._frame = null;
      this._frames = [];
      this._rendered = null;
      this._signature = null;
      this._editMode = false;
      this._preview = false;
      this._inEditor = false;
      this._deferred = false;
      this._onLibrary = this._build.bind(this);
      this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = BASE_STYLE;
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
      if (first) installDeleteGuard(hass);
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
        if (tag === "hui-root") return false;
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
      const entry = this._entry();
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
      const name = this._config.template;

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
      const lovelace = findLovelace(this);
      const found = allTemplates(entry, lovelace && lovelace.config)[name];
      const tpl = found && normalizeTemplate(found.raw);
      if (!tpl) {
        const pending = previewBus.pendingDraft;
        if (this._editable() && pending && pending.name === name) {
          if (isObject(this._config.paste)) this._show({ config: this._config.paste, grid_options: null }, lang, "add");
          else {
            this._clear();
            this._syncAddButton(lang, "add");
          }
          return;
        }
        this._showError(missingText(lang, entry, name));
        this._syncAddButton(lang, null);
        return;
      }
      const id = entry.path + "/" + name;
      const chain = this._config[CHAIN_KEY] || [];
      if (chain.indexOf(id) !== -1) {
        this._showError(tSub(lang, "templateLoop", { name: name }));
        return;
      }
      if (tpl.kind !== this.constructor.kind) {
        this._showError(tSub(lang, "kindMismatch", { name: name, kind: tpl.kind }));
        return;
      }
      const rendered = renderTemplate(tpl, listToObject(this._config.variables));
      if (tpl.kind === "card") rendered.config = asGrid(rendered.config);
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
      if (kind === "card" && !this._editable() && !isStack(config) && config.type !== GRID_TYPE) {
        if (this._preview && isBubblePopup(config)) {
          const note = document.createElement("div");
          note.className = "dp-hidden";
          note.textContent = tSub(resolveLang(this._hass), "hiddenCards", { count: 1 });
          note.title = t(resolveLang(this._hass), "hiddenCardsHint");
          return note;
        }
        return createHuiCard(config, this._hass, this._preview && !isHiddenOutsideEdit(config));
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
            cards.map((config) =>
              this._editable() && isBubblePopup(config) ? createPopupPlaceholder(config, lang) : this._createChild(this.constructor.kind, config)
            ),
            list ? rendered.config.type : null,
            cards,
            list ? rendered.config.title : null
          );
        } catch (e) {
          this._showError(tSub(lang, "error", { message: e.message }));
        }
      }
      this._syncAddButton(lang, button);
    }

    // Bouton pointillé sous l'aperçu (éditeur uniquement), comme Bubble Card
    _syncAddButton(lang, mode) {
      let btn = this.shadowRoot.querySelector(".dp-add:not(.dp-import)");
      let importBtn = this.shadowRoot.querySelector(".dp-import");
      if (!this._editable() || !mode) {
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
        "ll-paste-card": "pasteAfter",
        "ll-move-card": null,
        "ll-move-to-section": null,
        "ll-change-grid-options": "resize"
      };
      Object.keys(map).forEach(function (type) {
        frame.addEventListener(type, function (ev) {
          ev.stopPropagation();
          const detail = ev.detail || {};
          if (map[type]) previewAction(map[type], { config: self._config, index: index, gridOptions: detail.gridOptions, hass: self._hass });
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
        child.preview = self._preview;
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
      }
      this._frame = frame;
      this.shadowRoot.insertBefore(frame, this.shadowRoot.querySelector(".dp-add"));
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
        if (this._child && typeof this._child.getGridOptions === "function") inner = this._child.getGridOptions();
      } catch (e) {}
      if (!own && !inner) return undefined;
      return Object.assign({}, inner || {}, own || {});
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
      // picture-elements positionne l'hôte : on lui transfère le style du template
      const inner = Object.assign({}, config);
      const host = this;
      // retire les propriétés posées par le template précédent
      (this._appliedStyle || []).forEach(function (prop) {
        host.style.removeProperty(prop);
      });
      this._appliedStyle = [];
      if (isObject(inner.style)) {
        Object.keys(inner.style).forEach(function (prop) {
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

  const VIEW_HOME = "home";
  const VIEW_CREATE = "create";
  const VIEW_PICK = "pick";
  const VIEW_MANAGE = "manage";
  const VIEW_CARD = "card";

  class DeclutterPlusCardEditor extends HTMLElement {
    constructor() {
      super();
      this._config = {};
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
      this._busy = false; // écriture en cours
      this._draftCreate = null; // saisie de l'écran de création
      this._manageOpen = null; // template déplié dans l'écran de gestion
      this._usage = null; // utilisations par template (écran de gestion)
      this._update = null; // fichier plus récent sur le serveur
      this._folds = {}; // blocs déroulants ouverts
      this._trash = undefined; // corbeille (undefined = à relire)
      this._decl = null; // templates decluttering-card à proposer, pour cette ouverture
      this._declHidden = false;
      // ne redessiner que si les templates ont vraiment changé
      this._onLibrary = (entry) => {
        const signature = JSON.stringify([entry.error ? 1 : 0, entry.legacy, entry.templates]);
        if (signature === this._librarySignature) return;
        this._librarySignature = signature;
        this._render();
      };
      this.attachShadow({ mode: "open" });
    }

    setConfig(config) {
      if (this._built && this._draftCreate && !this._templateByName(config.template)) {
        // saisie du nom en cours : ne pas redessiner (perte du focus)
        this._config = Object.assign({}, config);
        return;
      }
      const templateChanged = !this._built || this._config.template !== config.template || !!this._config.paste !== !!config.paste;
      this._config = Object.assign({}, config);
      if (templateChanged) {
        this._view = null;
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
        installDeleteGuard(hass);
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
    }

    disconnectedCallback() {
      this._entry().listeners.delete(this._onLibrary);
      this._syncSaveButton(false);
      if (this._manage) {
        this._manage.dialog.remove();
        this._manage = null;
      }
      const i = previewBus.editors.indexOf(this);
      if (i !== -1) previewBus.editors.splice(i, 1);
    }

    _path() {
      return this._config.library || SHARED_DASHBOARD;
    }

    _entry() {
      return libraryEntry(this._path());
    }

    _lovelaceObj() {
      return findLovelace(this);
    }

    _dashConfig() {
      const ll = this._lovelaceObj();
      if (ll) return ll.config;
      if (isObject(this.lovelace) && Array.isArray(this.lovelace.views)) return this.lovelace;
      return null;
    }

    _lang() {
      return resolveLang(this._hass);
    }

    _templates() {
      return allTemplates(this._entry(), this._dashConfig());
    }

    _templateByName(name) {
      const found = name ? this._templates()[name] : null;
      return found && normalizeTemplate(found.raw) ? { name: name, found: found } : null;
    }

    _current() {
      return this._templateByName(this._config.template);
    }

    _changed(config) {
      const previous = this._config;
      this._config = config;
      if (!this._headless) {
        fireEvent(this, "config-changed", { config: config });
        return;
      }
      // mode YAML : aucun éditeur graphique n'écoute, la boîte de HA est mise à jour
      if (sameConfig(previous, config) || pushDialogConfig(previous, config) || !config.template) return;
      showToast(tSub(this._lang(), "notLinked", { name: config.template }));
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
      // mode YAML : pas de panneau, l'erreur passe par un toast
      if (this._headless && text && type === "err") showToast(text);
      this._render();
    }

    _go(view) {
      this._message = null;
      if (view === VIEW_MANAGE) {
        // la gestion s'ouvre en popup, au-dessus de la fenêtre d'édition
        this._usage = null;
        this._trash = undefined;
        this._openManage();
        return;
      }
      this._view = view;
      this._render();
    }

    // Popup native (<dialog> modal) : passe au-dessus de la boîte de Home Assistant
    _openManage() {
      if (this._manage) {
        this._renderManagePopup();
        return;
      }
      const dialog = document.createElement("dialog");
      dialog.style.cssText =
        "padding:0;border:none;border-radius:24px;width:min(880px,96vw);max-height:90vh;overflow:auto;" +
        "background:var(--card-background-color,#fff);color:var(--primary-text-color);font-family:var(--ha-font-family-body,Roboto,sans-serif)";
      const host = document.createElement("div");
      const root = host.attachShadow({ mode: "open" });
      dialog.appendChild(host);
      dialog.addEventListener("cancel", (ev) => {
        ev.preventDefault();
        this._closeManage();
      });
      // dans <home-assistant> : c'est là que les cartes natives des miniatures trouvent
      // leurs données (contexte), et non plus dans hass
      const app = haHost();
      ((app && app.shadowRoot) || document.body).appendChild(dialog);
      holdEscape(dialog);
      this._manage = { dialog: dialog, root: root };
      try {
        dialog.showModal();
      } catch (e) {
        dialog.setAttribute("open", "");
      }
      this._renderManagePopup();
    }

    _closeManage() {
      const manage = this._manage;
      if (!manage) return;
      this._manage = null;
      this._manageOpen = null;
      this._manageEdit = null;
      try {
        manage.dialog.close();
      } catch (e) {}
      manage.dialog.remove();
      this._render();
    }

    _renderManagePopup() {
      const manage = this._manage;
      if (!manage || !this._hass) return;
      const lang = this._lang();
      const root = manage.root;
      root.innerHTML = "";
      root.appendChild(this._el("style", { text: EDITOR_STYLE + MANAGE_POPUP_STYLE }));
      const close = this._el("button", { class: "popup-close", type: "button", title: t(lang, "close"), text: "✕" });
      close.addEventListener("click", () => this._closeManage());
      root.appendChild(this._el("div", { class: "popup-head" }, [this._el("h2", { text: t(lang, "manageTitle") }), close]));
      const body = this._el("div", { class: "popup-body" });
      if (this._message) body.appendChild(this._el("div", { class: "notice " + (this._message.type || ""), text: this._message.text }));
      body.appendChild(this._renderManage(lang));
      root.appendChild(body);
    }

    _currentView() {
      if (this._view) return this._view;
      const pending = previewBus.pendingDraft;
      if (this._draftCreate && pending && this._config.template === pending.name && !this._current()) return VIEW_CREATE;
      if (this._config.template) return VIEW_CARD;
      if (this._config.paste) return VIEW_CREATE;
      return VIEW_HOME;
    }

    _render() {
      if (!this._hass || this._headless) return;
      const lang = this._lang();
      this._lastLang = lang;
      this._built = true;
      const root = this.shadowRoot;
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
      this._renderDeclutteringOffer(root, lang);
      const view = this._currentView();
      this._syncSaveButton();
      if (view === VIEW_CARD) root.appendChild(this._renderCard(lang));
      else if (view === VIEW_CREATE) root.appendChild(this._renderCreate(lang));
      else if (view === VIEW_PICK) root.appendChild(this._renderPick(lang));
      else root.appendChild(this._renderHome(lang));
      if (this._manage) this._renderManagePopup();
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
        if (this._draftCreate) {
          this._draftCreate = null;
          setPendingDraft(null);
          if (this._config.template && !this._templateByName(this._config.template)) {
            this._view = null;
            this._changed(Object.assign({}, this._config, { template: "" }));
          }
        }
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
      if (count && admin) {
        box.appendChild(this._el("div", { class: "links" }, [this._link(t(lang, "manageTemplates"), () => this._go(VIEW_MANAGE))]));
      }
      return box;
    }

    // --- Création d'un template

    _renderCreate(lang) {
      const box = this._el("div");
      if (!this._config.paste) box.appendChild(this._backLink(lang));
      box.appendChild(this._el("h3", { text: t(lang, "createTitle") }));
      if (this._config.paste) box.appendChild(this._el("div", { class: "notice", text: t(lang, "pasteIntoCreate") }));

      const draft = this._draftCreate || { name: "", description: "", scope: this._defaultScope() };
      this._draftCreate = draft;
      this._hookSave();

      const nameInput = this._el("input", { class: "text", placeholder: t(lang, "namePlaceholder") });
      nameInput.value = draft.name;
      const nameState = this._el("div", { class: "help" });
      const syncName = () => {
        if (this._draftCreate !== draft) return; // création terminée ou abandonnée
        draft.name = nameInput.value.trim();
        let error = null;
        if (!draft.name) error = t(lang, "nameNeeded");
        else if (!NAME_RE.test(draft.name)) error = t(lang, "invalidName");
        else if (this._templateByName(draft.name)) error = tSub(lang, "nameTaken", { name: draft.name });
        nameState.textContent = error || t(lang, "nameHint");
        nameState.classList.toggle("err", !!error && !!draft.name);
        this._updatePendingDraft(error ? null : draft);
      };
      nameInput.addEventListener("input", syncName);
      box.appendChild(this._el("label", { class: "lbl", text: t(lang, "fieldName") }));
      box.appendChild(nameInput);
      box.appendChild(nameState);

      const descInput = this._el("input", { class: "text" });
      descInput.value = draft.description;
      descInput.addEventListener("input", function () {
        draft.description = descInput.value;
      });
      // état initial du nom (message, aperçu) une fois les champs posés
      setTimeout(syncName, 0);
      box.appendChild(this._el("label", { class: "lbl", text: t(lang, "fieldDescription") }));
      box.appendChild(descInput);

      box.appendChild(this._el("div", { class: "help", text: t(lang, "storageShared") }));

      box.appendChild(
        this._el("div", { class: "box" }, [this._el("h4", { text: t(lang, "createHelpTitle") }), this._el("div", { class: "help", text: t(lang, "createHelp") })])
      );
      return box;
    }

    // Sans template (accueil, choix, gestion, nom pas encore valide), le bouton
    // Enregistrer de la popup de Home Assistant n'a pas de sens : on le masque.
    _syncSaveButton(hide) {
      if (hide === undefined) hide = !this._config.template;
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

    // Nom valide : la carte pointe vers le futur template (Enregistrer devient actif)
    // et l'aperçu propose d'ajouter des cartes. Nom invalide : on revient à vide.
    _updatePendingDraft(draft) {
      const name = draft ? draft.name : "";
      // brouillon partagé par référence : description et stockage restent à jour
      if (draft) draft.paste = this._config.paste || null;
      setPendingDraft(draft || null);
      if ((this._config.template || "") === name) return;
      const next = Object.assign({}, this._config, { template: name });
      delete next.variables;
      this._changed(next);
      this._syncSaveButton();
    }

    // Enregistrer (Home Assistant) crée le template en cours s'il n'existe pas encore.
    // La carte collée est alors dans le template : elle est retirée de la carte.
    _hookSave() {
      const dialog = activeEditDialog();
      const params = dialog && dialog._params;
      if (!params || typeof params.saveCardConfig !== "function" || params.saveCardConfig.__declutterPlus) return;
      const original = params.saveCardConfig;
      const editor = this;
      const hooked = function (cardConfig) {
        const args = Array.from(arguments);
        const self = this;
        const pending = previewBus.pendingDraft;
        const next = clone(cardConfig);
        let used = false;
        // la carte peut être dans une pile
        if (pending && !editor._templateByName(pending.name)) {
          walkConfig(next, function (node) {
            if (!isTemplateCard(node) || node.template !== pending.name) return;
            delete node.paste;
            used = true;
          });
        }
        if (!used) return original.apply(self, args);
        return editor._createFromDraft(pending, []).then(function () {
          return original.apply(self, [next].concat(args.slice(1)));
        });
      };
      hooked.__declutterPlus = true;
      try {
        params.saveCardConfig = hooked;
      } catch (e) {}
    }

    // Crée le template en cours avec des cartes (carte collée en premier).
    _createFromDraft(pending, cards) {
      const list = (isObject(pending.paste) ? [pending.paste] : []).concat(cards);
      const ed = {
        originalName: null,
        originScope: null,
        name: pending.name,
        description: pending.description || "",
        kind: "card",
        scope: SCOPE_SHARED,
        card: { type: GRID_TYPE, cards: list.map(cleanCard) },
        vars: [],
        extraDefaults: {},
        fields: {},
        grid_options: null
      };
      return this._writeDraft(ed).then(function () {
        setPendingDraft(null);
        return ed;
      });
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
        if (!this._entry().error) box.appendChild(this._el("div", { class: "notice err", text: missingText(lang, this._entry(), this._config.template) }));
        box.appendChild(
          this._el("div", { class: "links" }, [
            this._link(t(lang, "changeTemplate"), () => this._go(VIEW_PICK)),
            isAdmin(this._hass) ? this._link(t(lang, "createTemplate"), () => this._go(VIEW_CREATE)) : null
          ])
        );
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

    _variableSchema(tpl) {
      const names = new Set(Object.keys(tpl.fields));
      collectVars(tpl.config).forEach(function (v) {
        names.add(v);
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
      box.appendChild(
        this._el("div", { class: "toolbar" }, [
          this._link(t(lang, "exportAll"), () => this._exportTemplates(Object.keys(this._templates()).sort())),
          this._link(t(lang, "importFile"), () => this._importFile())
        ])
      );

      if (this._usage === null) {
        this._usage = undefined;
        countAllTemplateUsages(this._hass, true).then(
          (usage) => {
            this._usage = usage;
            if (this._manage) this._renderManagePopup();
          },
          () => {
            this._usage = false; // comptage impossible
            if (this._manage) this._renderManagePopup();
          }
        );
      }

      const templates = this._templates();
      const names = Object.keys(templates).sort();
      if (!names.length) box.appendChild(this._el("div", { class: "help", text: t(lang, "noTemplates") }));
      names.forEach((name) => {
        const found = templates[name];
        const tpl = normalizeTemplate(found.raw);
        const open = this._manageOpen === name;
        const row = this._el("div", { class: "tpl-row" + (open ? " open" : "") });
        const cardCount = tpl && isStack(tpl.config) ? tpl.config.cards.length : 1;
        const sub = [tSub(lang, "cardsInTemplate", { count: cardCount })];
        if (this._usage) {
          const usage = this._usage.byName[name];
          sub.push(tSub(lang, "usedBy", { count: usage ? usage.cards : 0 }));
          if (this._usage.unread) sub.push(tSub(lang, "usagePartial", { count: this._usage.unread }));
        } else {
          sub.push(t(lang, this._usage === false ? "usageFailed" : "usageLoading"));
        }
        // aperçu du template (miniature mise en cache, créée quand elle est visible)
        const thumb = this._el("div", { class: "row-thumb" });
        if (tpl && tpl.kind === "card" && helpers) thumb.appendChild(this._thumbnail(name, tpl));
        else thumb.appendChild(this._el("div", { class: "none", text: tSub(lang, "noPreview", { kind: tpl ? tpl.kind : "?" }) }));
        row.appendChild(
          this._el("div", { class: "tpl-head" }, [
            thumb,
            this._el("div", { class: "grow" }, [
              this._el("div", { class: "current" }, [name, this._badge(lang, found.scope)]),
              this._el("div", { class: "tpl-sub", text: sub.join(" · ") })
            ]),
            this._el("div", { class: "tpl-actions" }, [
              this._link(t(lang, open ? "close" : "edit"), () => {
                this._manageOpen = open ? null : name;
                this._manageEdit = null;
                this._renderManagePopup();
              }),
              this._link(t(lang, "duplicate"), () => this._duplicateTemplate(name)),
              this._link(t(lang, "exportOne"), () => this._exportTemplates([name])),
              // original decluttering-card seul : rien à supprimer côté Declutter Plus
              found.scope === SCOPE_LEGACY ? null : this._link(t(lang, "remove"), () => this._deleteByName(name), "danger")
            ])
          ])
        );
        if (open && tpl) row.appendChild(this._renderTemplateDetail(lang, { name: name, found: found }, tpl));
        box.appendChild(row);
      });
      box.appendChild(this._renderTrash(lang));
      return box;
    }

    // --- Corbeille

    _renderTrash(lang) {
      if (this._trash === undefined) {
        this._trash = null;
        this._trashError = null;
        readTrash(this._hass)
          .then(
            (items) => {
              this._trash = items;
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
        let date = item.at;
        try {
          date = new Date(item.at).toLocaleString(lang);
        } catch (e) {}
        body.appendChild(
          this._el("div", { class: "trash-row" }, [
            this._el("div", { class: "grow" }, [
              this._el("div", { class: "name", text: item.name }),
              this._el("div", {
                class: "tpl-sub",
                text: [t(lang, item.reason === "modified" ? "trashModified" : "trashDeleted"), date]
                  .concat(item.library && item.library !== this._path() ? tSub(lang, "trashLibrary", { name: item.library }) : [])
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

    // Restaure dans la bibliothèque d'origine, qui n'est pas forcément celle de la
    // carte ouverte (inconnue pour les éléments les plus anciens : celle de la carte).
    _restoreFromTrash(item) {
      const lang = this._lang();
      if (!normalizeTemplate(item.raw)) return;
      const hass = this._hass;
      const path = item.library || this._path();
      const own = path === this._path();
      loadLibrary(hass, path).then((entry) => {
        if (entry.error) {
          this._notify(missingText(lang, entry), "err");
          return;
        }
        const exists = own ? this._templateByName(item.name) : hasVar(entry.templates, item.name);
        if (exists && !window.confirm(tSub(lang, "confirmRestore", { name: item.name }))) return;
        const chain = saveShared(
          hass,
          path,
          function (lib) {
            lib[item.name] = clone(item.raw);
          },
          { always: true }
        ).then(function () {
          // template déjà restauré : un échec ici laisse seulement l'élément dans la corbeille
          return removeFromTrash(hass, item.id).catch(function (e) {
            console.warn("[declutter-plus] trash item not removed", e);
          });
        });
        this._run(chain, tSub(lang, "restoredOne", { name: item.name }))
          .then(() => {
            this._trash = undefined;
            if (own) {
              this._manageEdit = null;
              this._manageOpen = item.name;
            }
            this._render();
          })
          .catch(() => {
            this._trash = undefined;
          });
      });
    }

    _clearTrash() {
      if (!window.confirm(t(this._lang(), "confirmTrashClear"))) return;
      this._run(writeTrash(this._hass, []), null)
        .then(() => {
          this._trash = undefined;
          this._render();
        })
        .catch(function () {});
    }

    // --- Dupliquer, exporter, importer

    _duplicateTemplate(name) {
      const lang = this._lang();
      const target = this._templateByName(name);
      if (!target) return;
      const copy = uniqueName(name + "_copy", this._templates());
      const raw = clone(target.found.raw);
      this._run(
        saveShared(this._hass, this._path(), function (lib) {
          lib[copy] = raw;
        }),
        tSub(lang, "duplicated", { name: copy })
      )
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
        if (NAME_RE.test(name) && normalizeTemplate(source[name])) valid[name] = source[name];
        else skipped++;
      });
      const names = Object.keys(valid);
      if (!names.length) {
        this._notify(t(lang, "importNone"), "err");
        return;
      }
      const existing = this._templates();
      const conflicts = names.filter(function (name) {
        return existing[name] && JSON.stringify(existing[name].raw) !== JSON.stringify(valid[name]);
      });
      const overwrite =
        !conflicts.length ||
        window.confirm(tSub(lang, "importConflict", { count: conflicts.length, names: conflicts.slice(0, 10).join(", ") + (conflicts.length > 10 ? "…" : "") }));
      const taken = Object.assign({}, existing);
      // template déplié remplacé par l'import : son brouillon porte sur l'ancienne version
      if (overwrite && this._manageEdit && conflicts.indexOf(this._manageEdit.name) !== -1) this._manageEdit = null;
      const chain = saveShared(
        this._hass,
        this._path(),
        function (lib) {
          Object.assign(taken, lib);
          names.forEach(function (name) {
            let target = name;
            if (!overwrite && conflicts.indexOf(name) !== -1) target = uniqueName(name + "_import", taken);
            taken[target] = true;
            lib[target] = clone(valid[name]);
          });
        },
        { always: true }
      );
      const message = tSub(lang, "importDone", { count: names.length }) + (skipped ? " " + tSub(lang, "importSkipped", { count: skipped }) : "");
      this._run(chain, message)
        .then(() => {
          this._trash = undefined;
          this._render();
        })
        .catch(function () {});
    }

    // Brouillon de la popup de gestion : les changements (nom, description,
    // variables) ne sont écrits qu'au clic sur Enregistrer. Template modifié entre-temps
    // (import, autre onglet) : on repart de sa nouvelle version, sauf saisie en cours.
    _manageDraft(target) {
      const edit = this._manageEdit;
      const source = JSON.stringify(target.found.raw);
      if (edit && edit.name === target.name && (edit.source === source || this._draftSignature(edit.ed) !== edit.original)) return edit;
      const given = target.name === this._config.template ? this._config.variables : {};
      const ed = draftFromTemplate(target.name, target.found, given);
      this._manageEdit = { name: target.name, source: source, ed: ed, original: this._draftSignature(ed) };
      return this._manageEdit;
    }

    _draftSignature(ed) {
      return JSON.stringify([
        ed.name,
        ed.description || "",
        ed.vars.map(function (v) {
          return [v.name, v.path];
        })
      ]);
    }

    _renderTemplateDetail(lang, target, tpl) {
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
            this._link(t(lang, "moveToSystem"), () => this._move(target.name, SCOPE_SHARED))
          ])
        );
      }
      box.appendChild(this._el("label", { class: "lbl", text: t(lang, "fieldDescription") }));
      box.appendChild(descInput);

      if (tpl.kind === "card") box.appendChild(this._renderTemplateVariables(lang, target, ed));
      else box.appendChild(this._el("div", { class: "help", text: tSub(lang, "nonCardHelp", { kind: tpl.kind }) }));

      box.appendChild(actions);
      refresh();
      box.appendChild(this._renderPlaces(lang, target.name));

      if (target.name !== this._config.template) {
        box.appendChild(this._el("div", { class: "links" }, [this._link(t(lang, "useInCard"), () => this._select(target.name))]));
      }
      return box;
    }

    // Dashboards et vues où le template est utilisé (liens ouverts dans un nouvel onglet)
    _renderPlaces(lang, name) {
      const box = this._el("div");
      box.appendChild(this._el("h4", { text: t(lang, "usedIn") }));
      if (!this._usage) {
        box.appendChild(this._el("div", { class: "help", text: t(lang, this._usage === false ? "usageUnknown" : "usageLoading") }));
        return box;
      }
      const places = (this._usage.byName[name] || { places: [] }).places;
      const list = this._el("ul", { class: "places" });
      places.forEach((place) => {
        const dash = dashboardName(this._hass, place.dashboard, place.dashboardTitle);
        const link = this._el("a", { href: place.url, target: "_blank", rel: "noopener", text: dash + " › " + place.view });
        list.appendChild(this._el("li", null, [link, " · " + tSub(lang, "cardsInTemplate", { count: place.cards })]));
      });
      if (places.length) box.appendChild(list);
      if (this._usage.unread) box.appendChild(this._el("div", { class: "help err", text: tSub(lang, "usagePartial", { count: this._usage.unread }) }));
      else if (!places.length) box.appendChild(this._el("div", { class: "help", text: t(lang, "usedNowhere") }));
      return box;
    }

    _saveManageEdit() {
      const lang = this._lang();
      const edit = this._manageEdit;
      if (!edit) return;
      const ed = edit.ed;
      if (!NAME_RE.test(ed.name)) {
        this._notify(t(lang, "invalidName"), "err");
        return;
      }
      const renamed = ed.name !== edit.name;
      if (renamed && this._templateByName(ed.name) && !window.confirm(tSub(lang, "confirmOverwrite", { name: ed.name }))) return;
      const write = () => {
        // liste des dashboards lue avant d'écrire : si elle est illisible, rien ne change
        const chain = renamed
          ? listDashboards(this._hass).then((dashboards) =>
              this._writeDraft(ed).then(() =>
                renameCardsEverywhere(this._hass, dashboards, edit.name, ed.name, this._path(), this._lovelaceObj(), this._heldConfigs())
              )
            )
          : this._writeDraft(ed);
        let result = null;
        this._run(
          chain.then(function (r) {
            result = r;
          }),
          t(lang, "saved")
        )
          .then(() => {
            if (renamed && this._config.template === edit.name) this._changed(Object.assign({}, this._config, { template: ed.name }));
            this._manageEdit = null;
            this._manageOpen = ed.name;
            this._usage = null;
            if (result) {
              const failed = result.failed ? " " + tSub(lang, "renameFailed", { failed: result.failed, names: result.names.join(", ") }) : "";
              this._notify(tSub(lang, "renamedCards", result) + failed, failed ? "err" : "ok");
              return;
            }
            this._render();
          })
          .catch(function () {});
      };
      if (!renamed) {
        write();
        return;
      }
      // renommer casse les autres cartes qui utilisent l'ancien nom : confirmer
      describeUsage(this._hass, lang, edit.name).then((usage) => {
        if (window.confirm(tSub(lang, "confirmRename", { old: edit.name, name: ed.name, usage: usage }))) write();
      });
    }

    // Variables du template : liste (✕ pour retirer) et « Rendre un réglage variable… »,
    // appliquées au brouillon (enregistrées avec Enregistrer)
    _renderTemplateVariables(lang, target, ed) {
      const box = this._el("div");
      box.appendChild(this._el("div", { class: "help", text: t(lang, "templateVarsHelp") }));
      const chips = this._el("div", { class: "chips" });
      ed.vars.forEach((v) => {
        const remove = this._el("button", { type: "button", title: tSub(lang, "removeVar", { name: v.name }), text: "✕" });
        remove.addEventListener("click", () => {
          ed.vars = ed.vars.filter(function (x) {
            return !samePath(x.path, v.path);
          });
          this._renderManagePopup();
        });
        chips.appendChild(this._el("span", { class: "chip" }, [v.name + " ", this._el("code", { text: v.path.join(".") }), remove]));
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
          const taken = ed.vars.map((x) => x.name).concat(Object.keys(ed.extraDefaults));
          ed.vars.push({ name: suggestVarName(leaf.path, taken), path: leaf.path, label: "" });
          this._renderManagePopup();
        });
        box.appendChild(pick);
      }
      return this._fold("tpl-vars-" + target.name, lang, "templateVars", box);
    }

    // À chaque ouverture (administrateur), sauf « Ne plus demander »
    _checkDecluttering(hass) {
      if (!isAdmin(hass)) return;
      Promise.all([readPrefs(hass), scanDeclutteringTemplates(hass), readDeclCopied(hass), loadLibrary(hass, this._path())])
        .then(([prefs, scan, copied]) => {
          if (prefs.skip_decluttering_import) return;
          this._prefs = prefs;
          // anciennes copies notées dans les préférences de l'utilisateur (≤ 2.0.2)
          this._declCopied = Object.assign({}, prefs.decluttering_copied, copied);
          this._decl = scan;
          this._render();
        })
        .catch(function (e) {
          console.warn("[declutter-plus] decluttering-card scan failed", e);
        });
    }

    _renderDeclutteringOffer(root, lang) {
      if (!this._decl || this._declHidden || !isAdmin(this._hass)) return;
      const pending = pendingDecluttering(this._decl, this._entry().templates, this._declCopied);
      const count = Object.keys(pending).length;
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
        this._declHidden = true;
        if (never.checked) writePrefs(this._hass, Object.assign({}, this._prefs, { skip_decluttering_import: true })).catch(function () {});
        this._render();
      });
      box.appendChild(this._el("div", { class: "actions" }, [later, copy]));
      root.appendChild(box);
    }

    _copyDecluttering(pending, never) {
      const lang = this._lang();
      const names = Object.keys(pending);
      const chain = saveShared(this._hass, this._path(), function (lib) {
        names.forEach(function (name) {
          let target = name;
          if (hasVar(lib, name) && JSON.stringify(lib[name]) !== JSON.stringify(pending[name])) {
            target = uniqueName(name + DECLUTTERING_SUFFIX, lib);
          }
          lib[target] = clone(pending[name]);
        });
      }).then(() => {
        // mémorise les copies pour tous les administrateurs : même modifiée
        // ensuite, une copie n'est plus reproposée
        const added = {};
        names.forEach(function (name) {
          added[name] = fingerprint(pending[name]);
        });
        this._declCopied = Object.assign({}, this._declCopied, added);
        const writes = [addDeclCopied(this._hass, added).catch(function () {})];
        if (never) {
          this._prefs = Object.assign({}, this._prefs, { skip_decluttering_import: true });
          writes.push(writePrefs(this._hass, this._prefs).catch(function () {}));
        }
        return Promise.all(writes);
      });
      this._declHidden = true;
      this._run(chain, tSub(lang, "declCopied", { count: names.length })).catch(function () {});
    }

    // Templates encore dans l'ancien dashboard : proposer une copie, jamais imposée
    _renderLegacy(box, lang) {
      const entry = this._entry();
      if (!isAdmin(this._hass) || !entry.legacy) return;
      const count = Object.keys(entry.templates).length;
      box.appendChild(
        this._el("div", { class: "box" }, [
          this._el("div", { class: "help", text: tSub(lang, "legacyFound", { count: count }) }),
          this._el("div", { class: "help", text: t(lang, "legacyCopyHelp") }),
          this._link(t(lang, "legacyCopy"), () => {
            this._run(copyLegacyToSystem(this._hass, entry.path), null)
              .then((result) => {
                const key = { deleted: "legacyCopied", cleaned: "legacyCleaned", already: "legacyAlready", kept: "legacyNotDeleted" }[result.outcome];
                this._notify(tSub(lang, key, { count: result.count, path: entry.path }), result.outcome === "kept" ? "err" : "ok");
              })
              .catch(function () {});
          })
        ])
      );
    }

    // Stockage partagé vide mais sauvegarde disponible : proposer la restauration
    _renderBackup(box, lang) {
      const entry = this._entry();
      if (!isAdmin(this._hass) || !entry.loaded || entry.error || entry.legacy || Object.keys(entry.templates).length) return;
      if (this._backup === undefined) {
        this._backup = null;
        readBackup(this._hass, entry.path).then((backup) => {
          this._backup = backup;
          if (backup) this._render();
        });
        return;
      }
      const backup = this._backup;
      if (!backup) return;
      const count = Object.keys(backup.templates).length;
      let date = backup.saved_at;
      try {
        date = new Date(backup.saved_at).toLocaleString(lang);
      } catch (e) {}
      box.appendChild(this._el("div", { class: "notice err", text: tSub(lang, "backupFound", { count: count, date: date }) }));
      box.appendChild(
        this._link(t(lang, "backupRestore"), () => {
          const chain = saveShared(this._hass, entry.path, function (lib) {
            Object.keys(backup.templates).forEach(function (name) {
              lib[name] = clone(backup.templates[name]);
            });
          });
          this._run(chain, tSub(lang, "restored", { count: count }))
            .then(() => {
              this._backup = undefined;
            })
            .catch(function () {});
        })
      );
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
          .forEach((name, idx) => {
            const found = templates[name];
            const tpl = normalizeTemplate(found.raw);
            const tile = this._el("div", { class: "tile" + (name === this._config.template ? " sel" : "") });
            const thumb = this._el("div", { class: "thumb" });
            if (tpl && tpl.kind === "card" && helpers && idx < PREVIEW_LIMIT) {
              thumb.appendChild(this._thumbnail(name, tpl));
            } else {
              thumb.appendChild(this._el("div", { class: "none", text: tSub(lang, "noPreview", { kind: tpl ? tpl.kind : "?" }) }));
            }
            tile.appendChild(thumb);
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

    // Miniature d'un template : réutilisée tant que le template ne change pas, et
    // créée seulement quand elle devient visible (puis rafraîchie avec hass).
    _thumbnail(name, tpl) {
      const config = renderTemplate(tpl, {}).config;
      const key = name + ":" + JSON.stringify(config);
      let scale = this._thumbs.get(key);
      if (!scale) {
        scale = this._el("div", { class: "scale" });
        this._thumbs.set(key, scale);
        this._trimThumbs();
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

    // Cache borné : les plus anciennes miniatures sont oubliées
    _trimThumbs() {
      while (this._thumbs.size > THUMB_CACHE_MAX) {
        const oldest = this._thumbs.keys().next().value;
        const scale = this._thumbs.get(oldest);
        if (scale && scale._observer) scale._observer.disconnect();
        this._thumbs.delete(oldest);
      }
    }

    _select(name) {
      const next = Object.assign({}, this._config, { template: name });
      delete next.paste;
      const found = this._templates()[name];
      const tpl = found && normalizeTemplate(found.raw);
      if (tpl && this._config.variables) {
        // garde les variables encore utilisées par le nouveau template
        const used = collectVars(tpl.config);
        Object.keys(tpl.defaults).forEach(function (k) {
          used.add(k);
        });
        const kept = {};
        const given = listToObject(this._config.variables);
        Object.keys(given).forEach(function (k) {
          if (used.has(k)) kept[k] = given[k];
        });
        if (Object.keys(kept).length) next.variables = kept;
        else delete next.variables;
      }
      this._message = null;
      this._view = null;
      if (this._manage) {
        this._manage.dialog.remove();
        this._manage = null;
        this._manageOpen = null;
      }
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
        Object.keys(value).forEach(function (k) {
          if (value[k] === "" || value[k] === undefined || value[k] === null) delete value[k];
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

    _run(promise, successText) {
      const lang = this._lang();
      this._setBusy(true);
      return Promise.resolve(promise).then(
        () => {
          this._setBusy(false);
          this._notify(successText, "ok");
        },
        (err) => {
          this._setBusy(false);
          this._notify(errorText(lang, err), "err");
          throw err;
        }
      );
    }

    // Écriture en cours : panneau et popup de gestion inactifs (pas de double clic)
    _setBusy(busy) {
      this._busy = busy;
      this.toggleAttribute("inert", busy);
      this.style.opacity = busy ? "0.6" : "";
      if (this._manage) this._manage.dialog.toggleAttribute("inert", busy);
    }

    // Écrit le brouillon dans le stockage système, en retirant l'ancienne version
    // si le nom a changé ou si elle était dans l'ancien stockage local.
    // Un template decluttering-card n'est jamais retiré de son dashboard.
    _writeDraft(ed) {
      const raw = draftToRaw(ed);
      const newName = ed.name;
      const origin = ed.originScope;
      const orig = ed.originalName;
      const lovelace = this._lovelaceObj();
      const extra = this._heldConfigs();
      const leavesLocal = orig && origin === SCOPE_LOCAL;
      if (leavesLocal && !lovelace) return Promise.reject(new Error("dashboard unavailable"));
      const path = this._path();
      const renamed = origin === SCOPE_SHARED && orig && orig !== newName;
      // version de l'ancien stockage local : dans la corbeille avant d'être retirée
      const before = leavesLocal ? localTemplates(this._dashConfig()).local[orig] : undefined;
      const trash = before !== undefined && JSON.stringify(before) !== JSON.stringify(raw) ? [trashItem(path, newName, before, "modified")] : [];
      let chain = saveShared(
        this._hass,
        path,
        function (lib) {
          if (renamed) {
            delete lib[orig];
            // cartes Declutter Plus imbriquées dans d'autres templates
            Object.keys(lib).forEach(function (k) {
              renameTemplateRefs(lib[k], orig, newName, path);
            });
          }
          lib[newName] = raw;
        },
        { noTrash: renamed ? [orig] : [], trash: trash }
      );
      if (leavesLocal) {
        chain = chain.then(function () {
          return saveLocal(lovelace, extra, function (local) {
            delete local[orig];
          });
        });
      }
      return chain.then(function () {
        ed.originalName = newName;
        ed.originScope = SCOPE_SHARED;
      });
    }

    // Configs du dashboard tenues par l'éditeur et la boîte d'édition : HA les
    // enregistre telles quelles à la fermeture.
    _heldConfigs() {
      const dialog = activeEditDialog();
      const params = dialog && dialog._params;
      return [this.lovelace].concat((params && params.lovelaceConfig) || []);
    }

    _exists(name, scope) {
      if (scope === SCOPE_SHARED) return hasVar(this._entry().templates, name);
      const loc = localTemplates(this._dashConfig());
      return hasVar(loc.local, name) || hasVar(loc.legacy, name);
    }

    _move(name, scope) {
      const lang = this._lang();
      this._manageEdit = null;
      const current = this._templateByName(name);
      if (!current) return;
      const given = name === this._config.template ? this._config.variables : {};
      const ed = draftFromTemplate(current.name, current.found, given);
      if (this._exists(ed.name, scope) && !window.confirm(tSub(lang, "confirmOverwrite", { name: ed.name }))) {
        this._render();
        return;
      }
      ed.scope = scope;
      this._run(this._writeDraft(ed), t(lang, "saved")).catch(function () {});
    }

    _defaultScope() {
      return SCOPE_SHARED;
    }

    // --- Actions de l'aperçu (boutons à droite)

    _previewAction(action, payload) {
      const lang = this._lang();
      const index = payload && typeof payload.index === "number" ? payload.index : 0;
      if (this._busy) return; // écriture en cours : ignorer le double clic
      if (!isAdmin(this._hass) && action !== "copy") {
        this._notify(t(lang, "adminOnly"), "err");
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
      else if (action === "resize") this._resizeCard(index, payload.gridOptions);
      else if (action === "move") this._moveCard(index, payload.to);
      else if (action === "importSection") this._chooseSection();
    }

    _dialogFailed(result) {
      if (result && result.ok) return;
      const message = tSub(this._lang(), "dialogUnavailable", { reason: (result && result.reason) || "?" });
      console.warn("[declutter-plus] " + message);
      showToast(message);
      this._notify(message, "err");
    }

    _addCard() {
      const lang = this._lang();
      const ownConfig = Object.assign({ type: "custom:" + CARD_TAG }, this._config);
      const editor = this;
      const current = this._current();
      if (current && normalizeTemplate(current.found.raw).kind === "card") {
        // ajoute la carte à la fin du template affiché ; brouillon neuf à chaque essai,
        // sinon un enregistrement raté puis réessayé l'ajouterait deux fois
        const base = draftFromTemplate(current.name, current.found, this._config.variables);
        openNativeCardDialog({
          hass: this._hass,
          mode: "add",
          ownConfig: ownConfig,
          onSave: function (card) {
            const ed = clone(base);
            insertDraftCard(ed, draftCards(ed).length, card);
            return editor._writeDraft(ed).then(function () {
              return Object.assign({}, ownConfig);
            }, function (err) {
              throw new Error(errorText(lang, err));
            });
          }
        }).then(this._dialogFailed.bind(this));
        return;
      }
      const pending = previewBus.pendingDraft;
      if (pending && pending.name === this._config.template) {
        openNativeCardDialog({
          hass: this._hass,
          mode: "add",
          ownConfig: ownConfig,
          onSave: function (card) {
            return editor._createFromDraft(pending, [card]).then(function () {
              const next = Object.assign({}, ownConfig, { template: pending.name });
              delete next.paste;
              return next;
            }, function (err) {
              throw new Error(errorText(lang, err));
            });
          }
        }).then(this._dialogFailed.bind(this));
        return;
      }
      let name = null;
      openNativeCardDialog({
        hass: this._hass,
        mode: "add",
        ownConfig: ownConfig,
        onSave: function (card) {
          name = name || uniqueName(card.type, editor._templates());
          const ed = draftFromCard(card, name, editor._defaultScope());
          return editor._writeDraft(ed).then(function () {
            const next = Object.assign({}, ownConfig, { template: ed.name });
            delete next.paste;
            const values = draftValues(ed);
            if (Object.keys(values).length) next.variables = values;
            else delete next.variables;
            return next;
          }, function (err) {
            throw new Error(errorText(lang, err));
          });
        }
      }).then(this._dialogFailed.bind(this));
    }

    _editCard(index) {
      const lang = this._lang();
      const editor = this;
      const ownConfig = Object.assign({ type: "custom:" + CARD_TAG }, this._config);
      let base;
      if (this._config.paste && !this._config.template) {
        base = draftFromCard(this._config.paste, uniqueName(this._config.paste.type, this._templates()), this._defaultScope());
      } else {
        const current = this._current();
        if (!current) return;
        base = draftFromTemplate(current.name, current.found, this._config.variables);
        if (base.kind !== "card") {
          this._notify(tSub(lang, "nonCardHelp", { kind: base.kind }), "err");
          return;
        }
      }
      const cards = draftCards(base);
      if (!cards[index]) index = 0;
      openNativeCardDialog({
        hass: this._hass,
        mode: "edit",
        card: cards[index],
        ownConfig: ownConfig,
        onSave: function (card) {
          const ed = clone(base); // brouillon neuf à chaque essai
          const isNew = !ed.originalName;
          const lost = replaceDraftCard(ed, index, card);
          return editor._writeDraft(ed).then(function () {
            // après le message « Enregistré » de HA, qui le remplacerait
            if (lost.length) setTimeout(showToast, NOTICE_DELAY_MS, tSub(lang, "varsRemoved", { names: lost.join(", ") }));
            const next = Object.assign({}, ownConfig, { template: ed.name });
            delete next.paste;
            if (isNew) {
              const values = draftValues(ed);
              if (Object.keys(values).length) next.variables = values;
            }
            return next;
          }, function (err) {
            throw new Error(errorText(lang, err));
          });
        }
      }).then(this._dialogFailed.bind(this));
    }

    _savePaste() {
      const lang = this._lang();
      const paste = this._config.paste;
      if (!isObject(paste)) return;
      const ed = draftFromCard(paste, uniqueName(paste.type, this._templates()), this._defaultScope());
      this._run(this._writeDraft(ed), t(lang, "saved"))
        .then(() => {
          const next = Object.assign({}, this._config, { template: ed.name });
          delete next.paste;
          const values = draftValues(ed);
          if (Object.keys(values).length) next.variables = values;
          this._changed(next);
          this._render();
        })
        .catch(function () {});
    }

    // Message de confirmation : type Declutter Plus, stockage et utilisations
    _confirmTemplate(key, current) {
      const lang = this._lang();
      const where = t(lang, current.found.scope === SCOPE_SHARED ? "whereShared" : "whereLocal");
      return describeUsage(this._hass, lang, current.name).then(function (usage) {
        return window.confirm(tSub(lang, key, { name: current.name, where: where, usage: usage }));
      });
    }

    _removeCard(index) {
      const lang = this._lang();
      const current = this._current();
      if (current) {
        const ed = draftFromTemplate(current.name, current.found, this._config.variables);
        if (removeDraftCard(ed, index)) {
          this._confirmTemplate("confirmRemoveCard", current).then((ok) => {
            if (ok) this._run(this._writeDraft(ed), t(lang, "saved")).catch(function () {});
          });
          return;
        }
      }
      this._deleteTemplate();
    }

    // Petite popup native (<dialog> modal : passe au-dessus de la boîte de HA)
    _chooseSection() {
      const lang = this._lang();
      const sections = listDashboardSections(this._dashConfig(), lang);
      const dialog = document.createElement("dialog");
      dialog.style.cssText =
        "padding:0;border:none;border-radius:24px;width:min(520px,94vw);max-height:80vh;overflow:auto;" +
        "background:var(--card-background-color,#fff);color:var(--primary-text-color);font-family:var(--ha-font-family-body,Roboto,sans-serif)";
      const host = document.createElement("div");
      const root = host.attachShadow({ mode: "open" });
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
      const close = () => {
        try {
          dialog.close();
        } catch (e) {}
        dialog.remove();
      };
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
      dialog.appendChild(host);
      dialog.addEventListener("cancel", (ev) => {
        ev.preventDefault();
        close();
      });
      holdEscape(dialog);
      document.body.appendChild(dialog);
      try {
        dialog.showModal();
      } catch (e) {
        dialog.setAttribute("open", "");
      }
    }

    // Copie les cartes d'une section dans le template affiché, ou en crée un.
    _importCards(section) {
      const lang = this._lang();
      const current = this._current();
      const cards = section.cards.map(clone);
      const pending = previewBus.pendingDraft;
      if (!current && pending && pending.name === this._config.template) {
        // la création se termine ici : ne plus revenir sur l'écran de création
        this._draftCreate = null;
        this._view = null;
        this._run(this._createFromDraft(pending, cards), tSub(lang, "imported", { count: cards.length }))
          .then(() => {
            const next = Object.assign({}, this._config, { template: pending.name });
            delete next.paste;
            this._changed(next);
            this._render();
          })
          .catch(function () {});
        return;
      }
      let ed;
      const isNew = !current || normalizeTemplate(current.found.raw).kind !== "card";
      if (!isNew) {
        ed = draftFromTemplate(current.name, current.found, this._config.variables);
      } else {
        const base = String(section.title).toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "section";
        // une section se copie en grille, cartes telles quelles (largeur, visibilité)
        ed = draftFromCard({ type: GRID_TYPE, cards: [] }, uniqueName(base, this._templates()), this._defaultScope());
      }
      cards.forEach(function (card) {
        const index = draftCards(ed).length;
        insertDraftCard(ed, index, card);
      });
      this._run(this._writeDraft(ed), tSub(lang, "imported", { count: section.cards.length }))
        .then(() => {
          const next = Object.assign({}, this._config, { template: ed.name });
          delete next.paste;
          if (isNew) delete next.variables;
          this._changed(next);
          this._render();
        })
        .catch(function () {});
    }

    _moveCard(from, to) {
      const current = this._current();
      if (!current || typeof to !== "number") return;
      const ed = draftFromTemplate(current.name, current.found, this._config.variables);
      if (!moveDraftCard(ed, from, to)) return;
      this._run(this._writeDraft(ed), null).catch(function () {});
    }

    _resizeCard(index, gridOptions) {
      const current = this._current();
      if (!current) return;
      const ed = draftFromTemplate(current.name, current.found, this._config.variables);
      if (!resizeDraftCard(ed, index, gridOptions)) return;
      this._run(this._writeDraft(ed), null).catch(function () {});
    }

    _duplicateCard(index) {
      const lang = this._lang();
      const current = this._current();
      if (!current) return;
      const ed = draftFromTemplate(current.name, current.found, this._config.variables);
      const cards = draftCards(ed);
      if (!cards[index]) return;
      insertDraftCard(ed, index + 1, clone(cards[index]));
      this._run(this._writeDraft(ed), t(lang, "saved")).catch(function () {});
    }

    _deleteTemplate() {
      if (this._config.paste && !this._config.template) {
        const next = Object.assign({}, this._config, { template: "" });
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
      this._confirmTemplate("confirmDelete", current).then((ok) => {
        if (ok) this._doDeleteTemplate(current);
      });
    }

    _deleteByName(name) {
      const target = this._templateByName(name);
      if (!target || target.found.scope === SCOPE_LEGACY) return;
      this._confirmTemplate("confirmDelete", target).then((ok) => {
        if (ok) this._doDeleteTemplate(target);
      });
    }

    // Retire le nom des stockages Declutter Plus (ancien stockage local, puis système),
    // chaque version passant d'abord par la corbeille ; l'original decluttering-card
    // n'est jamais touché.
    _doDeleteTemplate(current) {
      const lang = this._lang();
      const name = current.name;
      const hass = this._hass;
      const path = this._path();
      const lovelace = this._lovelaceObj();
      const local = localTemplates(this._dashConfig()).local;
      let chain = Promise.resolve();
      if (hasVar(local, name)) {
        chain = isLovelace(lovelace)
          ? addToTrash(hass, [trashItem(path, name, local[name], "deleted")]).then(() =>
              saveLocal(lovelace, this._heldConfigs(), function (templates) {
                delete templates[name];
              })
            )
          : Promise.reject(new Error("dashboard unavailable"));
      }
      if (hasVar(this._entry().templates, name)) {
        chain = chain.then(function () {
          return saveShared(hass, path, function (lib) {
            delete lib[name];
          });
        });
      }
      this._run(chain, t(lang, "deleted"))
        .then(() => {
          if (this._manageOpen === name) this._manageOpen = null;
          this._usage = null;
          this._trash = undefined;
          if (this._config.template === name) {
            const next = Object.assign({}, this._config, { template: "" });
            delete next.variables;
            this._changed(next);
          }
          this._render();
        })
        .catch(function () {});
    }

    // Résout false s'il n'y a pas de carte à copier.
    _copyCard(index) {
      const lang = this._lang();
      const current = this._current();
      let card = null;
      if (current) {
        card = renderTemplate(normalizeTemplate(current.found.raw), listToObject(this._config.variables)).config;
        if (isStack(card)) card = card.cards[index] || card;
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
      const current = this._current();
      if (!card) {
        this._notify(t(lang, "pasteEmpty"), "err");
        return;
      }
      if (!current) {
        // création en cours : la carte collée termine le template, s'il a un nom
        const pending = previewBus.pendingDraft;
        if (pending && pending.name === this._config.template) this._importCards({ title: "", cards: [card] });
        else this._notify(t(lang, "nameNeeded"), "err");
        return;
      }
      const ed = draftFromTemplate(current.name, current.found, this._config.variables);
      insertDraftCard(ed, index + 1, card);
      this._run(this._writeDraft(ed), t(lang, "saved")).catch(function () {});
    }
  }

  // ---------------------------------------------------------------------------
  // Enregistrement

  function define(tag, cls) {
    if (!customElements.get(tag)) customElements.define(tag, cls);
  }

  define(CARD_TAG, DeclutterPlusCard);
  define(PASTE_TAG, DeclutterPlusPasteCard);
  define(ELEMENT_TAG, DeclutterPlusElement);
  define(ROW_TAG, DeclutterPlusRow);
  define(GRID_TAG, DeclutterPlusGrid);
  define(EDITOR_TAG, DeclutterPlusCardEditor);

  // Suggestion de template dans le sélecteur de cartes (HA 2026.6+)
  function entitySuggestion(hass, entityId) {
    const entry = libraries[SHARED_DASHBOARD];
    if (!entry || !entry.loaded) {
      loadLibrary(hass, SHARED_DASHBOARD);
      return null;
    }
    const lovelace = findLovelace(null);
    const templates = allTemplates(entry, lovelace && lovelace.config);
    const domain = String(entityId).split(".")[0];
    const names = Object.keys(templates).sort();
    for (let i = 0; i < names.length; i++) {
      const tpl = normalizeTemplate(templates[names[i]].raw);
      if (!tpl || tpl.kind !== "card") continue;
      const fieldNames = Object.keys(tpl.fields);
      for (let j = 0; j < fieldNames.length; j++) {
        const sel = isObject(tpl.fields[fieldNames[j]]) && tpl.fields[fieldNames[j]].selector;
        if (!isObject(sel) || !("entity" in sel)) continue;
        const spec = isObject(sel.entity) ? sel.entity : {};
        const domains = [].concat(spec.domain || []).concat(
          [].concat(spec.filter || []).reduce(function (acc, f) {
            return acc.concat((f && f.domain) || []);
          }, [])
        );
        if (domains.length && domains.indexOf(domain) === -1) continue;
        const variables = {};
        variables[fieldNames[j]] = entityId;
        return { label: names[i], config: { type: "custom:" + CARD_TAG, template: names[i], variables: variables } };
      }
    }
    return null;
  }

  const pickerLang = resolveLang(null);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: CARD_TAG,
    name: t(pickerLang, "cardName"),
    description: t(pickerLang, "cardDescription"),
    preview: false,
    documentationURL: "https://github.com/Flybrow/lovelace-declutter-plus",
    getEntitySuggestion: entitySuggestion
  });
  window.customCards.push({
    type: PASTE_TAG,
    name: t(pickerLang, "pasteName"),
    description: t(pickerLang, "pasteDescription"),
    preview: false,
    documentationURL: "https://github.com/Flybrow/lovelace-declutter-plus"
  });

  console.info("%c DECLUTTER-PLUS %c v" + VERSION + " (build " + BUILD + ") ", "color:#fff;background:#3f51b5;font-weight:700", "color:#3f51b5");
})();
