"use strict";
// Boîtes de dialogue de Home Assistant : hui-dialog-create-card.ts, hui-dialog-edit-card.ts,
// hui-element-editor.ts, dirty-state-provider-mixin.ts et make-dialog-manager.ts.
const { changeAt, clone, deepFreeze, same, wait } = require("./tools");

const CLOSE_MS = 6; // durée de l'animation de fermeture

// add-card : à la fin de la section, ou de la vue. Avant 2026.11, path : [vue] ou [vue, section]
function appendAt(config, path, card) {
  const [view, section] = path;
  const full = typeof view !== "number" ? path : section === undefined ? ["views", view, "cards"] : ["views", view, "sections", section, "cards"];
  return changeAt(config, full, (cards) => (cards || []).concat([card]));
}

function defineCreateDialog(page) {
  const { w, showDialog, fire } = page;
  w.customElements.define("hui-dialog-create-card", class extends w.HTMLElement {
    async showDialog(params) { this._params = params; this._open = true; }
    closeDialog() { this._open = false; setTimeout(() => this._closed(), CLOSE_MS); return true; }
    _closed() { this._params = undefined; fire(this, "dialog-closed", { dialog: this.localName }); }
    // carte choisie dans la liste : son éditeur s'ouvre
    pick(config) {
      const { lovelaceConfig, path, saveConfig } = this._params;
      showDialog(this, "hui-dialog-edit-card", {
        lovelaceConfig, cardConfig: config, isNew: true, sectionConfig: { type: "grid", cards: [] },
        saveCardConfig: async (card) => { await saveConfig(appendAt(lovelaceConfig, path, card)); }
      });
      this.closeDialog();
    }
    // suggestion choisie : enregistrée sans éditeur ni message d'erreur
    async suggest(config) {
      const { lovelaceConfig, path, saveConfig } = this._params;
      await saveConfig(appendAt(lovelaceConfig, path, config));
      this.closeDialog();
    }
  });
}

function defineEditors(page) {
  const { w, doc, c, fire } = page;
  const def = (tag, cls) => w.customElements.define(tag, cls);

  // éditeur graphique d'un type de carte ; une carte personnalisée peut ne pas en avoir
  const guiEditor = (type) => {
    if (type.startsWith("custom:")) {
      const cls = w.customElements.get(type.slice(7));
      return cls && cls.getConfigElement ? cls.getConfigElement() : null;
    }
    return doc.createElement(/-stack$/.test(type) ? "hui-stack-card-editor" : "hui-form-editor");
  };
  def("hui-form-editor", class extends w.HTMLElement { setConfig(config) { this._config = config; } });

  // ha-yaml-editor.ts : la valeur de départ n'est lue qu'à la création
  def("ha-yaml-editor", class extends w.HTMLElement {
    setValue(v) { this.shown = clone(v); this.sets = (this.sets || 0) + 1; }
  });

  // hui-element-editor.ts et hui-typed-element-editor.ts : l'éditeur graphique n'est recréé
  // que si le type de la carte change ; sinon le même reçoit la nouvelle config
  def("hui-card-element-editor", class extends w.HTMLElement {
    constructor() { super(); this.attachShadow({ mode: "open" }); this._gui = true; this.configElement = null; }
    get GUImode() { return this._gui; }
    set GUImode(gui) { this._gui = gui; this._show(); }
    get value() { return this._config; }
    set value(config) {
      if (this._config && same(config, this._config)) return;
      this._config = config;
      if (config.type !== this._type) this._create(String(config.type));
      if (this.configElement) this.configElement.setConfig(config);
      Promise.resolve().then(() => fire(this, "config-changed", { config: this._config }));
    }
    _create(type) {
      this._type = type;
      const editor = guiEditor(type);
      this.configElement = editor;
      if (editor) {
        editor.hass = c.hass;
        editor.lovelace = this.lovelace;
        editor.addEventListener("config-changed", (ev) => this._handleUIConfigChanged(ev));
      } else this._gui = false;
      this._show();
    }
    _handleUIConfigChanged(ev) {
      ev.stopPropagation();
      if (!this._gui) return;
      const { config } = ev.detail; // sans copie, comme HA
      Object.keys(config).forEach((key) => { if (config[key] === undefined) delete config[key]; });
      this.value = config;
    }
    // onglets Visibilité et Mise en page (other), ou retour à l'onglet de la carte : l'éditeur
    // de la carte est retiré de la page puis remis tel quel, sans setConfig
    tab(other) {
      this._other = other ? doc.createElement("ha-form") : null;
      this._show();
    }
    _show() {
      if (this._gui) this.yaml = null;
      else if (!this.yaml) {
        this.yaml = doc.createElement("ha-yaml-editor");
        this.yaml.shown = clone(this._config);
      }
      const shown = this._other || (this._gui ? this.configElement : this.yaml);
      if (this.shadowRoot.firstChild !== shown) this.shadowRoot.replaceChildren(...(shown ? [shown] : []));
    }
  });

  // hui-stack-card-editor.ts : un onglet par carte, chacun avec son éditeur
  def("hui-stack-card-editor", class extends w.HTMLElement {
    constructor() { super(); this.attachShadow({ mode: "open" }); this.selected = 0; }
    setConfig(config) { this._config = config; this._show(); }
    select(index) { this.selected = index; this._show(); }
    get inner() { return this.child ? this.child.configElement : null; }
    _show() {
      const { cards } = this._config;
      const key = this.selected + "-" + cards.length;
      if (key !== this.key) {
        this.key = key;
        const child = cards[this.selected] ? doc.createElement("hui-card-element-editor") : null;
        this.child = child;
        if (child) {
          child.lovelace = this.lovelace;
          child.addEventListener("config-changed", (ev) => {
            ev.stopPropagation();
            const next = [...this._config.cards];
            next[this.selected] = ev.detail.config;
            this._config = Object.assign({}, this._config, { cards: next });
            fire(this, "config-changed", { config: this._config });
          });
        }
        this.shadowRoot.replaceChildren(...(child ? [child] : []));
      }
      if (this.child) this.child.value = cards[this.selected];
    }
  });
}

