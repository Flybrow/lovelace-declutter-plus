"use strict";
// Création de templates au hasard : accueil, nom, cartes ajoutées, section importée, carte collée,
// template choisi, onglets, mode code, Enregistrer ou Annuler, y compris dans l'éditeur d'une carte
// Declutter Plus ouvert par-dessus. Après chaque geste, l'écran et les données sont comparés à un
// modèle, écrit d'après le README et non d'après le code de l'extension.
const { Server, client, User, clone, until, DP, DP_TYPE, md, view, tpl } = require("../simulated");
const { random } = require("./generate");
const { outages } = require("./outages");

const HOME = "Declutter Plus";
const CREATE = "Nouveau template";
const PASTED = "collée";
const KINDS = ["name", "name", "add", "add", "add", "section", "paste", "paste", "nested", "nested", "choose", "tabs", "code", "back"];

const sorted = (o) => (o && typeof o === "object" && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, sorted(o[k])])) : o);
const text = (o) => JSON.stringify(sorted(o));
// template en bref : [description, ...cartes]
const brief = (raw) => [raw.description || ""].concat((raw.card.cards || [raw.card]).map((x) => (x.type === DP_TYPE ? "→ " + x.template : x.content)));

// Éditeur ouvert sur cette carte. screen : écran affiché ; draft : saisie de l'écran de création ;
// before : template et variables de la carte avant la création
const editor = (config) => ({
  screen: config.template ? "card" : config.paste ? "create" : "home",
  template: config.template || "", variables: config.variables, pasted: !!config.paste, draft: { name: "", description: "" }, before: null
});

class Session {
  constructor(r, c, dash) {
    this.r = r;
    this.u = new User(c);
    this.dash = dash; // cartes du dashboard
    this.templates = { salon: ["", "SALON"] };
    this.editors = []; // le dernier est affiché
    this.count = 0;
    this.log = [];
    this.problems = [];
  }

  get e() { return this.editors[this.editors.length - 1]; }
  // nom accepté : ni vide, ni invalide, ni pris par un template ou une création en cours en dessous
  accepted(name) {
    return /^[\w-]+$/.test(name) && !this.templates[name] && !this.editors.slice(0, -1).some((e) => e.screen === "create" && e.template === name);
  }
  get creating() { return this.e.screen === "create" && this.accepted(this.e.draft.name); }
  get writable() { return this.creating || (this.e.screen === "card" && !!this.templates[this.e.template]); }
  get canSave() { return this.creating || this.e.screen === "card"; }

  link(name, keep) {
    Object.assign(this.e, { screen: "card", template: name, pasted: false, draft: { name: "", description: "" }, before: null });
    if (!keep) this.e.variables = undefined;
  }
  // cartes ajoutées au template de la carte, qui est créé s'il ne l'est pas encore
  write(...cards) {
    const e = this.e;
    if (e.screen === "card") this.templates[e.template].push(...cards);
    else {
      this.templates[e.template] = [e.draft.description].concat(e.pasted ? PASTED : [], cards);
      this.link(e.template);
    }
  }

  // --- Gestes : false si le geste est impossible, sinon son résumé

  async name() {
    const { e, u, r } = this;
    if (e.screen === "card" && this.templates[e.template]) return false;
    if (!e.before) e.before = { template: e.template, variables: e.variables };
    e.screen = "create";
    const name = r.pick(["n" + ++this.count, "n" + this.count, "n" + this.count, "n1", "salon", "é è", ""]);
    const description = r.chance(0.5) ? "note " + r.int(100) : undefined;
    await u.create(name, description);
    e.draft.name = name;
    if (description !== undefined) e.draft.description = description;
    // la carte pointe vers le futur template ; nom refusé : elle redevient ce qu'elle était
    Object.assign(e, this.accepted(name) ? { template: name, variables: undefined } : e.before);
    return [name, description].join(" ");
  }

  async add() {
    if (!this.writable) return false;
    const card = "carte " + this.r.int(1000);
    const cancel = this.r.chance(0.3);
    await this.u.add(md(card), null, cancel);
    if (!cancel) this.write(card);
    return card + (cancel ? " annulée" : "");
  }

  async section() {
    if (!this.writable) return false;
    await this.u.importSection(0);
    this.write("un", "deux");
    return "";
  }

  // « Enregistrer comme template » : carte collée, avant d'avoir donné un nom
  async paste() {
    const e = this.e;
    if (!e.pasted || this.creating) return false;
    (await until(() => this.u.preview.querySelector(".dp-add"), 3000)).click();
    await this.u.idle();
    let name = "markdown";
    for (let i = 2; this.templates[name]; i++) name = "markdown_" + i;
    this.templates[name] = [e.draft.description, PASTED];
    this.link(name);
    return name;
  }

  // carte Declutter Plus ajoutée au template : son propre éditeur s'ouvre par-dessus
  async nested() {
    if (!this.writable || this.editors.length > 2) return false;
    let saved = null;
    await this.u.add(DP(""), async () => {
      this.editors.push(editor({}));
      this.check("nested");
      for (let k = 0; k < 3; k++) await this.step();
      saved = this.canSave && this.r.chance(0.7) ? this.e.template : null;
      if (saved && this.creating) this.write();
    }, () => !saved);
    this.editors.pop();
    if (saved) this.write("→ " + saved);
    return saved ? "enregistré : " + saved : "annulé";
  }

  // « Utiliser un template » ou « Changer de template »
  async choose() {
    const { e, u, r } = this;
    if (e.screen === "create") return false;
    await u.click(/^(Utiliser un|Changer de) template/);
    if (r.chance(0.4)) {
      await u.click(/Retour/);
      return "Retour";
    }
    const name = r.pick(Object.keys(this.templates));
    [...u.panel.querySelectorAll(".tile")].find((x) => x.querySelector(".name").firstChild.textContent === name).click();
    await u.idle();
    this.link(name);
    return name;
  }

