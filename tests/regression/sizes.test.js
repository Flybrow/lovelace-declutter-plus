"use strict";
// Taille, titre et conditions d'affichage des cartes d'un template
const { Server, client, User, run, verdict, allowError, until, wait, DP, tpl, grid, view, lib, look, clone, GRID } = require("../simulated");

const tile = (name, columns, extra) => Object.assign({ type: "tile", entity: "light." + name }, columns ? { grid_options: { columns } } : {}, extra);
const HIDDEN = [{ condition: "state", ok: false }];
// template T affiché par deux cartes ; la 1re est ouverte dans l'éditeur
async function open(T, other) {
  const s = new Server({ system: lib({ T: clone(T) }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
  const c = await client(s);
  const card = await c.place(DP("T", other ? { variables: other } : {}));
  return { s, c, card, u: await new User(c).open(), T: () => s.templates().T };
}
const cells = (card) => look(card._element).filter((x) => typeof x === "string" && x.startsWith("case")).map((x) => x.replace("case : span ", ""));
// tous les éléments affichés, y compris dans les shadowRoot
const every = (root) => [...root.querySelectorAll("*")].flatMap((e) => [e].concat(e.shadowRoot ? every(e.shadowRoot) : []));

run("Tailles et conditions", [
  ["largeurs", async () => {
    // largeur choisie, taille de la carte native, pleine largeur, largeur donnée par une variable
    const T = Object.assign(grid(tile("a", 3), tile("b"), { type: "entities", entities: [] }, tile("c", "full"), tile("d", "[[w]]")), { default: { w: 4 } });
    const { card, u } = await open(T, { w: 9 });
    const shown = cells(card).join();
    const preview = cells({ _element: u.dialog.preview._element }).join();
    verdict("largeurs", "Largeur de chaque carte d'un template, sur le dashboard et dans l'aperçu", shown === "3,6,12,12,9" && preview === "3,6,12,12,4", { dashboard: shown, apercu: preview });
  }],
  ["largeur-apercu", async () => {
    // l'aperçu de HA suit getGridOptions : la largeur de la première carte n'est pas celle du template
    const size = async (T) => (((await open(T)).u.dialog.preview.getGridOptions()) || {}).columns;
    const several = await size(grid(tile("a", 6), tile("b", 6)));
    const sized = await size(Object.assign(grid(tile("a", 6), tile("b", 6)), { grid_options: { columns: 9 } }));
    const single = await size({ card: tile("a"), grid_options: { columns: 4 } });
    verdict("largeur-apercu", "Aperçu d'un template à plusieurs cartes : largeur du template, jamais celle de sa première carte",
      several === undefined && sized === 9 && single === 4, { plusieurs: several, reglee: sized, une: single });
  }],
  ["hauteurs", async () => {
    // une carte géographique remplit la place donnée par HA : sans hauteur, elle est invisible
    const map = (extra) => Object.assign({ type: "map", entities: [] }, extra);
    const T = {
      T: grid(map(), map({ grid_options: { rows: 3 } }), { type: "calendar", entities: [] }, tile("a"), DP("carte"), DP("tuile")),
      carte: { card: map() }, tuile: { card: tile("b") }
    };
    const s = new Server({ system: lib(T) }).addDashboard("lovelace", { views: [view([])] });
    const c = await client(s);
    const card = await c.place(DP("T"));
    const rows = every(card).filter((x) => x.classList.contains("dp-cell")).map((x) => (x.classList.contains("dp-fit") ? Number(x.style.getPropertyValue("--dp-rows")) : 0));
    verdict("hauteurs", "Carte géographique ou calendrier parmi d'autres cartes : sa hauteur habituelle, ou celle choisie ; les autres gardent leur hauteur naturelle", rows.join() === "4,3,6,0,4,0", rows);
    // hors d'une section, une telle carte doit savoir qu'elle n'a pas de hauteur imposée
    const given = {};
    for (const layout of [undefined, "grid", "panel"]) {
      const one = await c.place(DP("carte"));
      one.layout = layout;
      await s.idle();
      given[String(layout)] = every(one).filter((x) => x.localName === "fake-card").map((x) => String(x.layout)).join();
    }
    verdict("place-transmise", "Template d'une carte géographique : elle sait si elle est dans une section, en pleine page ou ailleurs", Object.keys(given).every((x) => given[x] === x), given);
  }],
  ["hauteur-du-template", async () => {
    // hauteur réglée dans un template : la même dans une section et parmi les cartes d'un autre template
    const sized = (size, card, rest) => Object.assign({ grid_options: size, card: card || tile("a") }, rest);
    const T = {
      haute: sized({ columns: 6, rows: 3 }), dedans: { card: tile("a", null, { grid_options: { rows: 4 } }) }, niveau: { card: DP("haute") },
      variable: sized({ rows: "[[h]]" }, null, { default: { h: 2 } }), large: sized({ columns: 4 }),
      decimale: { card: tile("a", null, { grid_options: { rows: 2.4 } }) },
      libre: sized({ rows: "auto" }, tile("a", null, { grid_options: { rows: 4 } })),
      T: grid(DP("haute"), DP("dedans"), DP("niveau"), DP("variable", { variables: { h: 5 } }), DP("haute", { grid_options: { rows: 2 } }),
        DP("haute", { grid_options: { rows: "auto" } }), DP("large"), DP("libre"), DP("decimale"), tile("b", 6, { grid_options: { rows: 2.4 } }))
    };
    const s = new Server({ system: lib(T) }).addDashboard("lovelace", { views: [view([])] });
    const c = await client(s);
    const card = await c.place(DP("T"));
    // « 3+ » : au moins 3 rangées, la carte grandit si son contenu est plus haut, au lieu de chevaucher la suivante
    const rows = every(card).filter((x) => x.classList.contains("dp-cell")).map((x) => {
      const [fit, least] = ["dp-fit", "dp-least"].map((name) => x.classList.contains(name));
      return fit || least ? x.style.getPropertyValue("--dp-rows") + (least ? "+" : "") + (fit && least ? "?" : "") : 0;
    });
    verdict("hauteur-du-template", "Hauteur réglée dans un template placé parmi les cartes d'un autre : un minimum, sauf autre choix sur sa carte",
      rows.join() === "3+,4+,3+,5+,2,0,0,0,2.4+,2.4", rows);
  }],
  ["retirer-une-carte", async () => {
    // deux cartes, une est retirée : ce qui était variable ou réglé sur l'ensemble doit rester
    const title = await open(Object.assign(grid(tile("a"), tile("b")), { default: { titre: "" } }));
    const T1 = Object.assign(grid(tile("a"), tile("b")), { default: { titre: "" } });
    T1.card.title = "[[titre]]";
    const x = await open(T1);
    await x.u.remove(1);
    verdict("titre-variable", "Titre variable vide par défaut : retirer une des deux cartes n'abîme pas le template", !("undefined" in x.T().card) && typeof ((x.T().default || {}).titre || "") === "string", x.T());
    await title.u.remove(1);
    const T2 = Object.assign(grid(tile("a", "[[w]]"), tile("b")), { default: { w: 6 } });
    const y = await open(T2, { w: 12 });
    const before = cells(y.card);
    await y.u.remove(1);
    const size = y.card._element.getGridOptions();
    verdict("largeur-variable", "Largeur variable : retirer l'autre carte du template garde la largeur choisie par chaque carte", (cells(y.card)[0] || String(size && size.columns)) === "12", { avant: before, après: cells(y.card), taille: size, template: y.T() });
    const T3 = { card: { type: "vertical-stack", visibility: HIDDEN, cards: [tile("a"), tile("b")] } };
    const z = await open(T3);
    await z.u.remove(1);
    verdict("conditions-gardees", "Conditions posées sur une pile : elles restent quand une de ses deux cartes est retirée", !!z.T().card.visibility, z.T());
  }],
  ["conditions-d-une-pile", async () => {
    const T = {
      seule: { card: tile("a", null, { visibility: HIDDEN }) },
      pile: { card: { type: "vertical-stack", visibility: HIDDEN, cards: [tile("a"), tile("b")] } },
      grille: { card: { type: GRID, visibility: HIDDEN, cards: [tile("a"), tile("b")] } }
    };
    const c = await client(new Server({ system: lib(T) }).addDashboard("lovelace", { views: [view([])] }));
    const shown = {};
    for (const name of Object.keys(T)) {
      const lines = look((await c.place(DP(name)))._element);
      shown[name] = lines.filter((x) => x.config).length && !lines.includes("masquée") ? "affichée" : "masquée";
    }
    verdict("condition-carte", "Condition non remplie sur la carte d'un template : elle est masquée", shown.seule === "masquée", shown);
    verdict("condition-pile", "Même chose quand cette carte est une pile ou une grille", shown.pile === "masquée" && shown.grille === "masquée", shown);
  }],
  ["importer-tailles", async () => {
    // dashboards de 2024.3 à 2024.10 : tailles dans layout_options, que HA lit toujours
    const cards = [{ type: "tile", entity: "light.a", layout_options: { grid_columns: 4, grid_rows: 1 } }, { type: "tile", entity: "light.b", layout_options: { grid_columns: 2 } }];
    const x = await open(grid("un", "deux"));
    x.u.editor._importCards({ title: "x", cards });
    await x.u.idle();
    const added = x.T().card.cards.slice(2);
    verdict("importer-tailles", "Importer une section garde la taille des cartes, même enregistrée en layout_options", added.length === 2 && added.every((y) => y.layout_options || y.grid_options), added);
  }],
  ["dupliquer-moitie", async () => {
    const x = await open(grid(tile("a", 6), tile("b", 6)));
    await x.u.remove(1);
    const one = clone(x.T());
    await x.u.duplicate(0);
    // largeur réelle : part de la carte Declutter Plus dans la section, puis dans sa grille
    const whole = (x.card._element.getGridOptions() || {}).columns || 12;
    const widths = cells(x.card).map((n) => (Number(n) * whole) / 12);
    verdict("dupliquer-moitie", "Deux cartes d'une demi-largeur, une retirée, l'autre dupliquée : deux demi-largeurs", widths.join() === "6,6", { largeurs: widths, une_carte: one, template: x.T() });
  }],
  ["tailles-tardives", async () => {
    const T = { lente: grid({ type: "custom:slow-card" }, { type: "custom:slow-card" }), T: Object.assign({ grid_options: { columns: 6 } }, tpl("x")) };
    const s = new Server({ system: lib(T) }).addDashboard("lovelace", { views: [view([])] });
    const c = await client(s);
    const slow = await c.place(DP("lente"));
    const early = cells(slow);
    await wait(1200);
    c.w.customElements.define("slow-card", class extends c.w.HTMLElement {
      setConfig(config) { this.config = config; }
      getGridOptions() { return { columns: 6, rows: 1 }; }
    });
    every(slow).filter((e) => e.localName === "hui-error-card").forEach((e) => c.fire(e, "ll-rebuild"));
    const followed = await until(() => cells(slow).join() === "6,6", 800);
    verdict("carte-lente", "Carte personnalisée chargée après une seconde : la grille lui donne sa largeur", !!followed, { avant: early, après: cells(slow) });
    // section de HA : relit la taille à « card-updated » ou à la reconstruction de la carte
    const card = await c.place(DP("T"));
    let told = 0;
    ["card-updated", "ll-rebuild"].forEach((type) => card.addEventListener(type, () => told++, true));
    await c.dp.saveShared(c.hass, "declutter-plus", (l) => { l.T = Object.assign({ grid_options: { columns: 12 } }, tpl("x")); });
    await s.idle();
    verdict("taille-changee-ailleurs", "Template redimensionné ailleurs : la section est prévenue de la nouvelle largeur", told > 0, { annoncée: card._element.getGridOptions(), événements: told });
  }],
  ["taille-variable", async () => {
    // largeur donnée par une variable dans la carte d'un template à une carte
    const inside = { default: { large: 6 }, card: tile("a", null, { grid_options: { columns: "[[large]]", rows: 1 } }) };
    const change = async (raw, modify) => {
      const s = new Server({ system: lib({ T: clone(raw) }) }).addDashboard("lovelace", { views: [view([DP("T"), DP("T", { variables: { large: 3 } })])] });
      const c = await client(s);
      const other = await c.place(DP("T", { variables: { large: 3 } }));
      const u = await new User(c).open();
      await u.edit(0, modify);
      await until(() => c.toasts.length, 2000); // après le message « Enregistré » de Home Assistant
      return { autre_carte: other._element.getGridOptions().columns, template: s.templates().T, messages: u.notices, questions: c.confirms };
    };
    const icon = await change(inside, (x) => Object.assign(x, { icon: "mdi:lamp" }));
    verdict("taille-variable", "Largeur liée à une variable dans la carte : changer autre chose garde la largeur des autres cartes", icon.autre_carte === 3 && icon.template.default.large === 6, icon);
    const size = await change(inside, (x) => Object.assign(x, { grid_options: { columns: 4, rows: 1 } }));
    verdict("taille-variable-changee", "... et changer cette largeur change la valeur par défaut, comme tout réglage lié", size.autre_carte === 3 && size.template.default.large === 4, size);
    const template = { default: { large: 6 }, fields: { large: { label: "Largeur" } }, grid_options: { columns: "[[large]]" }, card: tile("a") };
    const fixed = await change(template, (x) => Object.assign(x, { grid_options: { columns: 4 } }));
    verdict("taille-variable-remplacee", "Largeur variable du template remplacée par une largeur fixe : la variable qui ne sert plus est retirée, et nommée", !fixed.template.default && !fixed.template.fields && fixed.messages.some((x) => /large/.test(x)), fixed);
  }],
  ["carte-vide", async () => {
    const T = Object.assign(grid(tile("a"), "x"), { default: { option: null } });
    T.card.cards[1] = "[[option]]";
    allowError(/Cannot build card without config/); // hui-card.ts, load()
    const c = await client(new Server({ system: lib({ T }) }).addDashboard("lovelace", { views: [view([])] }));
    const card = await c.place(DP("T"));
    const lines = look(card._element);
    verdict("carte-vide", "Carte facultative laissée vide : l'autre s'affiche, ou une erreur le dit", lines.some((x) => x.config && x.config.entity) || lines.some((x) => /^erreur/.test(x)), lines);
  }],
  ["position-element", async () => {
    const T = { E: { element: { type: "state-label", entity: "sensor.a", style: { top: "50%", left: "50%" } } } };
    const c = await client(new Server({ system: lib(T) }).addDashboard("lovelace", { views: [view([])] }));
    const place = async () => {
      // hui-picture-elements-card.ts : style de la carte appliqué juste après la création
      const el = c.doc.createElement("declutter-plus-element");
      el.setConfig({ type: "custom:declutter-plus-element", template: "E", style: { top: "20%", left: "30%" } });
      el.style.setProperty("top", "20%");
      el.style.setProperty("left", "30%");
      el.hass = c.hass;
      c.view.appendChild(el);
      await c.server.idle(60);
      return el.style.top + " " + el.style.left;
    };
    const [first, second] = [await place(), await place()];
    verdict("position-element", "Élément d'une image : même position au premier affichage et aux suivants", first === second, { premier: first, suivant: second });
  }]
]);