// Boîte d'édition. profile "2026.6" : suivi « modifié » par _dirty ; ensuite : _dirtySlices.
function defineEditDialog(page, profile) {
  const { w, doc, c, fire } = page;
  const loaded = new Set(); // cartes natives dont le code est chargé

  class EditDialog extends w.HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._dirtySlices = new Map();
      this.history = [];
      this.holder = null; // hui-card-element-editor
      this.preview = null; // carte de l'aperçu
    }
    // éditeur affiché, ou null en mode code et dans un autre onglet
    get editor() {
      const editor = this.holder && this.holder.configElement;
      return editor && editor.isConnected ? editor : null;
    }
    get yaml() { return this.holder ? this.holder.yaml : null; }
    _normalizeEffective(v) { return v; }
    _publishContext() {}
    get isDirtyState() { return [...this._dirtySlices.values()].some((x) => !same(x.initial, x.current)); }
    get isEffectiveDirtyState() { return [...this._dirtySlices.values()].some((x) => !same(x.normalizedInitial, x.current)); }
    async showDialog(params) {
      this._params = params;
      this._open = true;
      this._cardConfig = deepFreeze(params.cardConfig);
      this.history.push(this._cardConfig && this._cardConfig.type);
      this._update();
      // getCardDefaultConfig : la classe de la carte, déjà là (microtâches) sauf si c'est une carte native pas
      // encore utilisée
      const { type } = this._cardConfig || {};
      if (!type || /^custom:/.test(type) || loaded.has(type)) await null;
      else await wait(1);
      loaded.add(type);
      const initial = params.isNew ? { type: "" } : clone(this._cardConfig);
      this._dirtySlices.set("__default__", { initial, normalizedInitial: clone(initial), current: this._cardConfig });
    }
    // Lit : rendu différé, une seule fois pour plusieurs changements de suite
    _update() {
      if (this._waiting) return;
      this._waiting = true;
      Promise.resolve().then(() => { this._waiting = false; this._render(); });
    }
    _render() {
      this.rendered = this._params;
      if (!this._params || !this._cardConfig) {
        this.shadowRoot.replaceChildren();
        this.holder = this.preview = null;
        return;
      }
      if (!this.holder) {
        const holder = doc.createElement("hui-card-element-editor");
        holder.addEventListener("config-changed", (ev) => { if (ev.target === holder) this._handleConfigChanged(ev.detail.config); });
        this.holder = holder;
      }
      this.holder.lovelace = this._params.lovelaceConfig;
      this.holder.value = this._cardConfig;
      // hui-section.ts : une nouvelle carte à chaque changement de config
      if (!this.preview || this.preview.config !== this._cardConfig) {
        this.preview = doc.createElement("hui-card");
        this.preview.hass = c.hass;
        this.preview.preview = true;
        this.preview.config = this._cardConfig;
      }
      if (this.holder.parentNode) this.holder.nextSibling.replaceWith(this.preview);
      else this.shadowRoot.replaceChildren(this.holder, this.preview);
    }
    _handleConfigChanged(config) {
      const changed = config !== this._cardConfig;
      this._cardConfig = deepFreeze(config);
      this._changed();
      if (changed) this._update();
    }
    _changed() {
      const slice = this._dirtySlices.get("__default__");
      if (slice) slice.current = this._cardConfig;
    }
    // saisie de l'utilisateur dans l'éditeur
    change(config) {
      this.holder.value = clone(config);
      this._handleConfigChanged(this.holder.value);
    }
    // bouton « Afficher l'éditeur de code »
    toggleMode() { this.holder.GUImode = !this.holder.GUImode; }
    _shut() {
      if (!this._open) return true; // déjà fermée : ha-dialog n'annonce sa fermeture qu'une fois
      this._open = false;
      // rouverte avant le rendu : la fermeture n'a pas lieu ; après, elle va au bout
      Promise.resolve().then(() => { if (!this._open) setTimeout(() => this._dialogClosed(), CLOSE_MS); });
      return true;
    }
    closeDialog() {
      if (this.isEffectiveDirtyState) { this._confirm = true; return false; }
      return this._shut();
    }
    _dialogClosed() {
      this._open = false;
      this._params = undefined;
      this._cardConfig = undefined;
      this._update();
      fire(this, "dialog-closed", { dialog: this.localName });
    }
    // bouton Annuler ou croix, et « Quitter » de la confirmation
    cancel() {
      this._confirm = false;
      this._dirtySlices.forEach((s) => { s.current = clone(s.initial); });
      this.closeDialog();
    }
    // retour du navigateur ou du téléphone
    back() { return this.closeDialog(); }
    // Échap ou clic sur le fond : ha-dialog « closed » -> _dialogClosed, sans closeDialog()
    dismiss() {
      if (this.isEffectiveDirtyState) return false;
      setTimeout(() => this._dialogClosed(), CLOSE_MS);
      return true;
    }
    async save() {
      if (!this.isDirtyState) { this.closeDialog(); return; }
      try {
        await this._params.saveCardConfig(this._cardConfig);
        this._dirtySlices.forEach((s) => { s.initial = clone(s.current); s.normalizedInitial = clone(s.current); });
        c.say(c.hass.localize("ui.common.successfully_saved"));
        this.closeDialog();
      } catch (e) {
        c.say(e.message);
      }
    }
  }

  class EditDialog2606 extends EditDialog {
    constructor() { super(); delete this._dirtySlices; }
    async showDialog(params) {
      this._params = params;
      this._open = true;
      this._cardConfig = deepFreeze(params.cardConfig);
      this._dirty = Boolean(params.isNew); // passe à vrai dès la première config reçue de l'éditeur
      this.history.push(this._cardConfig && this._cardConfig.type);
      this._update();
    }
    get isDirtyState() { return undefined; }
    get isEffectiveDirtyState() { return undefined; }
    get saveButton() { return this._cardConfig !== undefined && this._dirty; }
    _changed() { this._dirty = true; }
    closeDialog() {
      if (this._dirty && !this._leave) return false;
      this._leave = false;
      return this._shut();
    }
    cancel() { this._leave = true; this.closeDialog(); }
    async save() {
      if (!this._dirty) { this.closeDialog(); return; }
      try {
        await this._params.saveCardConfig(this._cardConfig);
        this._leave = true;
        c.say(c.hass.localize("ui.common.successfully_saved"));
        this.closeDialog();
      } catch (e) {
        c.say(e.message);
      }
    }
  }
  w.customElements.define("hui-dialog-edit-card", profile === "2026.6" ? EditDialog2606 : EditDialog);
}

