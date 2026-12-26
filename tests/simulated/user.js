"use strict";
// Utilisateur simulé : il n'utilise que ce qui se voit à l'écran (barres des cartes, boutons,
// champs, boîtes de dialogue), jamais les fonctions du plugin. Les mêmes gestes marchent donc
// sur toutes les versions, même si le code est réorganisé.
const { clone, until } = require("./tools");
const { DP_TYPE, CARD0 } = require("./fixtures");
const { client } = require("./client");

const QUIET = 25; // ms sans message du serveur : l'action est terminée

class User {
  // c : page (voir client) ; path : carte Declutter Plus ouverte dans le dashboard
  constructor(c, path) {
    this.c = c;
    this.path = path || CARD0;
    this.at = 0; // carte regardée dans l'aperçu d'une pile
  }

  async idle() {
    await until(() => !this.editor || !this.editor.hasAttribute("inert"), 3000);
    await this.c.server.idle(QUIET);
  }

  get dialog() { return this.c.dialog(); }
  // panneau Declutter Plus ; dans une pile, celui de l'onglet ouvert
  get editor() {
    const editor = this.dialog && this.dialog.editor;
    return editor && editor.inner ? editor.inner : editor;
  }
  get panel() { return this.editor.shadowRoot; }
  get preview() {
    let shown = this.dialog.preview && this.dialog.preview._element;
    if (shown && shown.localName === "fake-stack") shown = shown.children[this.at]._element;
    return (shown && shown.shadowRoot) || this.c.doc.createElement("div");
  }
  get config() { return clone(this.dialog._cardConfig); }
  get message() {
    const notice = this.editor && this.editor.shadowRoot && this.editor.shadowRoot.querySelector(".notice");
    return notice ? notice.textContent : null;
  }

  async open() {
    await this.c.openCard(this.path);
    await this.idle();
    return this;
  }

  // « Ajouter une carte » du dashboard, puis carte Declutter Plus
  async newCard(config) {
    const picker = await this.c.openPicker();
    picker.pick(config || { type: DP_TYPE, template: "" });
    await this.other(null);
    return this;
  }

  // onglet n d'une pile
  async tab(index) {
    this.dialog.editor.select(index);
    await this.idle();
  }

  // attend que la boîte affiche une autre carte qu'avant (params) : éditeur ouvert par-dessus,
  // puis retour à la carte Declutter Plus. Une carte imbriquée a le même type que la carte.
  async other(params) {
    const shown = await until(() => {
      const d = this.dialog;
      return d && d._open && d._params && d._params !== params && d.rendered === d._params && !!d._cardConfig;
    }, 3000);
    await this.idle();
    return !!shown;
  }

  // ouvre un éditeur par-dessus (open), y fait quelque chose (act), l'enregistre ou l'annule
  // (cancel : vrai ou faux, ou fonction qui le dit après act)
  async child(open, act, cancel) {
    const parent = this.dialog._params;
    await open();
    if (!(await this.other(parent))) throw new Error("l'éditeur de la carte ne s'ouvre pas");
    const child = this.dialog._params;
    await act();
    await ((typeof cancel === "function" ? cancel() : cancel) ? this.cancel() : this.save());
    return this.other(child);
  }

  // bouton Enregistrer : HA ne l'active qu'une fois la carte marquée comme modifiée
  async save() {
    const active = () => (this.dialog.isDirtyState === undefined ? this.dialog.saveButton : this.dialog.isDirtyState);
    await until(active, 800);
    await this.dialog.save();
    await this.idle();
  }

  async cancel() {
    this.dialog.cancel();
    await this.idle();
  }

  // change ces réglages de la carte affichée
  async change(settings) {
    this.dialog.change(Object.assign(this.config, settings));
    await this.idle();
  }

  // --- Boutons et messages, tels qu'affichés

  // bouton visible dont le texte correspond : dans la gestion si elle est ouverte, sinon dans le
  // panneau de la carte
  find(pattern, root) {
    return [...(root || this.popup || this.panel).querySelectorAll("button")].find((x) => pattern.test(x.textContent.trim()) && !x.closest("[hidden]")) || null;
  }

  async click(pattern, root) {
    const button = this.find(pattern, root);
    if (!button) throw new Error("bouton absent : " + pattern);
    button.click();
    await this.idle();
  }

  // tous les messages visibles : panneau, gestion, messages de Home Assistant
  get notices() {
    return [this.panel, this.popup].filter(Boolean).flatMap((x) => [...x.querySelectorAll(".notice")]).map((x) => x.textContent).concat(this.c.toasts);
  }

