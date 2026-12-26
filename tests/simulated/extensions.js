"use strict";
// Extensions qui se servent aussi de la boîte d'édition de Home Assistant :
// - Bubble Card, cartes d'une pop-up : bubble-card-editor.js (_openStandaloneCardDialog,
//   _openStandaloneChildDialogInCurrentEditor, _reopenStandaloneParentDialog) et
//   standalone-dialog-bridge.js ;
// - card-mod : src/patch/hui-card-element-editor.ts.
const { changeAt, clone, wait } = require("./tools");

const popup = (cards, extra) => Object.assign({ type: "custom:bubble-card", card_type: "pop-up", hash: "#x", cards }, extra);

// Ouvre, à la place de la pop-up affichée par la boîte, l'éditeur de sa carte index. Bubble Card garde la
// pop-up en mémoire (ses autres cartes aussi) et la montre de nouveau, sans « dialog-closed », dès que
// Home Assistant ferme la boîte. at : place de la pop-up dans la carte affichée (pile).
async function openInPopup(u, index, at) {
  const { dialog } = u;
  const place = at || [];
  const original = dialog._cardConfig;
  // version enregistrée de la pop-up, gardée d'un éditeur à l'autre (getDialogSavedBaseline)
  const saved = dialog._params._originalCardConfig || (dialog.isDirtyState && dialog._dirtySlices.get("__default__").initial) || original;
  const parent = Object.assign({}, dialog._params, { cardConfig: original, _originalCardConfig: clone(saved) });
  let cards = place.reduce((node, key) => node[key], original).cards.slice();
  const section = { type: "grid", cards };
  const close = dialog.closeDialog;
  const isOwn = Object.hasOwn(dialog, "closeDialog");
  dialog.closeDialog = () => {
    if (isOwn) dialog.closeDialog = close;
    else delete dialog.closeDialog;
    if (!close.call(dialog)) return false;
    const config = changeAt(original, place, (x) => Object.assign({}, x, { cards }));
    // dans une pile, Bubble Card copie tout ; seule, ses autres cartes restent les mêmes objets
    const back = Object.assign({}, parent, { cardConfig: place.length ? clone(config) : config });
    dialog.showDialog(back).then(() => wait(16)).then(() => {
      // Enregistrer est actif si la pop-up en est différente (2026.10 et plus)
      const slice = dialog._params === back && dialog._dirtySlices && dialog._dirtySlices.get("__default__");
      if (slice) Object.assign(slice, { initial: clone(saved), normalizedInitial: clone(saved) });
    });
    return true;
  };
  const { _params } = dialog;
  dialog.showDialog({
    lovelaceConfig: { views: [{ path: "bubble-card-standalone", title: "Bubble Card", sections: [section] }] },
    sectionConfig: section,
    cardConfig: cards[index],
    saveCardConfig: async (card) => { cards = cards.map((x, i) => (i === index ? card : x)); },
    _bubbleDisallowStandalonePopup: true
  });
  await u.other(_params);
}

// « Migrer » : l'ancienne pop-up (une pile : la pop-up, puis ses cartes) devient une seule carte, dans le
// dashboard puis dans la boîte, rouverte avec les mêmes fonctions de Home Assistant
async function migratePopup(u) {
  const { c, dialog, path } = u;
  const { _params } = dialog;
  const { lovelace } = c.root;
  const [first, ...cards] = path.reduce((node, key) => node[key], lovelace.config).cards;
  const next = Object.assign({}, first, { cards });
  const config = changeAt(lovelace.config, path, () => next);
  await lovelace.saveConfig(config);
  dialog.showDialog(Object.assign({}, _params, { lovelace, lovelaceConfig: config, cardConfig: next }));
  await u.other(_params);
}

// Page où card-mod est installé : l'éditeur d'une carte reçoit une copie de sa config sans card_mod, remis
// dans chaque config qu'il rend. isOld : anciennes versions, qui le remettent aussi dans cette copie.
function installCardMod(c, isOld) {
  const { prototype } = c.w.customElements.get("hui-card-element-editor");
  const { _create, _handleUIConfigChanged } = prototype;
  const hidden = new WeakMap(); // éditeur d'une carte -> son card_mod
  prototype._create = function (type) {
    _create.call(this, type);
    const editor = this.configElement;
    if (!editor) return;
    const { setConfig } = editor;
    editor.setConfig = function (config) {
      const copy = clone(config);
      const { card_mod } = copy;
      hidden.set(editor, card_mod);
      delete copy.card_mod;
      setConfig.call(this, copy);
      if (isOld && card_mod) copy.card_mod = card_mod;
    };
  };
  prototype._handleUIConfigChanged = function (ev) {
    ev.detail.config.card_mod = hidden.get(this.configElement);
    _handleUIConfigChanged.call(this, ev);
  };
}

module.exports = { popup, openInPopup, migratePopup, installCardMod };
