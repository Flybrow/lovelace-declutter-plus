"use strict";
// Deux onglets ou administrateurs, et réponses perdues (connexion coupée après l'écriture)
const { idle, until, Server, client, User, clone, verdict, run, md, view, DP_TYPE, DP, CARD0, grid } = require("../simulated");
const texts = (raw) => (raw && raw.card ? (raw.card.cards || [raw.card]).map((x) => x.content || x.template || x.entity || x.type) : null);
const make = (templates, cards) => new Server({ system: { declutter_plus: { version: 1, templates } } }).addDashboard("lovelace", { views: [view(cards || [DP("T")])] });
const trash = (s) => s.trash().map((i) => i.name + ":" + texts(i.raw).join("+"));
// version écrite par un autre onglet, à partir de from (celle du serveur) ; silent : pas encore
// reçue ici (abonnement en retard) ; old : onglet encore en version 2.0.5, sans numéros d'écriture
let writes = 0;
const other = (s, change, { silent, from, old } = {}) => {
  const next = clone(from || s.system.declutter_plus);
  change(next.templates);
  if (old) delete next.writes;
  else next.writes = (next.writes || []).concat("autre" + ++writes);
  s.system.declutter_plus = next;
  if (!silent) s.subs.filter((x) => x.key === "declutter_plus").forEach((x) => x.cb({ value: clone(next) }));
};
const SAVE = { type: "frontend/set_system_data", key: "declutter_plus" };
// fait act juste après la prochaine écriture de key
const afterSave = (s, key, act) => {
  const handle = s._handle;
  s._handle = async (msg, user) => {
    const before = clone(s.system.declutter_plus);
    const result = await handle.call(s, msg, user);
    if (msg.type === SAVE.type && msg.key === key) {
      s._handle = handle;
      act(before);
    }
    return result;
  };
};
const failed = (messages) => messages.filter((x) => /Erreur|coupée|Rien n'a/.test(x));
// ouvre l'éditeur de la carte `index` du template T
const editCard = async (c, index) => {
  const dlg = await c.openCard(CARD0);
  await until(() => dlg.editor && dlg.editor._current && dlg.editor._current(), 1500);
  dlg.editor._previewAction("edit", { index });
  await c.shown((x) => x.type !== DP_TYPE);
  return dlg;
};
const back = (c) => c.shown(DP_TYPE, 2500);
const manage = async (ed, name) => {
  ed._go("manage");
  ed._manageOpen = name;
  ed._renderManagePopup();
  await idle();
  return ed._manageEdit.ed;
};

run("Deux onglets, reponses perdues", [
  ["cartes-differentes", async () => {
    const s = make({ T: grid("un", "deux") });
    const c = await client(s);
    const dlg = await editCard(c, 0);
    other(s, (t) => { t.T.card.cards[1] = md("deux (ailleurs)"); t.T.card.cards.unshift(md("zero (ailleurs)")); });
    await idle();
    dlg.change(md("un (ici)"));
    await dlg.save();
    await back(c);
    verdict("cartes-differentes", "Carte 1 changee ici, carte 2 changee et carte ajoutee ailleurs : tout est garde, sans question",
      texts(s.templates().T).join() === "zero (ailleurs),un (ici),deux (ailleurs)" && c.confirms.length === 0, { template: texts(s.templates().T), questions: c.confirms.length });
  }],
  ["meme-carte", async () => {
    const s = make({ T: grid("un", "deux") });
    const c = await client(s);
    c.answers.push(false, true);
    const dlg = await editCard(c, 0);
    other(s, (t) => { t.T.card.cards[0] = md("un (ailleurs)"); });
    await idle();
    dlg.change(md("un (ici)"));
    await dlg.save();
    await idle();
    const refused = { template: texts(s.templates().T), ouvert: dlg._cardConfig && dlg._cardConfig.type, message: c.toasts.slice() };
    verdict("meme-carte-annuler", "Meme carte changee des deux cotes, « Annuler » : rien n'est ecrit, l'editeur reste ouvert",
      refused.template.join() === "un (ailleurs),deux" && refused.ouvert === "markdown" && /Rien n'a été enregistré\.$/.test(refused.message[0]) && !/Erreur/.test(refused.message[0]) && c.confirms.length === 1, Object.assign({ question: c.confirms[0] }, refused));
    await dlg.save();
    await back(c);
    verdict("meme-carte-ok", "Puis « OK » : sa version est ecrite, l'autre est dans la corbeille",
      texts(s.templates().T).join() === "un (ici),deux" && trash(s).includes("T:un (ailleurs)+deux"), { template: texts(s.templates().T), corbeille: trash(s) });
  }],
  ["supprime-ailleurs", async () => {
    const s = make({ T: grid("un", "deux") });
    const c = await client(s);
    const dlg = await editCard(c, 0);
    other(s, (t) => { delete t.T; });
    await idle();
    dlg.change(md("un (ici)"));
    await dlg.save();
    await back(c);
    verdict("supprime-ailleurs", "Template supprime ailleurs pendant l'edition : question, puis recree", c.confirms.length === 1 && texts(s.templates().T).join() === "un (ici),deux", { questions: c.confirms.length, template: texts(s.templates().T) });
  }],
  ["ajout-des-deux", async () => {
    const s = make({ T: grid("un") });
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    await until(() => dlg.editor._current(), 1500);
    dlg.editor._previewAction("add", { index: 0 });
    await until(() => c.picker() && c.picker()._open, 1500);
    other(s, (t) => { t.T.card.cards.push(md("ajoutee ailleurs")); });
    c.picker().pick(md("ajoutee ici"));
    await c.shown("markdown");
    await dlg.save();
    await back(c);
    verdict("ajout-des-deux", "Une carte ajoutee ici et une autre ailleurs : les deux sont la", texts(s.templates().T).join() === "un,ajoutee ailleurs,ajoutee ici" && !c.confirms.length, { template: texts(s.templates().T), questions: c.confirms.length });
  }],
  ["actions-apercu", async () => {
    const results = {};
    for (const [action, payload, expected] of [
      ["move", { index: 0, to: 1 }, "zero,deux,un"],
      ["duplicate", { index: 0 }, "zero,un,un,deux"],
      ["delete", { index: 1 }, "zero,un"],
      ["pasteAfter", { index: 0 }, "zero,un,collee,deux"]
    ]) {
      const s = make({ T: grid("un", "deux") });
      const c = await client(s);
      c.setClipboard(md("collee"));
      const ed = await c.editor({ template: "T" });
      other(s, (t) => { t.T.card.cards.unshift(md("zero")); }, { silent: true }); // pas encore recu ici
      ed._previewAction(action, payload);
      await idle();
      results[action] = { template: texts(s.templates().T).join(), ok: texts(s.templates().T).join() === expected };
    }
    verdict("actions-apercu", "Deplacer, dupliquer, retirer, coller sur un template change ailleurs a l'instant : la bonne carte, rien de perdu", Object.values(results).every((r) => r.ok), results);
  }],
  ["index-perime", async () => {
    const s = make({ T: grid("un", "deux") });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    ed._previewAction("delete", { index: 5 });
    await idle();
    verdict("index-perime", "Retirer une carte qui n'existe plus ne propose pas de supprimer le template", !c.confirms.length && texts(s.templates().T).join() === "un,deux", { questions: c.confirms });
  }],
  ["gestion-description", async () => {
    const s = make({ T: grid("un", "deux"), A: { card: DP("T") } });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    const draft = await manage(ed, "T");
    draft.description = "ma description";
    draft.name = "T2";
    other(s, (t) => { t.T.card.cards[1] = md("deux (ailleurs)"); });
    await idle();
    ed._saveManageEdit();
    await idle();
    const t = s.templates();
    // la version précédente va dans la corbeille sous le nouveau nom : la restaurer ne casse rien
    verdict("gestion-description", "Renommer et decrire un template dont une carte change ailleurs : tout est garde",
      !t.T && t.T2 && t.T2.description === "ma description" && texts(t.T2).join() === "un,deux (ailleurs)" && t.A.card.template === "T2" && trash(s).join() === "T2:un+deux (ailleurs)",
      { noms: Object.keys(t), description: t.T2 && t.T2.description, cartes: texts(t.T2), imbrique: t.A.card.template, corbeille: trash(s), questions: c.confirms.length });
  }],
  ["gestion-variables", async () => {
    const s = make({ T: grid("un", "deux") });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    const draft = await manage(ed, "T");
    draft.vars.push({ name: "content", path: ["cards", 0, "content"], label: "" });
    draft.name = "T2";
    other(s, (t) => { t.T.card.cards[0] = md("un (ailleurs)"); });
    await idle();
    ed._saveManageEdit();
    await idle();
    const t = s.templates();
    verdict("gestion-variables", "Variable ajoutee dans la gestion sur un template change ailleurs : question ; OK garde sa version, l'autre va dans la corbeille",
      c.confirms.some((x) => /modifié ou supprimé ailleurs/.test(x)) && t.T2 && t.T2.card.cards[0].content === "[[content]]" && trash(s).includes("T2:un (ailleurs)+deux"), { questions: c.confirms.length, corbeille: trash(s), cartes: texts(t.T2) });
  }],
  ["reponse-perdue-ajout", async () => {
    // cut : la connexion n'est pas revenue quand l'extension vérifie l'écriture
    const add = async (cut) => {
      const s = make({ T: grid("un") });
      const c = await client(s);
      const dlg = await c.openCard(CARD0);
      await until(() => dlg.editor._current(), 1500);
      dlg.editor._previewAction("add", { index: 0 });
      await until(() => c.picker() && c.picker()._open, 1500);
      c.picker().pick(md("ajoutee"));
      await c.shown("markdown");
      s.lose(Object.assign({ cut }, SAVE));
      await dlg.save();
      return { s, c, dlg };
    };
    const short = await add(false);
    await back(short.c);
    verdict("reponse-perdue-ajout", "Ajout dont la réponse s'est perdue : vérifié au retour de la connexion, une seule carte, sans erreur ni question",
      texts(short.s.templates().T).join() === "un,ajoutee" && short.dlg._cardConfig.type === DP_TYPE && !failed(short.c.toasts).length && !short.c.confirms.length, { template: texts(short.s.templates().T), messages: short.c.toasts, questions: short.c.confirms });
    const { s, c, dlg } = await add(true);
    await idle();
    const first = { ecrit: texts(s.templates().T), ouvert: dlg._cardConfig.type, message: c.toasts.slice() };
    s.online();
    await idle();
    await dlg.save();
    await back(c);
    verdict("coupure-longue-ajout", "Connexion coupée plus longtemps : c'est dit, l'éditeur reste ouvert, et le nouvel essai n'ajoute pas la carte deux fois",
      first.ecrit.join() === "un,ajoutee" && first.ouvert === "markdown" && /peut-être été enregistrée/.test(first.message[0]) && texts(s.templates().T).join() === "un,ajoutee" && !c.confirms.length, { apres_1er_essai: first, apres_2e_essai: texts(s.templates().T), questions: c.confirms.length });
  }],
  ["reponse-perdue-change", async () => {
    const s = make({ T: grid("un", "deux") });
    const c = await client(s);
    const dlg = await editCard(c, 0);
    dlg.change(md("un v2"));
    s.lose(Object.assign({ cut: true }, SAVE));
    await dlg.save();
    await idle();
    s.online();
    await idle();
    dlg.change(md("un v3"));
    await dlg.save();
    await back(c);
    verdict("reponse-perdue-change", "Coupure longue, puis carte encore changee avant le nouvel essai : pas de question, derniere version ecrite",
      texts(s.templates().T).join() === "un v3,deux" && !c.confirms.length && trash(s).join() === "T:un+deux", { template: texts(s.templates().T), questions: c.confirms.length, corbeille: trash(s) });
  }],
  ["reponse-perdue-puis-ailleurs", async () => {
    // écrit avant la coupure, puis template changé par un autre administrateur avant le nouvel essai
    const add = async (then) => {
      const s = make({ T: grid("un") });
      const u = await new User(await client(s)).open();
      await u.add(md("ajoutée"), async () => {
        s.lose(Object.assign({ cut: true }, SAVE));
        await u.save();
        other(s, (t) => { t.T.card.cards[0] = md("un (ailleurs)"); }, { silent: true });
        s.online();
        await u.idle();
        if (then) await then(u);
      });
      return { template: texts(s.templates().T).join(), corbeille: trash(s), questions: u.c.confirms, messages: u.c.toasts };
    };
    const same = await add(null);
    verdict("reponse-perdue-puis-ailleurs", "Coupure longue, template changé ailleurs, puis nouvel essai : la carte n'est pas en double, sans question", same.template === "un (ailleurs),ajoutée" && !same.questions.length, same);
    const changed = await add((u) => u.dialog.change(md("ajoutée v2")));
    verdict("reponse-perdue-puis-ailleurs-change", "Même chose, carte encore changée avant le nouvel essai : la question est posée, l'autre version va dans la corbeille", changed.questions.length === 1 && /ailleurs/.test(changed.questions[0]) && changed.template === "un,ajoutée v2" && changed.corbeille.includes("T:un (ailleurs)+ajoutée"), changed);
  }],
  ["reponse-perdue-creation", async () => {
    const s = make({}, [DP("")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    await until(() => dlg.editor && dlg.editor._built, 1500);
    dlg.editor._previewAction("add", { index: 0 });
    await until(() => c.picker() && c.picker()._open, 1500);
    c.picker().pick(md("nouvelle"));
    await c.shown("markdown");
    s.lose(Object.assign({ cut: true }, SAVE));
    await dlg.save();
    await idle();
    s.online();
    await idle();
    await dlg.save();
    await back(c);
    const names = Object.keys(s.templates());
    verdict("reponse-perdue-creation", "Creation pendant une coupure longue, puis nouvel essai : un seul template", names.join() === "markdown" && dlg._cardConfig.template === "markdown", { templates: names, carte: dlg._cardConfig });
    // nouvel essai abandonne, puis autre creation : la premiere n'est pas remplacee
    const s2 = make({}, [DP("")]);
    const c2 = await client(s2);
    const d2 = await c2.openCard(CARD0);
    await until(() => d2.editor && d2.editor._built, 1500);
    const create = async (text) => {
      d2.editor._previewAction("add", { index: 0 });
      await until(() => c2.picker() && c2.picker()._open, 1500);
      c2.picker().pick(md(text));
      await c2.shown("markdown");
    };
    await create("premiere");
    s2.lose(Object.assign({ cut: true }, SAVE));
    await d2.save();
    await idle();
    s2.online();
    await idle();
    d2.cancel();
    await back(c2);
    await create("seconde");
    await d2.save();
    await back(c2);
    const t = s2.templates();
    verdict("reponse-perdue-abandon", "Coupure longue puis abandon, et nouvelle creation : la premiere n'est pas remplacee", texts(t.markdown).join() === "premiere" && texts(t.markdown_2).join() === "seconde", Object.keys(t).map((k) => k + ":" + texts(t[k])));
  }],
  ["reponse-perdue-nom", async () => {
    const s = make({}, [DP("")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    await until(() => dlg.editor && dlg.editor._built, 1500);
    dlg.editor._go("create");
    const input = dlg.editor.shadowRoot.querySelector("input.text");
    input.value = "menu";
    input.dispatchEvent(new c.w.Event("input", { bubbles: true }));
    await idle();
    s.lose(Object.assign({ cut: true }, SAVE));
    await dlg.save();
    await idle();
    const message = c.toasts.slice();
    s.online();
    await idle();
    await dlg.save();
    await until(() => !dlg._params, 2000);
    await idle();
    const saved = s.dash.get("lovelace").config.views[0].sections[0].cards[0];
    verdict("reponse-perdue-nom", "Creation par nom pendant une coupure longue, puis nouvel essai : template cree et carte enregistree", failed(message).length === 1 && Object.keys(s.templates()).join() === "menu" && saved.template === "menu", { premier_message: message, templates: Object.keys(s.templates()), carte: saved });
  }],
  ["reponse-perdue-creation-ailleurs", async () => {
    // template créé avant la coupure, puis changé par un autre administrateur avant le nouvel essai
    const seen = {};
    for (const how of ["première carte ajoutée", "nom saisi", "Enregistrer comme template"]) {
      const s = make({}, [how === "Enregistrer comme template" ? DP("", { paste: md("un") }) : DP("")]);
      const u = await new User(await client(s)).open();
      const change = () => {
        const [name] = Object.keys(s.templates());
        other(s, (t) => { t[name].card = grid("ailleurs").card; }, { silent: true });
        s.online();
        return u.idle();
      };
      if (how !== "Enregistrer comme template") await u.create(how === "nom saisi" ? "menu" : "autre");
      s.lose(Object.assign({ cut: true }, SAVE));
      if (how === "première carte ajoutée") await u.add(md("un"), async () => { await u.save(); await change(); });
      else {
        const act = how === "nom saisi" ? () => u.save() : async () => { (await until(() => u.preview.querySelector(".dp-add"), 3000)).click(); await u.idle(); };
        await act();
        await change();
        if (how === "nom saisi" || u.config.paste) await act();
      }
      if (u.dialog._params) await u.save();
      await idle();
      const [card] = s.cards("lovelace");
      seen[how] = [Object.entries(s.templates()).map(([name, raw]) => name + "=" + texts(raw)).join(), card.template in s.templates(), u.c.confirms.length, !!u.dialog._params];
    }
    verdict("reponse-perdue-creation-ailleurs", "Template créé pendant une coupure longue, changé ailleurs, puis nouvel essai : un seul template, sans erreur ni question",
      Object.values(seen).every(([list, isLinked, asked, isOpen]) => /^\w+=ailleurs$/.test(list) && isLinked && !asked && !isOpen), seen);
  }],
  ["reponse-perdue-renommage", async () => {
    const s = make({ T: grid("un"), A: { card: DP("T") } });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    const draft = await manage(ed, "T");
    draft.name = "T2";
    s.lose(Object.assign({ cut: true }, SAVE));
    ed._saveManageEdit();
    await idle();
    const first = { noms: Object.keys(s.templates()), message: ed._message && ed._message.text };
    s.online();
    await idle();
    ed._saveManageEdit();
    await idle();
    const t = s.templates();
    const card = s.dash.get("lovelace").config.views[0].sections[0].cards[0];
    verdict("reponse-perdue-renommage", "Renommage pendant une coupure longue, puis nouvel essai : renomme une fois, les cartes suivent",
      /Connexion coupée pendant le renommage/.test(first.message) && Object.keys(t).sort().join() === "A,T2" && t.A.card.template === "T2" && card.template === "T2" && !c.confirms.some((x) => /existe déjà|ailleurs/.test(x)), { apres_1er_essai: first, noms: Object.keys(t), carte: card.template, corbeille: trash(s), questions: c.confirms.map((x) => x.slice(0, 40)) });
  }],
  ["reponse-perdue-doublons", async () => {
    // geste dont la réponse se perd : sans message d'erreur, personne ne le refait
    const lost = async (templates, card, act, prepare) => {
      const s = make(templates, [card, md("un"), md("deux")]);
      const u = await new User(await client(s)).open();
      if (prepare) await prepare(u);
      s.lose(SAVE);
      await act(u);
      return { templates: Object.keys(s.templates()).map((k) => k + " = " + texts(s.templates()[k]).join("+")).join(), erreurs: failed(u.notices), messages: u.notices };
    };
    const once = (result, expected) => result.templates === expected && !result.erreurs.length && result.messages.length > 0;
    const pasted = await lost({}, DP("", { paste: md("collée") }), async (u) => {
      (await until(() => u.preview.querySelector(".dp-add"), 3000)).click();
      await u.idle();
    });
    verdict("doublon-template-colle", "« Enregistrer comme template », réponse perdue : un seul template, et pas d'erreur qui ferait recommencer", once(pasted, "markdown = collée"), pasted);
    const section = await lost({ T: grid("a") }, DP("T"), (u) => u.importSection(0));
    verdict("doublon-section", "Même chose pour « Importer une section » dans un template", once(section, "T = a+un+deux"), section);
    const created = await lost({}, DP(""), (u) => u.importSection(0), (u) => u.create("menu"));
    verdict("doublon-section-nouveau", "Même chose pour un nouveau template nommé", once(created, "menu = un+deux"), created);
    const copied = await lost({ T: grid("un") }, DP("T"), async (u) => {
      await u.manage();
      await u.duplicateTemplate("T");
    });
    verdict("doublon-copie", "Même chose pour Dupliquer dans la gestion", once(copied, "T = un,T_copy = un"), copied);
  }],
  ["coupure-longue", async () => {
    const s = make({ T: grid("a") }, [DP("T"), md("un"), md("deux")]);
    const u = await new User(await client(s)).open();
    s.lose(Object.assign({ cut: true }, SAVE));
    await u.importSection(0);
    const told = u.notices.slice();
    s.online();
    await u.idle();
    verdict("coupure-longue", "Import pendant une coupure longue : le message invite à vérifier, et l'aperçu montre ensuite ce qui a été enregistré", /Vérifiez avant de recommencer/.test(told[0]) && u.bars.length === 3, { messages: told, cartes_affichées: u.bars.length });
    // coupée avant d'écrire : rien n'est enregistré, et c'est dit sans jargon
    s.offline.add("u1");
    await u.importSection(0);
    const off = u.notices.slice();
    s.online();
    await u.idle();
    verdict("hors-connexion", "Import hors connexion : rien n'est enregistré, et c'est dit", texts(s.templates().T).length === 3 && failed(off).length === 1, { messages: off, template: texts(s.templates().T) });
  }],
  ["coupures-suivies", async () => {
    // coupée de nouveau juste après : à la vérification de l'écriture, ou au nouvel essai
    const READ = { type: "frontend/get_system_data", key: "declutter_plus" };
    const s = make({ T: grid("a") }, [DP("T"), md("un"), md("deux")]);
    const u = await new User(await client(s)).open();
    s.lose(SAVE);
    afterSave(s, SAVE.key, () => s.lose(READ));
    await u.importSection(0);
    verdict("coupures-suivies", "Coupée pendant l'enregistrement, puis pendant sa vérification : fait une fois, sans erreur", texts(s.templates().T).join() === "a,un,deux" && !failed(u.notices).length, { template: texts(s.templates().T), messages: u.notices });
    const s2 = make({ T: grid("un") }).addDashboard("autre", { views: [view([DP("T"), DP("T")])] });
    const u2 = await new User(await client(s2)).open();
    await u2.manage();
    // demande perdue, puis réponse perdue à la relecture
    u2.c.onConfirm = () => {
      s2.lose({ type: "lovelace/dashboards/list" });
      s2.fail({ type: "lovelace/config/save", url_path: "autre", error: { code: 3, message: "Connection lost" } });
    };
    await u2.rename("T", "T2");
    const cards = s2.dash.get("autre").config.views[0].sections[0].cards.map((x) => x.template);
    verdict("coupures-suivies-renommage", "Même chose pendant un renommage : template et cartes renommés, compte juste", !!s2.templates().T2 && cards.join() === "T2,T2" && u2.notices.some((x) => /3 carte\(s\) mise\(s\) à jour sur 2 dashboard/.test(x)) && !failed(u2.notices).length, { cartes: cards, messages: u2.notices });
    // la corbeille affichée après une suppression est la bonne
    const s3 = make({ T: grid("un"), U: grid("deux") });
    const u3 = await new User(await client(s3)).open();
    await u3.manage();
    afterSave(s3, SAVE.key, () => s3.lose({ type: "frontend/get_system_data", key: "declutter_plus_trash" }));
    await u3.deleteTemplate("U");
    const shown = [...u3.popup.querySelectorAll(".trash-row .name")].map((x) => x.textContent);
    verdict("coupures-suivies-corbeille", "Coupée quand la corbeille est relue : elle est affichée à jour", shown.join() === "U" && !failed(u3.notices).length, { affichée: shown, messages: u3.notices });
  }],
  ["coupure-reelle", async () => {
    // vraie bibliothèque WebSocket de Home Assistant ; received : le serveur a reçu l'écriture
    for (const [id, received] of [["coupure-reelle-apres", true], ["coupure-reelle-avant", false]]) {
      const s = make({ T: grid("a") }, [DP("T"), md("un"), md("deux")]);
      const c = await client(s, { real: true });
      const u = await new User(c).open();
      c.link.when((m) => m.type === SAVE.type && m.key === SAVE.key, 300, received);
      await u.importSection(0);
      await until(() => u.notices.length, 6000);
      verdict(id, "Vraie connexion coupée juste " + (received ? "après" : "avant") + " l'écriture : faite une fois, sans erreur", texts(s.templates().T).join() === "a,un,deux" && !failed(u.notices).length, { template: texts(s.templates().T), messages: u.notices });
      c.conn.close();
    }
  }],
  ["en-meme-temps", async () => {
    // un autre onglet écrit pendant l'enregistrement : les deux modifications restent
    const elsewhere = (t) => { t.T.card.cards[0] = md("un (ailleurs)"); };
    const play = async (key, act) => {
      const s = make({ T: grid("un") }, [DP("T"), md("deux")]);
      const u = await new User(await client(s)).open();
      afterSave(s, key, (before) => act(s, before));
      await u.importSection(0);
      return { template: texts(s.templates().T).join(), écritures: s.calls.filter((m) => m.type === SAVE.type && m.key === SAVE.key).length, erreurs: failed(u.notices), questions: u.c.confirms };
    };
    const before = await play("declutter_plus_trash", (s) => other(s, elsewhere, { silent: true }));
    verdict("en-meme-temps-avant", "Autre onglet qui écrit entre la lecture et l'écriture : sa modification est gardée", before.template === "un (ailleurs),deux" && !before.erreurs.length && !before.questions.length, before);
    const after = await play("declutter_plus", (s, read) => other(s, elsewhere, { from: read }));
    verdict("en-meme-temps-apres", "Autre onglet qui écrase l'écriture : elle est refaite sur sa version", after.template === "un (ailleurs),deux" && after.écritures === 2 && !after.erreurs.length && !after.questions.length, after);
    const old = await play("declutter_plus", (s) => other(s, elsewhere, { old: true }));
    verdict("en-meme-temps-ancien", "Autre onglet encore en version 2.0.5, qui écrit à la suite : la carte n'est pas ajoutée deux fois", old.template === "un (ailleurs),deux" && old.écritures === 1, old);
    // la même carte des deux côtés : question
    const s = make({ T: grid("un") });
    const u = await new User(await client(s)).open();
    afterSave(s, "declutter_plus", (read) => other(s, elsewhere, { from: read }));
    await u.edit(0, () => md("un (ici)"));
    verdict("en-meme-temps-meme-carte", "Même carte changée dans les deux onglets : la question est posée", texts(s.templates().T).join() === "un (ici)" && u.c.confirms.length === 1 && trash(s).includes("T:un (ailleurs)"), { template: texts(s.templates().T), questions: u.c.confirms, corbeille: trash(s) });
  }],
  ["coupure-dashboard", async () => {
    // réponse perdue pour un dashboard pendant le renommage : pas compté deux fois, pas signalé à tort
    const s = make({ T: grid("un") }).addDashboard("autre", { views: [view([DP("T"), DP("T")])] });
    const c = await client(s);
    const ed = await c.editor({ template: "T" });
    const draft = await manage(ed, "T");
    draft.name = "T2";
    s.lose({ type: "lovelace/config/save", url_path: "autre" });
    ed._saveManageEdit();
    await idle(200);
    const cards = s.dash.get("autre").config.views[0].sections[0].cards.map((x) => x.template);
    verdict("coupure-dashboard", "Renommage : reponse perdue pour un dashboard, second essai automatique, compte juste", cards.join() === "T2,T2" && /3 carte\(s\) mise\(s\) à jour sur 2 dashboard/.test(ed._message.text), { cartes: cards, message: ed._message.text });
  }]
]);