  // proposition de copie des templates decluttering-card, ou null
  async offer() {
    await until(() => this.panel.querySelector(".offer-title"), 400);
    const title = this.panel.querySelector(".offer-title");
    return title ? title.textContent : null;
  }

  // titre de l'écran, et contenu de ses champs
  get title() {
    const title = this.panel.querySelector("h2, h3");
    return title ? title.textContent : null;
  }
  get fields() { return [...this.panel.querySelectorAll("input.text")].map((x) => x.value); }

  // écran « Nouveau template » : nom et description
  async create(name, description) {
    if (this.title !== "Nouveau template") await this.click(/^Créer un template/);
    const inputs = this.panel.querySelectorAll("input.text");
    this.type(inputs[0], name);
    if (description !== undefined) this.type(inputs[1], description);
    await this.idle();
  }

  // bouton Enregistrer de Home Assistant, masqué par le plugin sur certains écrans
  get saveHidden() { return !!this.dialog.shadowRoot.getElementById("declutter-plus-hide-save"); }

  // --- Cartes du template, dans l'aperçu

  get bars() { return [...this.preview.querySelectorAll("hui-card-edit-mode")]; }

  // la vraie barre a besoin de sa place (path) pour s'afficher, et la donne avec chaque action
  async menu(index, type, detail) {
    const bar = await until(() => this.bars[index], 3000);
    if (!bar || !Array.isArray(bar.path)) throw new Error("barre de la carte " + index + " absente ou sans place");
    this.c.fire(bar, type, Object.assign({ path: bar.path }, detail));
    await this.idle();
  }

  // ouvre l'éditeur d'une carte du template ; modify reçoit sa config et rend la nouvelle
  edit(index, modify, cancel) {
    return this.child(() => this.menu(index, "ll-edit-card"), () => this.dialog.change(modify(this.config)), cancel);
  }

  // valeur d'une variable d'une carte Declutter Plus imbriquée, dans son propre panneau
  editNested(index, name, value) {
    return this.child(() => this.menu(index, "ll-edit-card"), () => this.setValue(name, value));
  }

  // « Ajouter une carte » de l'aperçu ; act : ce qui est fait dans l'éditeur de la carte choisie
  add(card, act, cancel) {
    return this.child(async () => {
      (await until(() => this.preview.querySelector(".dp-add"), 3000)).click();
      await until(() => this.c.picker() && this.c.picker()._open, 3000);
      this.c.picker().pick(clone(card));
    }, act || (() => {}), cancel);
  }

  // « Importer une section » : fenêtre de l'extension, ou null
  get sections() {
    const dialog = [...this.c.doc.body.children].find((x) => x.localName === "dialog");
    return dialog ? dialog.firstElementChild.shadowRoot : null;
  }
  async openSections() {
    (await until(() => this.preview.querySelector(".dp-import"), 3000)).click();
    await until(() => this.sections, 3000);
  }
  async importSection(index) {
    await this.openSections();
    this.sections.querySelectorAll("button.item")[index].click();
    await this.idle();
  }

  async paste(index, card) {
    this.c.setClipboard(card);
    await this.menu(index, "ll-paste-card");
  }

  duplicate(index) { return this.menu(index, "ll-duplicate-card"); }
  remove(index) { return this.menu(index, "ll-delete-card"); }
  copy(index) { return this.menu(index, "ll-copy-card"); }
  cut(index) { return this.menu(index, "ll-cut-card"); }

  async move(index, to) {
    await until(() => this.bars[Math.max(index, to)], 3000);
    const cells = this.preview.querySelectorAll(".dp-cell");
    this.c.fire(cells[index], "dragstart");
    this.c.fire(cells[to], "drop");
    await this.idle();
  }

  // --- Panneau de la carte

  type(input, value) {
    input.value = value;
    this.c.fire(input, "input");
    this.c.fire(input, "change");
  }

  // valeur d'une variable, dans le formulaire de la carte
  async setValue(name, value) {
    const label = [...this.panel.querySelectorAll("label.lbl")].find((x) => x.textContent === name);
    this.type(label.nextElementSibling, value);
    await this.idle();
  }

  // --- Gestion des templates (popup)

  get popup() {
    const dialog = [...this.c.ha.shadowRoot.querySelectorAll("dialog"), ...this.c.doc.body.querySelectorAll("dialog")][0];
    return dialog ? dialog.firstElementChild.shadowRoot : null;
  }