// make-dialog-manager.ts : l'élément d'une boîte est gardé et réutilisé, l'historique du
// navigateur suit la boîte ouverte.
function manageDialogs(page) {
  const { w, doc, c } = page;
  const stack = [];
  const open = async (dialogTag, dialogParams) => {
    const state = w.history.state;
    if (state && state.dialog && !stack.length) {
      await wait(0);
      return open(dialogTag, dialogParams);
    }
    const i = stack.indexOf(dialogTag);
    if (i !== -1) stack.splice(i, 1);
    stack.push(dialogTag);
    if (state && state.dialog) w.history.replaceState({ dialog: dialogTag }, "");
    else {
      w.history.replaceState(Object.assign({}, state, { opensDialog: true }), "");
      w.history.pushState({ dialog: dialogTag }, "");
    }
    let el = c.ha.shadowRoot.querySelector(dialogTag);
    if (!el) {
      el = doc.createElement(dialogTag);
      el.addEventListener("dialog-closed", (ev) => {
        const k = stack.indexOf(ev.detail.dialog);
        if (k !== -1) stack.splice(k, 1);
        if (!w.history.state || w.history.state.dialog !== ev.detail.dialog) return;
        if (stack.length) w.history.replaceState({ dialog: stack[stack.length - 1] }, "");
        else if (k !== -1) w.history.back();
      });
      c.ha.shadowRoot.appendChild(el);
    }
    el.showDialog(dialogParams);
    return undefined;
  };
  c.stack = stack;
  c.ha.addEventListener("show-dialog", (ev) => {
    c.opened.push(ev.detail.dialogTag);
    open(ev.detail.dialogTag, ev.detail.dialogParams);
  });
}

function defineDialogs(page, profile) {
  defineCreateDialog(page);
  defineEditors(page);
  defineEditDialog(page, profile);
}

module.exports = { appendAt, defineDialogs, manageDialogs };
