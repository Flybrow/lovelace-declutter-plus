"use strict";
// Cartes et vues de Home Assistant, réduites à ce que le plugin utilise : hui-card.ts,
// hui-section.ts, hui-view.ts. page : { w, doc, c, modern } (voir client.js).
const { clone } = require("./tools");

// getGridOptions des cartes natives (hui-tile-card.ts…) ; les autres n'annoncent rien
const SIZES = {
  tile: { columns: 6, rows: 1, min_columns: 6, min_rows: 1 },
  button: { columns: 6, rows: 2, min_columns: 2, min_rows: 2 },
  entities: { columns: 12, rows: "auto", min_columns: 3 },
  map: { columns: "full", rows: 4, min_columns: 6, min_rows: 2 },
  calendar: { columns: 12, rows: 6, min_columns: 4, min_rows: 4 }
};

function defineCards(page) {
  const { w, doc, c, fire } = page;
  const def = (tag, cls) => w.customElements.define(tag, cls);

  class FakeCard extends w.HTMLElement {
    setConfig(config) { this.config = config; }
    set hass(h) { this._hass = h; this.hassUpdates = (this.hassUpdates || 0) + 1; }
    get hass() { return this._hass; }
    getCardSize() { return 1; }
    getGridOptions() { return this.config && SIZES[this.config.type]; }
  }
  def("fake-card", FakeCard);

  class StackCard extends FakeCard {
    setConfig(config) {
      this.config = config;
      this.replaceChildren(...(config.cards || []).map((x) => {
        const card = doc.createElement("hui-card");
        card.hass = this._hass || c.hass;
        card.preview = this._pv;
        card.config = x;
        card.load();
        return card;
      }));
    }
    set preview(v) { this._pv = !!v; [...this.children].forEach((x) => { x.preview = !!v; }); }
    get preview() { return this._pv; }
    set hass(h) { this._hass = h; [...this.children].forEach((x) => { x.hass = h; }); }
    get hass() { return this._hass; }
  }
  def("fake-stack", StackCard);

  // carte personnalisée installée, avec un éditeur graphique
  def("bubble-card", class extends FakeCard { static getConfigElement() { return doc.createElement("hui-form-editor"); } });

  def("hui-error-card", class extends w.HTMLElement { setConfig(config) { this.config = config; } });

  page.createCardElement = (config) => {
    let el;
    try {
      if (!config || typeof config !== "object" || !config.type) throw new Error("No card type configured");
      const type = String(config.type);
      const tag = type.startsWith("custom:") ? type.slice(7) : /-stack$/.test(type) ? "fake-stack" : "fake-card";
      if (!w.customElements.get(tag)) throw new Error("Custom element doesn't exist: " + tag);
      el = doc.createElement(tag);
      el.setConfig(config);
    } catch (e) {
      el = doc.createElement("hui-error-card");
      el.setConfig({ type: "error", error: e.message });
    }
    return el;
  };
  w.loadCardHelpers = async () => ({
    createCardElement: page.createCardElement, createHuiElement: page.createCardElement, createRowElement: page.createCardElement
  });

  // condition de visibilité : état d'une entité, ou réponse écrite dans le test (« ok »)
  const met = (x, hass) => (x.entity ? (hass.states[x.entity] || {}).state === x.state : x.ok === true);

  // hui-card.ts
  class HuiCard extends w.HTMLElement {
    constructor() { super(); this._values = { preview: false }; this._changed = new Set(); }
    // propriétés Lit : l'effet est différé, une seule fois pour plusieurs changements de suite
    _set(name, value) {
      if (this._values[name] === value) return;
      this._values[name] = value;
      this._changed.add(name);
      this._request();
    }
    _request() {
      if (this._waiting || !this._ready) return;
      this._waiting = true;
      Promise.resolve().then(() => {
        this._waiting = false;
        try { this._update(); } catch (e) { c.errors.push(String(e.stack)); }
      });
    }
    get config() { return this._values.config; }
    set config(v) { this._set("config", v); }
    get preview() { return this._values.preview; }
    set preview(v) { this._set("preview", v); }
    get layout() { return this._values.layout; }
    set layout(v) { this._set("layout", v); }
    get hass() { return this._hass; }
    set hass(h) {
      this._hass = h;
      if (!this._element || !h) return;
      this._element.hass = h;
      this._visibility();
    }
    connectedCallback() {
      if (!this._ready) { this._ready = true; this._request(); }
      this._visibility();
    }
    load() {
      if (!this.config) throw new Error("Cannot build card without config");
      this._load(this.config);
    }
    _load(config) {
      const el = page.createCardElement(config);
      this._element = el;
      this._elementConfig = config;
      if (this._hass) el.hass = this._hass;
      el.layout = this.layout;
      el.preview = this.preview;
      el.editMode = this.preview;
      el.addEventListener("card-visibility-changed", (ev) => { ev.stopPropagation(); this._visibility(); });
      el.addEventListener("ll-rebuild", (ev) => { ev.stopPropagation(); this._load(config); fire(this, "card-updated"); }, { once: true });
      this.replaceChildren();
      this._visibility();
    }
    _update() {
      const changed = this._changed;
      this._changed = new Set();
      if (!this._element) this.load();
      if (changed.has("config") && this.config && this.config !== this._elementConfig) {
        // en aperçu, la carte est toujours reconstruite
        if (this.preview || this.config.type !== this._elementConfig.type) this._load(this.config);
        else {
          this._elementConfig = this.config;
          this._element.setConfig(this.config);
          fire(this, "card-updated");
        }
      }
      if (changed.has("preview")) {
        this._element.preview = this.preview;
        this._element.editMode = this.preview;
        if (this._updated) fire(this, "card-updated");
        this._visibility();
      }
      if (changed.has("layout")) this._element.layout = this.layout;
      this._updated = true;
    }
    _visibility() {
      if (!this._element || !this._hass) return;
      const conditions = (this.config && this.config.visibility) || [];
      this._show(!this._element.hidden && (!!this.preview || conditions.every((x) => met(x, this._hass))));
    }
    // une carte masquée est retirée de la page, sauf si elle demande à y rester
    _show(visible) {
      if (this.hidden !== !visible) {
        this.style.setProperty("display", visible ? "" : "none");
        this.toggleAttribute("hidden", !visible);
        fire(this, "card-visibility-changed", { value: visible });
      }
      if (!visible && this._element.connectedWhileHidden !== true) this._element.remove();
      else if (this._element.parentElement !== this) this.appendChild(this._element);
    }
    getCardSize() { return this._element && this._element.getCardSize ? this._element.getCardSize() : 1; }
    getGridOptions() {
      const own = (this._element && this._element.getGridOptions && this._element.getGridOptions()) || {};
      const { grid_options: size, layout_options: old } = this.config || {};
      // migrateLayoutToGridOptions : colonnes de 2024 (4 par section) en colonnes actuelles (12)
      const wanted = size || (old ? { columns: typeof old.grid_columns === "number" ? old.grid_columns * 3 : old.grid_columns, rows: old.grid_rows } : {});
      return Object.assign({}, own, wanted);
    }
  }
  def("hui-card", HuiCard);
  def("hui-grid-section", class extends w.HTMLElement {});
  def("hui-card-edit-mode", class extends w.HTMLElement {});
}

