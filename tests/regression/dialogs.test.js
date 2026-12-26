"use strict";
const { until, idle, Server, client, wait, verdict, run, md, tpl, view, DP, CARD0, CARD1, DP_TYPE, grid } = require("../simulated");
const make = (templates, cards) => new Server({ system: { declutter_plus: { version: 1, templates } } }).addDashboard("lovelace", { views: [view(cards)] });
const contents = (raw) => (raw.card.cards || [raw.card]).map((x) => x.content || x.type);

const addFlow = async (profile) => {
  const s = make({ T: grid("a") }, [DP("T"), { type: "tile", entity: "light.autre" }]);
  const c = await client(s, { profile });
  const dlg = await c.openCard(CARD0);
  dlg.editor._previewAction("add", {});
  await until(() => c.picker() && c.picker()._open, 1500);
  const opened = !!(c.picker() && c.picker()._open);
  return { s, c, dlg, opened };
};

run("Fenetres de Home Assistant", [
  ["ajouter-2026.10", async () => {
    const { s, c, dlg, opened } = await addFlow("2026.10");
    c.picker().pick(md("nouvelle"));
    await c.shown("markdown");
    await dlg.save();
    await c.shown(DP_TYPE);
    verdict("ajouter-2026.10", "HA jusqu'a 2026.10 : « Ajouter une carte » ajoute au template et rouvre la carte (temoin)", opened && contents(s.templates().T).join() === "a,nouvelle" && dlg._open && dlg._cardConfig.template === "T", { template: contents(s.templates().T), popup_rouverte: dlg._open });
  }],
  ["ajouter-2026.12", async () => {
    const { c, dlg, opened } = await addFlow("2026.12");
    const said = [...c.toasts, dlg.editor._message && dlg.editor._message.text].filter(Boolean);
    verdict("ajouter-2026.12", "HA 2026.11 et plus : « Ajouter une carte » ouvre le selecteur", opened, { fenetre_ouverte: opened, message_affiche: said });
    // suite : l'utilisateur ferme et modifie une carte ordinaire du dashboard
    dlg.cancel();
    await idle();
    c.opened.length = 0;
    const other = await c.openCard(CARD1);
    verdict("edition-bloquee", "Ensuite, l'editeur des autres cartes du dashboard s'ouvre normalement", other._open && other._cardConfig.type === "tile", { ouvert: !!other._open, recu_par_home_assistant: c.opened });
  }],
  ["carte-detournee", async () => {
    const { s, c, dlg } = await addFlow("2026.12");
    dlg.cancel();
    await idle();
    // l'utilisateur ajoute une carte ordinaire a son dashboard avec le bouton de Home Assistant
    c.fire(c.view, "ll-create-card", { path: ["views", 0, "sections", 0, "cards"] });
    await idle();
    c.picker().pick({ type: "tile", entity: "light.pour_le_dashboard" });
    await c.shown("tile");
    await dlg.save();
    await idle();
    const inDash = JSON.stringify(s.dash.get("lovelace").config).includes("pour_le_dashboard");
    const inTpl = JSON.stringify(s.templates().T).includes("pour_le_dashboard");
    verdict("carte-detournee", "Une carte ajoutee ensuite au dashboard va dans le dashboard", inDash && !inTpl, { dans_le_dashboard: inDash, dans_le_template: inTpl });
  }],
  ["creer-sur-carte-existante", async () => {
    for (const profile of ["2026.10", "2026.6"]) {
      const s = make({}, [DP("")]);
      const c = await client(s, { profile });
      const dlg = await c.openCard(CARD0);
      dlg.editor._previewAction("add", {});
      await until(() => c.picker() && c.picker()._open, 1500);
      c.picker().pick(md("nouvelle"));
      await c.shown("markdown");
      if (profile === "2026.6") dlg.change(md("nouvelle"));
      await dlg.save();
      await c.shown(DP_TYPE);
      await wait(700); // marquage modifie par minuteur
      const active = profile === "2026.6" ? dlg.saveButton : dlg.isDirtyState;
      await dlg.save();
      await idle();
      const saved = s.dash.get("lovelace").config.views[0].sections[0].cards[0];
      verdict("creer-sur-carte-existante-" + profile, "HA " + profile + " : creer un template depuis une carte deja posee, puis Enregistrer, relie la carte", !!saved.template, { bouton_enregistrer: active, templates: Object.keys(s.templates()), carte: saved });
    }
  }],
  ["copier", async () => {
    for (const profile of ["2026.10", "2026.12"]) {
      const s = make({ T: grid("a", "b") }, [DP("T")]);
      const c = await client(s, { profile });
      const dlg = await c.openCard(CARD0);
      c.setClipboard(md("copie precedente")); // presse-papiers deja rempli
      dlg.editor._previewAction("copy", { index: 1 });
      await idle();
      const clip = c.w.sessionStorage.getItem("dashboardCardClipboard");
      verdict("copier-" + profile, "Copier une carte du template (HA " + profile + ") la met dans le presse-papiers", !!clip && JSON.parse(clip).content === "b" && c.clipboard.content === "b", { presse_papiers: clip, connue_de_ha: c.clipboard, message: dlg.editor._message && dlg.editor._message.text });
    }
  }],
  ["modifier-2026.12", async () => {
    const s = make({ T: grid("a", "b") }, [DP("T")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.editor._previewAction("edit", { index: 1 });
    await idle();
    await c.shown("markdown");
    dlg.change(md("b modifiee"));
    await dlg.save();
    await c.shown(DP_TYPE);
    verdict("modifier-2026.12", "HA 2026.12 : modifier une carte du template l'enregistre et rouvre la carte (temoin)", contents(s.templates().T).join() === "a,b modifiee" && dlg._open && dlg._cardConfig.template === "T", { template: contents(s.templates().T), popup_rouverte: dlg._open });
  }],
  ["echap", async () => {
    const s = make({ T: grid("a", "b") }, [DP("T"), { type: "tile", entity: "light.autre" }]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.editor._previewAction("edit", { index: 0 });
    await idle();
    dlg.dismiss();
    await wait(1700); // CLOSE_TIMEOUT_MS compris
    verdict("echap-retour", "Fermer l'editeur d'une carte du template avec Echap ou un clic a cote revient a la carte Declutter Plus (comme Annuler)", !!dlg._open && dlg._cardConfig.template === "T", { popup_rouverte: !!dlg._open });
    if (dlg._open) return;
    await c.openCard(CARD1);
    dlg.cancel();
    await idle();
    verdict("popup-fantome", "Annuler ensuite l'edition d'une carte ordinaire ferme la fenetre", !dlg._open, { rouvre_l_ancienne_carte: dlg._open ? dlg._cardConfig : null });
  }],
  ["retour-telephone", async () => {
    const s = make({ T: grid("a", "b") }, [DP("T")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.editor._previewAction("edit", { index: 0 });
    await idle();
    dlg.change(md("en cours"));
    dlg.back(); // confirmation « quitter sans enregistrer ? »
    await idle();
    dlg.cancel(); // « Quitter »
    await wait(1700);
    verdict("retour-telephone", "Bouton Retour avec des changements puis « Quitter » revient a la carte Declutter Plus", !!dlg._open, { popup_rouverte: !!dlg._open });
  }],
  ["nouvel-essai", async () => {
    const { s, c, dlg } = await addFlow("2026.10");
    c.picker().pick(md("nouvelle"));
    await c.shown("markdown");
    s.fail({ type: "frontend/set_system_data", key: "declutter_plus" });
    await dlg.save(); // echec : HA affiche l'erreur et laisse la fenetre ouverte
    await idle();
    await dlg.save(); // l'utilisateur reessaie
    await idle();
    verdict("nouvel-essai", "Ajout rate puis reessaye : la carte est ajoutee une seule fois", contents(s.templates().T).filter((x) => x === "nouvelle").length === 1, { template: contents(s.templates().T), erreur_affichee: c.toasts });
  }],
  ["reste-paste", async () => {
    const s = make({}, [DP("", { paste: md("collee") })]);
    const c = await client(s, { profile: "2026.10" });
    const dlg = await c.openCard(CARD0, { isNew: true });
    const input = dlg.editor.shadowRoot.querySelector("input.text");
    input.value = "menu";
    input.dispatchEvent(new c.w.Event("input"));
    await idle();
    await dlg.save();
    await idle();
    const saved = s.dash.get("lovelace").config.views[0].sections[0].cards[0];
    verdict("reste-paste", "README : `paste` est « retire a la creation du template »", !("paste" in saved), { template_cree: Object.keys(s.templates()), carte_enregistree: saved });
  }],
  ["coller-yaml", async () => {
    const s = make({}, [DP(undefined, { paste: md("collee") })]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.toggleMode(); // mode YAML : HA retire l'editeur graphique
    await idle();
    const dpCard = dlg.preview._element;
    const btn = dpCard.shadowRoot.querySelector(".dp-add");
    btn.click();
    await idle();
    verdict("coller-yaml", "En mode YAML, « Enregistrer comme template » relie la carte au template cree", !!dlg._cardConfig.template, { templates_crees: Object.keys(s.templates()), carte: dlg._cardConfig });
  }],
  ["supprimer-decluttering", async () => {
    const s = new Server({ system: { declutter_plus: { version: 1, templates: {} } } }).addDashboard("lovelace", { views: [view([DP("D")])], decluttering_templates: { D: tpl("d") } });
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    dlg.editor._previewAction("delete", { index: 0 });
    await idle();
    verdict("supprimer-decluttering", "Supprimer la seule carte d'un template decluttering-card : une reaction (action ou message)", c.confirms.length > 0 || !!dlg.editor._message || c.toasts.length > 0, { confirmations: c.confirms.length, message: dlg.editor._message });
  }],
  ["menu-carte", async () => {
    const s = make({ T: grid("a", "b") }, [DP("T")]);
    const c = await client(s);
    const dlg = await c.openCard(CARD0);
    const calls = [];
    const original = dlg.editor._previewAction;
    dlg.editor._previewAction = function (a) { calls.push(a); return original.apply(this, arguments); };
    const frame = dlg.preview._element.shadowRoot.querySelector("hui-card-edit-mode");
    let escaped = false;
    c.ha.addEventListener("ll-paste-card", () => { escaped = true; });
    c.fire(frame, "ll-cut-card", { path: [0, 0, 0] });
    c.fire(frame, "ll-paste-card", { path: [0, 0, 0] });
    await idle();
    verdict("menu-couper-coller", "HA 2026.11+ : « Couper » et « Coller » du menu d'une carte du template ont un effet", calls.length === 2, { actions_recues: calls, coller_intercepte: !escaped });
  }]
]);