  async manage() {
    [...this.panel.querySelectorAll("button.link")].find((x) => /^Gérer/.test(x.textContent)).click();
    await this.idle();
  }

  row(name) { return [...this.popup.querySelectorAll(".tpl-row")].find((x) => x.querySelector(".current").firstChild.textContent === name); }
  get rows() { return [...this.popup.querySelectorAll(".tpl-row .current")].map((x) => x.firstChild.textContent); }

  async rowButton(name, index) {
    this.row(name).querySelectorAll(".tpl-actions button")[index].click();
    await this.idle();
  }

  // « Modifier », sauf si la ligne est déjà dépliée : le même bouton la replierait
  async unfold(name) {
    if (!this.row(name).classList.contains("open")) await this.rowButton(name, 0);
  }
  duplicateTemplate(name) { return this.rowButton(name, 1); }

  async deleteTemplate(name) {
    this.row(name).querySelector(".tpl-actions .danger").click();
    await this.idle();
  }

  // nom et description du template déplié, puis Enregistrer
  async rename(name, next, description) {
    await this.unfold(name);
    const inputs = this.row(name).querySelectorAll("input.text");
    this.type(inputs[0], next);
    if (description !== undefined) this.type(inputs[1], description);
    this.row(name).querySelector(".actions .primary").click();
    await this.idle();
    await this.c.server.idle(60);
  }

  // rend variable le premier réglage dont le libellé contient text, puis Enregistrer
  async makeVariable(name, text) {
    await this.unfold(name);
    const select = this.row(name).querySelector("select.text");
    const option = [...select.options].find((x) => x.textContent.includes(text));
    this.type(select, option.value);
    this.row(name).querySelector(".actions .primary").click();
    await this.idle();
  }

  // « Importer » : contenu du fichier choisi
  async importFile(templates) {
    this.editor._importText(JSON.stringify({ format: "declutter-plus-templates", version: 1, templates }));
    await this.idle();
    await this.c.server.idle(60);
  }

  async restore(index) {
    this.popup.querySelectorAll(".trash-row button")[index].click();
    await this.idle();
    await this.c.server.idle(60);
  }

  async closeManage() {
    this.popup.querySelector(".popup-close").click();
    await this.idle();
  }

  // renommage seul : gestion ouverte, puis refermée
  async renameTemplate(name, next) {
    await this.manage();
    await this.rename(name, next);
    await this.closeManage();
  }
}

// Ce qu'affiche une carte Declutter Plus posée sur un dashboard : titre, erreurs, cases et
// config reçue par chaque carte native, dans l'ordre de l'écran
function look(element) {
  const out = [];
  const walk = (node) => {
    if (node.hidden && node.localName !== "hui-card") return;
    if (node.classList && node.classList.contains("dp-title")) out.push("titre : " + node.textContent);
    else if (node.classList && node.classList.contains("dp-error")) out.push("erreur : " + node.textContent);
    else if (node.classList && node.classList.contains("dp-hidden")) out.push("mention : " + node.textContent);
    else if (node.classList && node.classList.contains("dp-cell")) out.push("case : " + (node.style.gridColumn || "") + (node.style.gridRow ? " / " + node.style.gridRow : ""));
    if (node.localName === "hui-card" && node.hasAttribute("hidden")) {
      out.push("masquée");
      if (node._element && !node.contains(node._element)) walk(node._element); // retirée de la page
    }
    if (node.localName === "fake-card" || node.localName === "hui-error-card") out.push({ config: clone(node.config) });
    if (node.localName === "fake-stack") out.push({ pile: node.config.type, titre: node.config.title });
    if (node.shadowRoot) [...node.shadowRoot.children].forEach(walk);
    [...node.children].forEach(walk);
  };
  walk(element);
  return out;
}

// Texte affiché par une carte : « un+deux », ou « erreur : … »
const textOf = (element) => look(element).map((x) => (x.config ? x.config.content || x.config.type : /^erreur/.test(x) ? x : null)).filter(Boolean).join("+");

// Ce qu'affichent les cartes d'un dashboard (première section) à un autre utilisateur qui l'ouvre
// maintenant : ["un+deux", "erreur : …"]
async function shows(server, urlPath) {
  const c = await client(server, { urlPath, userId: "lecteur", admin: false });
  try {
    const cards = await Promise.all(server.cards(urlPath).map((config) => c.place(config)));
    await server.idle(30);
    return cards.map((card) => textOf(card._element));
  } finally {
    c.close();
  }
}

module.exports = { User, look, shows };