// Sections et vues : elles ouvrent le sélecteur et copient les cartes (la section jusqu'à
// 2026.10, la vue ensuite).
function defineViews(page) {
  const { w, doc, c, modern, showDialog } = page;
  const def = (tag, cls) => w.customElements.define(tag, cls);

  c.setClipboard = (card) => {
    c.clipboard = clone(card);
    w.sessionStorage.setItem("dashboardCardClipboard", JSON.stringify(card));
  };

  class HuiSection extends w.HTMLElement {
    async _initializeConfig() {
      this._layoutElement = doc.createElement("hui-grid-section");
      this.appendChild(this._layoutElement);
      if (modern) return;
      this._layoutElement.addEventListener("ll-create-card", (ev) => {
        ev.stopPropagation();
        if (!this.lovelace) return;
        showDialog(this, "hui-dialog-create-card", { lovelaceConfig: this.lovelace.config, saveConfig: this.lovelace.saveConfig, path: [this.viewIndex, this.index] });
      });
      this._layoutElement.addEventListener("ll-copy-card", (ev) => {
        ev.stopPropagation();
        if (!this.lovelace) return;
        c.setClipboard(this.config.cards[ev.detail.path[2]]);
      });
    }
  }
  if (modern) Object.defineProperty(HuiSection.prototype, "path", { get() { return this._path; }, set(v) { this._path = v; } });
  def("hui-section", HuiSection);

  class HuiView extends w.HTMLElement {
    connectedCallback() { // première mise à jour (ReactiveElement)
      this.updateComplete = Promise.resolve().then(() => { this.__initialized = true; return true; });
    }
    constructor() {
      super();
      if (!modern) return;
      this.addEventListener("ll-create-card", (ev) => {
        showDialog(this, "hui-dialog-create-card", {
          lovelaceConfig: this.lovelace.config, saveConfig: this.lovelace.saveConfig, path: (ev.detail && ev.detail.path) || ["views", this.index, "cards"]
        });
      }, { capture: true });
      this.addEventListener("ll-copy-card", (ev) => {
        const card = ev.detail.path.reduce((n, k) => n && n[k], this.lovelace.config);
        if (!card) return;
        // décorateur « storage » : valeur ignorée avant la première mise à jour si le
        // presse-papiers est déjà rempli
        if (this.__initialized || c.clipboard === undefined) c.setClipboard(card);
        this.lovelace.showToast({ message: this.hass.localize("copied") });
      });
    }
  }
  def("hui-view", HuiView);
  ["hui-root", "ha-panel-lovelace", "home-assistant"].forEach((tag) => def(tag, class extends w.HTMLElement {
    constructor() { super(); this.attachShadow({ mode: "open" }); }
  }));
}

module.exports = { defineCards, defineViews };
