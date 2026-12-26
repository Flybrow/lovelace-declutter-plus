"use strict";
// Valeurs des variables : changer celle d'une carte ne doit pas changer les autres sans le dire
const { Server, client, User, run, verdict, DP, tpl, grid, md, view, lib, look, clone } = require("../simulated");

const tile = (extra) => Object.assign({ type: "tile", entity: "light.a" }, extra);
// ouvre la 1re carte du dashboard, modifie une carte de son template ; renvoie ce qu'affichent
// ensuite les autres cartes du dashboard
async function edit(raw, cards, changes, index) {
  const s = new Server({ system: lib({ T: clone(raw) }) }).addDashboard("lovelace", { views: [view(cards)] });
  const c = await client(s);
  const others = [];
  for (const card of cards.slice(1)) others.push(await c.place(card));
  const u = await new User(c).open();
  await u.edit(index || 0, (x) => Object.assign(x, changes));
  return { s, u, others: others.map((x) => look(x._element).map((y) => y.config)[0]), carte: u.config, template: s.templates().T, questions: c.confirms, messages: u.notices };
}
const seen = (r) => ({ autres: r.others, carte: r.carte.variables, template: r.template, questions: r.questions, messages: r.messages });

run("Valeurs", [
  ["sans-valeur", async () => {
    const card = (entity) => DP("T", entity ? { variables: { entity } } : {});
    const raw = { card: tile({ entity: "[[entity]]" }) };
    const r = await edit(raw, [card(), card("light.cuisine"), card("light.chambre")], { entity: "light.salon" });
    verdict("sans-valeur", "README : variable sans défaut ni valeur, choisie dans l'éditeur : seule cette carte change", r.others.map((x) => x.entity).join() === "light.cuisine,light.chambre", seen(r));
    const known = await edit(raw, [card("light.a"), card("light.cuisine")], { entity: "light.salon" });
    verdict("avec-valeur", "Même chose quand la carte a déjà une valeur : seule cette carte change", known.others[0].entity === "light.cuisine" && known.carte.variables.entity === "light.salon", seen(known));
  }],
  ["defaut-qui-cite", async () => {
    // exemple du README : name vaut [[entity]] par défaut
    const raw = { default: { entity: "light.cuisine", name: "[[entity]]" }, card: tile({ entity: "[[entity]]", name: "[[name]]" }) };
    const r = await edit(raw, [DP("T"), DP("T", { variables: { name: "Chambre" } })], { name: "Salon" });
    verdict("defaut-qui-cite", "Défaut qui cite une autre variable (exemple du README) : changer le réglage garde le nom des autres cartes, ou le dit", r.others[0].name === "Chambre" || r.questions.length > 0, seen(r));
    const raw2 = { default: { options: { action: "none" } }, card: tile({ tap_action: "[[options]]" }) };
    const r2 = await edit(raw2, [DP("T"), DP("T", { variables: { options: { action: "toggle" } } })], { tap_action: { action: "more-info" } });
    verdict("defaut-objet", "Même chose quand le défaut est un objet ou une liste", r2.others[0].tap_action.action === "toggle" || r2.questions.length > 0, seen(r2));
  }],
  ["gestion", async () => {
    const T = { default: { name: "[[entity]]", icon: "mdi:lamp" }, card: tile({ entity: "[[entity]]", name: "[[name]]", icon: "[[icon]]" }) };
    const s = new Server({ system: lib({ T }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const u = await new User(await client(s)).open();
    await u.manage();
    await u.unfold("T");
    const chips = [...u.row("T").querySelectorAll(".chip")].map((x) => x.firstChild.textContent.trim());
    verdict("gestion-variables", "Gérer les templates montre toutes les variables, même sans valeur à afficher", chips.length === 3, { affichées: chips });
  }],
  ["retiree", async () => {
    const T = grid("un", tile({ entity: "[[piece]]" }));
    T.default = { piece: "light.salon" };
    const make = () => new Server({ system: lib({ T: clone(T) }) }).addDashboard("lovelace", { views: [view([DP("T"), DP("T", { variables: { piece: "light.cuisine" } })])] });
    const s = make();
    const u = await new User(await client(s)).open();
    await u.remove(1);
    verdict("retiree-message", "README : variable retirée avec sa carte : un message la nomme", u.notices.concat(u.c.confirms).some((x) => /piece/.test(x)), { messages: u.notices, questions: u.c.confirms });
    const s2 = make();
    const c2 = await client(s2);
    const other = await c2.place(DP("T", { variables: { piece: "light.cuisine" } }));
    const u2 = await new User(c2).open();
    await u2.cut(1);
    await u2.paste(0, c2.clipboard);
    const entity = look(other._element).map((x) => x.config && x.config.entity).filter(Boolean)[0];
    verdict("couper-coller", "Couper puis coller une carte dans le même template garde ses variables, ou le dit", entity === "light.cuisine" || u2.notices.concat(c2.confirms).some((x) => /piece/.test(x)), { autre_carte: entity, template: s2.templates().T, messages: u2.notices });
  }],
  ["largeur-en-texte", async () => {
    const s = new Server({ system: lib({ T: { grid_options: { columns: "[[largeur]]" }, card: tile() } }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const c = await client(s);
    const card = await c.place(DP("T", { variables: { largeur: "6" } })); // saisie dans un champ texte
    const { columns } = card._element.getGridOptions();
    verdict("largeur-en-texte", "Largeur variable, 6 saisi dans le champ texte proposé : la carte fait 6 colonnes", columns === 6, { largeur_annoncée: columns });
  }],
  ["suggestions", async () => {
    const T = {
      lampes: { fields: { l: { selector: { entity: { multiple: true, domain: "light" } } } }, card: { type: "entities", entities: "[[l]]" } },
      degres: { fields: { s: { selector: { entity: { filter: [{ domain: "sensor", device_class: "temperature" }] } } } }, card: tile({ entity: "[[s]]" }) },
      autre: tpl("x")
    };
    const c = await client(new Server({ system: lib(T) }).addDashboard("lovelace", { views: [view([])] }));
    await c.dp.loadLibrary(c.hass, "declutter-plus");
    const suggest = c.w.customCards.find((x) => x.getEntitySuggestion).getEntitySuggestion;
    c.hass.states["sensor.puissance"] = { entity_id: "sensor.puissance", attributes: { device_class: "power" } };
    const power = suggest(c.hass, "sensor.puissance");
    verdict("suggestion-classe", "Template pour des températures : pas proposé pour un capteur de puissance", !power, { suggestion: power && power.config });
    c.hass.states["sensor.salon"] = { entity_id: "sensor.salon", attributes: { device_class: "temperature" } };
    const [warm, door] = [suggest(c.hass, "sensor.salon"), suggest(c.hass, "lock.porte")];
    verdict("suggestion-domaine", "Suggestion d'une entité : le template dont une variable l'accepte, sinon rien", !!warm && warm.config.template === "degres" && warm.config.variables.s === "sensor.salon" && !door, { capteur: warm && warm.config, serrure: door && door.config });
    const lamp = suggest(c.hass, "light.a");
    verdict("suggestion-liste", "Template dont la variable attend une liste d'entités : la suggestion donne une liste", lamp.config.variables.l.join() === "light.a", { suggestion: lamp && lamp.config });
  }],
  ["suggestions-filtres", async () => {
    // autres filtres du sélecteur d'entité de Home Assistant
    const field = (entity) => ({ fields: { e: { selector: { entity } } }, card: tile({ entity: "[[e]]" }) });
    const T = {
      a_hue: field({ filter: { integration: "hue" } }),
      b_liste: field({ include_entities: ["light.liste"] }),
      c_sans: field({ domain: "switch", exclude_entities: ["switch.non"] }),
      d_deux: field({ filter: [{ domain: "cover" }, { domain: ["fan", "climate"], device_class: "x" }] })
    };
    const c = await client(new Server({ system: lib(T) }).addDashboard("lovelace", { views: [view([])] }));
    await c.dp.loadLibrary(c.hass, "declutter-plus");
    const suggest = c.w.customCards.find((x) => x.getEntitySuggestion).getEntitySuggestion;
    c.hass.entities = { "light.hue": { platform: "hue" }, "light.autre": { platform: "zha" } };
    const found = {};
    ["light.hue", "light.autre", "light.liste", "switch.oui", "switch.non", "cover.a", "fan.a"].forEach((id) => {
      const x = suggest(c.hass, id);
      found[id] = x && x.config.template;
    });
    const expected = { "light.hue": "a_hue", "light.autre": null, "light.liste": "b_liste", "switch.oui": "c_sans", "switch.non": null, "cover.a": "d_deux", "fan.a": null };
    verdict("suggestions-filtres", "Suggestion : intégration, listes d'entités et filtres multiples du sélecteur sont respectés", JSON.stringify(found) === JSON.stringify(expected), found);
  }],
  ["carte-variable", async () => {
    // carte entière donnée par une variable : rien à ouvrir, on dit quoi changer
    const raw = { default: { carte: md("un") }, card: { type: "custom:declutter-plus-grid", cards: ["[[carte]]", md("deux")] } };
    const s = new Server({ system: lib({ T: raw }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
    const u = await new User(await client(s)).open();
    const parent = u.dialog._params;
    await u.menu(0, "ll-edit-card");
    const told = u.notices.slice();
    verdict("carte-variable", "Modifier une carte qui est la valeur d'une variable : le message dit quelle variable changer, rien ne s'ouvre", u.dialog._params === parent && told.some((x) => /variable « carte »/.test(x)), { messages: told, éditeur: u.config });
    await u.edit(1, () => md("deux bis"));
    verdict("carte-variable-voisine", "... et la carte d'à côté se modifie normalement", s.templates().T.card.cards[1].content === "deux bis" && s.templates().T.card.cards[0] === "[[carte]]", s.templates().T);
    await u.remove(1);
    const shown = look((await u.c.place(DP("T")))._element).map((x) => (x.config ? x.config.content : x));
    verdict("carte-variable-seule", "... et la supprimer laisse un template qui s'affiche encore", shown.includes("un") && !shown.some((x) => /^erreur/.test(x)), { affiche: shown, template: s.templates().T });
  }],
  ["cartes-variables", async () => {
    // toutes les cartes données par une seule variable
    const raw = { default: { liste: [md("un"), md("deux"), md("trois")] }, card: { type: "custom:declutter-plus-grid", cards: "[[liste]]" } };
    const acts = { modifier: (u) => u.menu(1, "ll-edit-card"), supprimer: (u) => u.remove(1), dupliquer: (u) => u.duplicate(0), couper: (u) => u.cut(1), coller: (u) => u.paste(0, md("x")), déplacer: (u) => u.move(0, 2) };
    const wrong = {};
    for (const [name, act] of Object.entries(acts)) {
      const s = new Server({ system: lib({ T: clone(raw) }) }).addDashboard("lovelace", { views: [view([DP("T")])] });
      const u = await new User(await client(s)).open();
      const parent = u.dialog._params;
      await act(u);
      const same = JSON.stringify(s.templates().T) === JSON.stringify(raw) && u.dialog._params === parent && !u.c.confirms.length;
      if (!same || !u.notices.some((x) => /variable « liste »/.test(x))) wrong[name] = { template: s.templates().T || "supprimé", messages: u.notices, questions: u.c.confirms };
    }
    verdict("cartes-variables", "Cartes données par une variable : chaque bouton de l'aperçu dit quelle variable changer, sans rien modifier", !Object.keys(wrong).length, wrong);
  }],
  ["texte-a-crochets", async () => {
    // texte entre crochets qui n'est pas une variable, saisi dans un réglage lié
    const raw = { default: { label: "Salon" }, fields: { label: { label: "Libellé" } }, card: tile({ name: "[[label]]" }) };
    const wrong = {};
    for (const text of ["[[[ return entity.state; ]]]", "{{ [[1,2]] }}", "[[Page wiki]]"]) {
      const r = await edit(raw, [DP("T"), DP("T", { variables: { label: "Cuisine" } })], { name: text });
      if (r.others[0].name !== "Cuisine" || r.template.card.name !== "[[label]]" || r.template.default.label !== text) wrong[text] = seen(r);
    }
    verdict("texte-a-crochets", "JavaScript de button-card ou autre texte à crochets saisi dans un réglage lié : il devient la valeur de la variable, les autres cartes gardent la leur", !Object.keys(wrong).length, wrong);
    const r = await edit(Object.assign({}, raw, { default: { label: "Salon", autre: "x" } }), [DP("T")], { name: "[[autre]]" });
    verdict("texte-variable", "Une vraie variable saisie dans un réglage lié y reste", r.template.card.name === "[[autre]]", seen(r));
  }],
  ["variables-en-liste", async () => {
    // carte Declutter Plus contenue dans un template, variables écrites en liste (decluttering-card)
    const T = {
      IN: { default: { nom: "x", couleur: "bleu" }, card: tile({ name: "[[nom]]", color: "[[couleur]]" }) },
      OUT: { default: { titre: "Salon" }, card: { type: "custom:declutter-plus-grid", cards: [md("tête"), DP("IN", { variables: [{ nom: "[[titre]]" }, { couleur: "rouge" }] })] } }
    };
    const s = new Server({ system: lib(T) }).addDashboard("lovelace", { views: [view([DP("OUT"), DP("OUT", { variables: { titre: "Cuisine" } })])] });
    const c = await client(s);
    const other = await c.place(DP("OUT", { variables: { titre: "Cuisine" } }));
    const u = await new User(c).open();
    await u.editNested(1, "couleur", "vert");
    const card = look(other._element).map((x) => x.config).filter((x) => x && x.type === "tile")[0];
    verdict("variables-en-liste", "Variables d'une carte imbriquée écrites en liste : en changer une laisse les autres liées", card.name === "Cuisine" && card.color === "vert", { autre_carte: card, template: s.templates().OUT });
  }],
  ["valeur-vide", async () => {
    // titre masqué exprès sur cette carte ; formulaire de Home Assistant (ha-form.ts) : chaque
    // changement renvoie toutes les valeurs
    const T = { default: { titre: "Salon", icone: "mdi:lamp" }, card: tile({ name: "[[titre]]", icon: "[[icone]]" }) };
    const c = await client(new Server({ system: lib({ T }) }).addDashboard("lovelace", { views: [view([DP("T", { variables: { titre: "", icone: "mdi:a" } })])] }));
    c.w.customElements.define("ha-form", class extends c.w.HTMLElement {
      change(name, value) {
        this.data = Object.assign({}, this.data, { [name]: value });
        c.fire(this, "value-changed", { value: this.data });
      }
    });
    const u = await new User(c).open();
    u.panel.querySelector("ha-form").change("icone", "mdi:sofa");
    await u.idle();
    const kept = u.config.variables;
    u.panel.querySelector("ha-form").change("icone", "");
    await u.idle();
    verdict("valeur-vide", "Variable vide exprès sur une carte : elle le reste quand on en change une autre ; un champ vidé reprend le défaut", kept.titre === "" && kept.icone === "mdi:sofa" && !("icone" in u.config.variables) && u.config.variables.titre === "", { après_changement: kept, après_effacement: u.config.variables });
  }],
  ["citee-par-un-defaut", async () => {
    // « piece » ne sert que dans la valeur par défaut de « nom »
    const field = { label: "Pièce", selector: { select: { options: ["salon", "cuisine"] } } };
    const make = async (fields) => {
      const T = Object.assign({ default: { nom: "Lampe [[piece]]" }, card: tile({ name: "[[nom]]" }) }, fields);
      const s = new Server({ system: lib({ T }) }).addDashboard("lovelace", { views: [view([DP("T", { variables: { piece: "salon" } })])] });
      return { s, u: await new User(await client(s)).open() };
    };
    const { s, u } = await make({ fields: { piece: field } });
    await u.edit(0, (x) => Object.assign(x, { icon: "mdi:lamp" }));
    verdict("citee-par-un-defaut", "Variable citée seulement par le défaut d'une autre : son champ reste après une modification", JSON.stringify(s.templates().T.fields.piece) === JSON.stringify(field), s.templates().T);
    const plain = await make();
    const labels = [...plain.u.panel.querySelectorAll("label.lbl")].map((x) => x.textContent);
    verdict("citee-par-un-defaut-proposee", "... elle est proposée dans la carte, même sans champ", labels.includes("piece"), { champs: labels });
    await plain.u.click(/^Changer de template/);
    plain.u.panel.querySelector(".tile").click();
    await plain.u.idle();
    const name = look(plain.u.dialog.preview._element).map((x) => x.config && x.config.name).filter(Boolean)[0];
    verdict("citee-par-un-defaut-choisir", "... et choisir de nouveau ce template garde sa valeur", name === "Lampe salon", { affiche: name, carte: plain.u.config });
  }]
]);
