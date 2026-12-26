"use strict";
// Fin de la création : le panneau ne doit pas délier la carte du template qui vient d'être créé
const { idle, until, Server, client, User, verdict, run, md, view, DP_TYPE, CARD0, lib, brief } = require("../simulated");
const saved = (s) => s.dash.get("lovelace").config.views[0].sections[0].cards[0];
const names = (s) => Object.keys(s.templates());
const open = async (config, prepare) => {
  const s = new Server({ system: lib({}) }).addDashboard("lovelace", { views: [view([Object.assign({ type: DP_TYPE }, config), md("autre"), { type: "tile", entity: "light.a" }])] });
  const c = await client(s);
  const dlg = await c.openCard(CARD0);
  await until(() => dlg.editor && dlg.editor._built, 1500);
  if (prepare) await prepare(c, dlg, s);
  return { s, c, dlg };
};
const type = async (c, dlg, text) => {
  const input = dlg.editor.shadowRoot.querySelector("input.text");
  input.value = text;
  input.dispatchEvent(new c.w.Event("input", { bubbles: true }));
  await idle();
};
// écran de création, nom saisi
const named = async (c, dlg) => {
  dlg.editor._go("create");
  await type(c, dlg, "menu");
};
const finish = async (dlg) => {
  await dlg.save();
  await until(() => !dlg._params, 2000);
  await idle();
};
run("Creation d'un template", [
  ["apercu", async () => {
    const { s, dlg } = await open({ template: "", paste: md("collee") });
    const button = dlg.preview._element.shadowRoot.querySelector(".dp-add");
    button.click();
    await idle(200);
    const linked = dlg._cardConfig.template;
    await finish(dlg);
    verdict("apercu", "Carte collee, « Enregistrer comme template » dans l'apercu, puis Enregistrer : la carte est reliee au template cree", names(s).join() === "markdown" && linked === "markdown" && saved(s).template === "markdown" && !saved(s).paste, { bouton: button.textContent, templates: names(s), relie: linked, carte: saved(s) });
  }],
  ["import-section", async () => {
    const { s, dlg } = await open({ template: "" }, named);
    const section = { label: "x", title: "x", cards: [md("autre"), { type: "tile", entity: "light.a" }] };
    dlg.editor._importCards(section);
    await idle(200);
    const seen = { vue: dlg.editor._currentView(), relie: dlg._cardConfig.template };
    await finish(dlg);
    verdict("import-section", "Nom saisi puis section importee : template cree, carte reliee, ecran de la carte", names(s).join() === "menu" && seen.vue === "card" && saved(s).template === "menu", { templates: names(s), vu: seen, carte: saved(s) });
  }],
  ["import-section-ignorees", async () => {
    // cartes Declutter Plus de la section : jamais copiées (un template se contiendrait), et c'est dit
    const cards = [{ type: DP_TYPE, template: "T" }, md("un"), { type: DP_TYPE, template: "U" }, md("deux")];
    const s = new Server({ system: lib({ T: { card: md("t") }, U: { card: md("u") } }) }).addDashboard("lovelace", { views: [view(cards)] });
    const u = await new User(await client(s)).open();
    await u.openSections();
    const help = u.sections.textContent;
    u.sections.querySelector("button.item").click();
    await u.idle();
    verdict("import-section-ignorees", "Section qui contient des cartes Declutter Plus : elles ne sont pas copiées, et le message le dit", brief(s.templates().T) === "t+un+deux" && /cartes Declutter Plus/.test(help) && u.notices.some((x) => /^2 carte\(s\) .*2 carte\(s\) Declutter Plus de la section non copiée\(s\)\.$/.test(x)), { template: brief(s.templates().T), messages: u.notices });
  }],
  ["import-section-echec", async () => {
    const { s, dlg } = await open({ template: "" }, named);
    s.fail({ type: "frontend/set_system_data", key: "declutter_plus", error: { code: "x", message: "panne" } });
    dlg.editor._importCards({ label: "x", title: "x", cards: [md("autre")] });
    await idle(200);
    const seen = { vue: dlg.editor._currentView(), message: dlg.editor._message && dlg.editor._message.text, nom: dlg.editor.shadowRoot.querySelector("input.text") && dlg.editor.shadowRoot.querySelector("input.text").value };
    dlg.editor._importCards({ label: "x", title: "x", cards: [md("autre")] });
    await idle(200);
    verdict("import-section-echec", "Meme chose quand l'ecriture echoue : l'ecran de creation reste, avec le nom et l'erreur ; un nouvel essai marche", seen.vue === "create" && seen.nom === "menu" && /panne/.test(seen.message) && names(s).join() === "menu" && dlg._cardConfig.template === "menu", { vu: seen, templates: names(s) });
  }],
  ["nom-puis-enregistrer", async () => {
    const { s, dlg } = await open({ template: "" }, named);
    await finish(dlg);
    verdict("nom-puis-enregistrer", "Nom saisi puis Enregistrer : template et carte crees (temoin)", names(s).join() === "menu" && saved(s).template === "menu", { templates: names(s), carte: saved(s) });
  }],
  ["message-panne", async () => {
    const { s, c, dlg } = await open({ template: "" }, named);
    s.offline.add("u1");
    await dlg.save();
    await idle();
    const message = c.toasts.slice();
    s.online();
    await idle();
    await finish(dlg);
    verdict("message-panne", "Creation enregistree hors connexion : Home Assistant affiche un message lisible, puis un nouvel essai marche", /^Erreur : Connection lost$/.test(message[0] || "") && names(s).join() === "menu" && saved(s).template === "menu", { message, templates: names(s), carte: saved(s) });
  }]
]);