  // passer par l'onglet Visibilité, ou par le mode code, ne change rien
  async tabs() {
    this.u.dialog.holder.tab("visibility");
    await this.u.idle();
    this.u.dialog.holder.tab(null);
    await this.u.idle();
    return "";
  }
  async code() {
    this.u.dialog.toggleMode();
    await this.u.idle();
    this.u.dialog.toggleMode();
    await this.u.idle();
    return "";
  }

  async back() {
    const e = this.e;
    if (e.screen !== "create" || e.pasted) return false;
    await this.u.click(/Retour/);
    const { template, variables } = e.before;
    if (template) this.link(template);
    else Object.assign(e, editor({}));
    e.variables = variables;
    return "";
  }

  async step() {
    for (;;) {
      const kind = this.r.pick(KINDS);
      const at = this.log.length;
      if (this.cuts) this.cuts.next();
      const done = await this[kind]();
      if (done === false) continue;
      this.log.splice(at, 0, "  ".repeat(this.editors.length - 1) + kind + " " + done);
      return this.check(kind);
    }
  }

  // du clic sur « Ajouter une carte » du dashboard, ou sur la carte 0, jusqu'à la fermeture
  async round() {
    const { r, u, dash } = this;
    const added = r.chance(0.7);
    const config = added ? r.pick([DP(""), DP(""), DP(undefined, { paste: md(PASTED) })]) : dash[0];
    this.log.push("ouvre " + text(config));
    await (added ? u.newCard(config) : u.open());
    this.editors = [editor(config)];
    this.check("ouvrir");
    for (let k = 0; k < 4; k++) await this.step();
    const save = this.canSave && r.chance(0.8);
    this.log.push(save ? "Enregistrer" : "Annuler");
    if (this.cuts) this.cuts.next();
    if (save) {
      if (this.creating) this.write();
      const { template, variables } = this.e;
      const card = Object.assign(DP(template), variables ? { variables } : {});
      if (added) dash.push(card);
      else dash[0] = card;
    }
    await (save ? u.save() : u.cancel());
    await u.c.closed();
    await u.c.server.idle(60);
    this.compare("fermer", { ouverte: false, templates: this.templates, dashboard: dash, messages: [] }, { ouverte: u.dialog._open, templates: this.stored, dashboard: u.c.server.dash.get("lovelace").config.views[0].sections[0].cards, messages: u.c.toasts });
  }

  get stored() {
    const templates = this.u.c.server.templates();
    return Object.fromEntries(Object.keys(templates).map((k) => [k, brief(templates[k])]));
  }

  // écran, carte et templates
  check(kind) {
    const { u, e } = this;
    const known = this.templates[e.template];
    const card = { type: DP_TYPE };
    if (e.template) card.template = e.template;
    if (e.variables) card.variables = e.variables;
    if (e.pasted) card.paste = md(PASTED);
    const shown = clone(u.config);
    if (!shown.template) delete shown.template;
    const title = [HOME, CREATE].includes(u.title) ? u.title : null;
    this.compare(kind, {
      titre: { home: HOME, create: CREATE, card: null }[e.screen],
      champs: e.screen === "create" ? [e.draft.name, e.draft.description] : [],
      carte: card,
      enregistrer: this.canSave,
      cartes: e.screen === "card" && known ? known.length - 1 : Number(e.pasted),
      ajouter: this.writable,
      templates: this.templates,
      messages: []
    }, {
      titre: title,
      champs: title === CREATE ? u.fields : [],
      carte: shown,
      enregistrer: !u.saveHidden,
      cartes: u.bars.length,
      ajouter: !!u.preview.querySelector(".dp-import"),
      templates: this.stored,
      messages: [...u.panel.querySelectorAll(".notice.err")].map((x) => x.textContent).filter((x) => known || !/introuvable/.test(x)).concat(u.c.toasts)
    });
  }

  compare(action, expected, found) {
    Object.keys(expected).forEach((what) => {
      if (text(expected[what]) !== text(found[what])) this.problems.push({ action, what, expected: expected[what], found: found[what] });
    });
    if (this.u.c.errors.length) this.problems.push({ action, what: "erreur JavaScript", found: this.u.c.errors.splice(0) });
    if (this.problems.length) throw this; // la suite n'aurait plus de sens
  }
}

// opts : { plugin, rounds, cut (coupures de connexion) } ; renvoie { seed, problems, log, outages }
async function creations(seed, opts) {
  const o = Object.assign({ rounds: 3 }, opts);
  const r = random(seed);
  const dash = [DP("perdu", { variables: { nom: "Anne" } }), md("un"), md("deux")];
  const s = new Server({ system: { declutter_plus: { version: 1, templates: { salon: tpl("SALON") } } } }).addDashboard("lovelace", { views: [view(dash)] });
  const c = await client(s, { plugin: o.plugin, hurry: true, profile: r.pick(["2026.6", "2026.10", "2026.12"]) });
  const session = new Session(r, c, clone(dash));
  if (o.cut) session.cuts = outages(s, random(seed + 500000));
  try {
    for (let k = 0; k < o.rounds; k++) await session.round();
  } catch (e) {
    if (e !== session) session.problems.push({ action: "arrêt", what: String((e && e.stack) || e).split("\n").slice(0, 3).join(" ") });
  } finally {
    c.close();
  }
  return { seed, problems: session.problems, log: session.log, outages: session.cuts ? session.cuts.log : [] };
}

module.exports = { creations };
