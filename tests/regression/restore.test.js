"use strict";
// Récupérer un template : corbeille, import annulé, sauvegarde automatique
const { Server, client, User, run, verdict, until, DP, md, tpl, view, lib, brief, mix, play, all, wrong } = require("../simulated");

const dash = (...cards) => ({ views: [view(cards)] });
const file = (templates) => JSON.stringify({ templates });
// remplace n templates par un import, puis restaure les versions d'avant, une par une
async function undoImport(n, size) {
  const make = (word) => Object.fromEntries(Array.from({ length: n }, (_, i) => ["t" + i, tpl(word + i + "x".repeat(size))]));
  const s = new Server({ system: lib(make("avant ")) }).addDashboard("lovelace", dash(DP("t0")));
  const u = await new User(await client(s)).open();
  await u.manage();
  u.editor._importText(file(make("importé ")));
  await u.idle();
  const before = () => s.trash().filter((x) => /^avant/.test(brief(x.raw)));
  const kept = before().length;
  return { s, u, before, kept, ok: () => Object.values(s.templates()).filter((x) => /^avant/.test(brief(x))).length };
}

run("Récupération", [
  ["import-annule", async () => {
    const { u, before, ok, kept } = await undoImport(30, 0);
    for (let k = 0; k < 30 && before().length; k++) {
      await until(() => u.editor._trash, 1000);
      const rows = [...u.popup.querySelectorAll(".trash-row")];
      const index = u.editor._trash.findIndex((x) => /^avant/.test(brief(x.raw)));
      if (index === -1 || !rows[index]) break;
      rows[index].querySelector("button").click();
      await u.idle();
    }
    verdict("import-annule", "30 templates remplacés par un import : les 30 anciennes versions se restaurent une par une", ok() === 30, { en_corbeille_après_import: kept, restaurés: ok() });
  }],
  ["gros-import-annule", async () => {
    const { u, before, ok, kept } = await undoImport(40, 30000);
    await until(() => u.editor._trash, 1000);
    u.popup.querySelector(".trash-row button").click();
    await u.idle();
    verdict("gros-import-annule", "Gros import (1,2 Mo) : restaurer un template ne fait pas perdre les autres versions", before().length + ok() === kept, { en_corbeille: kept, restaurés: ok(), restent: before().length });
  }],
  ["sauvegarde", async () => {
    const kept = Object.fromEntries(["a", "b", "c"].map((k) => [k, tpl(k)]));
    const s = new Server({ system: lib(kept) }).addDashboard("lovelace", dash(DP("a"), DP("b")));
    const c = await client(s);
    await c.place(DP("a"));
    s.system = {}; // stockage de Home Assistant perdu
    const u = await new User(await client(s)).open();
    verdict("sauvegarde-proposee", "Templates effacés : la sauvegarde est proposée en ouvrant une carte existante", u.notices.some((x) => /sauvegarde/.test(x)), { messages: u.notices });
    await u.click(/^Créer un template/);
    u.type(u.panel.querySelector("input.text"), "neuf");
    await u.save();
    await s.idle();
    const backup = () => Object.keys(s.users.u1["declutter_plus_backup_declutter-plus"].templates).sort().join();
    verdict("sauvegarde-gardee", "Créer un template après cet effacement ne remplace pas la sauvegarde", backup() === "a,b,c,neuf", { sauvegarde: backup() });
    // page rechargée : la proposition est toujours là, et ne ramène que ce qui manque
    const later = await new User(await client(s)).open();
    await later.manage();
    s.system.declutter_plus.templates.b = tpl("b refait");
    s.subs.forEach((x) => x.key === "declutter_plus" && x.cb({ value: s.system.declutter_plus }));
    await later.idle();
    const text = later.notices.join();
    await later.click(/^Restaurer les templates/);
    await s.idle();
    const now = Object.entries(s.templates()).map(([k, v]) => k + ":" + brief(v)).sort().join();
    verdict("sauvegarde-restaurée", "Après un rechargement, elle propose encore les templates perdus, sans toucher aux autres", /2 template\(s\) de votre sauvegarde.*: a, c/.test(text) && now === "a:a,b:b refait,c:c,neuf:" + brief(s.templates().neuf), { message: text, templates: now });
    verdict("sauvegarde-finie", "Une fois restaurés, plus rien n'est proposé", !later.find(/^Restaurer les templates/) && !(await new User(await client(s)).open()).find(/^Restaurer les templates/), {});
  }],
  ["sauvegarde-abandonnée", async () => {
    const s = new Server({ system: lib({ a: tpl("a"), b: tpl("b") }) }).addDashboard("lovelace", dash(DP("a")));
    await client(s).then((c) => c.place(DP("a")));
    s.system = lib({ autre: tpl("autre") }); // stockage perdu, puis réutilisé par un autre administrateur
    const u = await new User(await client(s)).open();
    const offered = !!u.find(/^Les abandonner/);
    await u.click(/^Les abandonner/);
    await s.idle();
    const again = await new User(await client(s)).open();
    verdict("sauvegarde-abandonnée", "Templates perdus puis stockage réutilisé ailleurs : ils sont proposés, et « Les abandonner » (après question) les oublie",
      offered && u.c.confirms.length === 1 && !again.find(/^Restaurer les templates/) && Object.keys(s.users.u1["declutter_plus_backup_declutter-plus"].templates).join() === "autre", { questions: u.c.confirms, sauvegarde: s.users.u1 });
    // templates supprimés volontairement : rien à proposer
    const s2 = new Server({ system: lib({ a: tpl("a"), b: tpl("b") }) }).addDashboard("lovelace", dash(DP("a"), DP("")));
    const u2 = await new User(await client(s2)).open();
    await u2.manage();
    await u2.deleteTemplate("a");
    await u2.deleteTemplate("b");
    await u2.closeManage();
    await s2.idle();
    const fresh = await new User(await client(s2)).open();
    verdict("sauvegarde-suppression", "Templates supprimés volontairement : la sauvegarde ne les repropose pas", !fresh.find(/^Restaurer les templates/) && s2.trash().length === 2, { messages: fresh.notices });
  }],
  ["aucun-template", async () => {
    const s = new Server({ system: lib({ T: tpl("T") }) }).addDashboard("lovelace", dash(DP("T"), DP("")));
    const u = await new User(await client(s)).open();
    await u.remove(0);
    const promised = /corbeille/.test(u.c.confirms.join());
    const later = await new User(await client(s)).open();
    verdict("dernier-supprime", "Dernier template supprimé : la corbeille annoncée reste accessible", promised && !!later.find(/^Gérer/), { boutons: [...later.panel.querySelectorAll("button")].map((x) => x.textContent.slice(0, 40)) });
    const fresh = await new User(await client(new Server().addDashboard("lovelace", dash(DP(""))))).open();
    verdict("installation-neuve", "Aucun template : on peut importer un fichier", !!fresh.find(/^Gérer|^Importer un fichier/), { boutons: [...fresh.panel.querySelectorAll("button")].map((x) => x.textContent.slice(0, 40)) });
  }],
  ["corbeille-a-jour", async () => {
    const s = new Server({ system: lib({ T: tpl("T") }) }).addDashboard("lovelace", dash(DP("T")));
    const u = await new User(await client(s)).open();
    await u.manage();
    await until(() => u.editor._trash, 1000);
    await u.rename("T", "T", "ma description");
    verdict("corbeille-a-jour", "Après Enregistrer, le bloc Corbeille montre la version qu'il vient de recevoir", s.trash().length === 1 && u.popup.querySelectorAll(".trash-row").length === 1, { affichées: u.popup.querySelectorAll(".trash-row").length, réelles: s.trash().length });
  }],
  ["suppression-a-moitie", async () => {
    // template 1.x et template système du même nom : le premier est retiré, puis tout échoue
    const s = new Server({ system: lib({ T: tpl("système") }) }).addDashboard("lovelace", Object.assign(dash(DP("T")), { declutter_plus_templates: { T: tpl("local") } }));
    const u = await new User(await client(s)).open();
    await u.manage();
    let n = 0;
    const handle = s._handle.bind(s);
    s._handle = async (msg, user) => {
      if (msg.type === "frontend/get_system_data" && msg.key === "declutter_plus_trash" && ++n === 2) throw { code: "timeout", message: "Connection lost" };
      return handle(msg, user);
    };
    await u.deleteTemplate("T");
    const untouched = !!(s.dash.get("lovelace").config.declutter_plus_templates || {}).T;
    verdict("suppression-a-moitie", "« Rien n'a été modifié » n'est dit que si rien n'a été modifié", untouched || !u.notices.some((x) => /Rien n'a été modifié/.test(x)), { messages: u.notices, local: untouched });
  }],
  ["suppression-homonyme", async () => {
    // template 1.x et template système du même nom : seul celui qui est affiché est supprimé
    const s = new Server({ system: lib({ T: tpl("système") }) }).addDashboard("lovelace", Object.assign(dash(DP("T"), DP("T")), { declutter_plus_templates: { T: tpl("local") } }));
    const c = await client(s);
    const live = await c.place(DP("T"));
    const text = () => live._element.shadowRoot.querySelector("fake-card").config.content;
    const u = await new User(c).open();
    await u.manage();
    const before = text();
    await u.deleteTemplate("T");
    const own = s.dash.get("lovelace").config.declutter_plus_templates || {};
    verdict("suppression-homonyme", "Supprimer un template 1.x qui a un homonyme dans le stockage système : celui du système reste, et les cartes l'affichent",
      before === "local" && !own.T && brief(s.templates().T) === "système" && text() === "système" && s.trash().map((x) => brief(x.raw)).join() === "local" && u.config.template === "T",
      { avant: before, après: text(), dashboard: own, corbeille: s.trash(), carte_ouverte: u.config });
    verdict("suppression-homonyme-question", "La question le dit", u.c.confirms.length === 1 && /Le stockage système a aussi un template « T »/.test(u.c.confirms[0]) && !/Template introuvable/.test(u.c.confirms[0]), { questions: u.c.confirms });
  }],
  ["carte-rattachee", async () => {
    // template de la carte ouverte supprimé, puis restauré, depuis sa boîte
    const pick = async (u) => {
      await u.closeManage();
      await u.click(/^Utiliser un template existant/);
      u.panel.querySelector(".tile").click();
      await u.idle();
      await u.manage();
    };
    const acts = {
      "aussitôt": [() => {}, { template: "T", variables: { v: "a" } }],
      "largeur changée": [(u) => u.change({ grid_options: { columns: 4 } }), { template: "T", grid_options: { columns: 4 }, variables: { v: "a" } }],
      "autre template choisi": [pick, { template: "U" }],
      "autre template restauré": [async (u) => { await u.deleteTemplate("U"); }, { template: "" }]
    };
    const seen = {};
    for (const [id, [act]] of Object.entries(acts)) {
      for (const own of [false, true]) {
        const T = { default: { v: "" }, card: md("[[v]]") };
        const s = new Server({ system: lib(own ? { U: tpl("u") } : { T, U: tpl("u") }) })
          .addDashboard("lovelace", Object.assign(dash(DP("T", { variables: { v: "a" } })), own ? { declutter_plus_templates: { T } } : {}));
        const c = await client(s);
        const u = await new User(c).open();
        await u.manage();
        await u.deleteTemplate("T");
        await act(u);
        await u.restore(0);
        const shown = u.config;
        await u.closeManage();
        await u.save();
        const [saved] = s.cards("lovelace");
        [shown, saved].forEach((x) => delete x.type);
        seen[id + (own ? ", 1.x" : "")] = [shown, saved];
      }
    }
    const isOk = Object.entries(seen).every(([id, [shown, saved]]) => {
      const want = JSON.stringify(acts[id.replace(", 1.x", "")][1]);
      return JSON.stringify(shown) === want && (JSON.stringify(saved) === want || !shown.template);
    });
    verdict("carte-rattachee", "Template de la carte ouverte supprimé puis restauré : elle le retrouve, avec ses valeurs, sauf si elle en a un autre", isOk, seen);
  }],
  ["carte-rattachee-pile", async () => {
    // pile de deux cartes : le template de la première est supprimé, puis restauré, d'un onglet ou de l'autre
    const vars = (v) => ({ variables: { v } });
    const seconds = { "même template": DP("T", vars("b")), "autre template": DP("U", vars("b")), "sans template": DP("") };
    const seen = await play(mix(Object.keys(seconds), [0, 1]), async (second, tab) => {
      const T = { default: { v: "" }, card: md("[[v]]") };
      const s = new Server({ system: lib({ T, U: T }) }).addDashboard("lovelace", dash({ type: "vertical-stack", cards: [DP("T", vars("a")), seconds[second]] }));
      const c = await client(s);
      const u = await new User(c).open();
      await u.manage();
      await u.deleteTemplate("T");
      await u.closeManage();
      const cards = () => u.config.cards.map((x) => x.template + ":" + ((x.variables || {}).v || "")).join();
      const without = cards();
      await u.tab(tab);
      await u.manage().catch(() => u.click(/^Gérer/));
      await u.restore(0);
      return [without, cards()];
    });
    const want = (id) => {
      const [second] = id.split(", ");
      const left = seconds[second].template + ":" + (seconds[second].variables ? "b" : "");
      return [":," + left, "T:a," + left];
    };
    verdict("carte-rattachee-pile", "Même chose dans une pile, restauré depuis l'un ou l'autre onglet : la carte qui l'avait le retrouve, et elle seule", all(seen, want), wrong(seen, want));
  }],
  ["coupure", async () => {
    // une demande ou une réponse perdue pendant la restauration : elle se fait quand même
    const LOST = { error: { code: 3, message: "Connection lost" } };
    const seen = [];
    for (const rule of [{ type: "frontend/get_system_data", key: "declutter_plus" }, { type: "frontend/get_system_data", key: "declutter_plus_trash" }, { type: "frontend/set_system_data", key: "declutter_plus" }]) {
      const s = new Server({ system: lib({ T: tpl("t"), U: tpl("u") }) }).addDashboard("lovelace", dash(DP("T"), DP("U")));
      const u = await new User(await client(s)).open();
      await u.manage();
      await u.deleteTemplate("U");
      s.fail(Object.assign({}, rule, LOST));
      await u.restore(0);
      seen.push({ perdue: rule.type + " " + rule.key, restaure: brief(s.templates().U), messages: u.notices });
    }
    verdict("restaurer-coupure", "Demande perdue pendant une restauration : le template est restauré, sans message d'erreur", seen.every((x) => x.restaure === "u" && !x.messages.some((m) => /Erreur|Rien n'a/.test(m))), seen);
  }],
  ["deux-versions", async () => {
    const s = new Server({ system: lib({ U: tpl("u") }) }).addDashboard("lovelace", dash(DP("U")));
    const item = (id, text) => ({ id, batch: id, name: "T", library: "declutter-plus", raw: { card: md(text) }, reason: "deleted", at: new Date().toISOString() });
    s.system.declutter_plus_trash = { version: 1, items: [item("a", "premier"), item("b", "second")] };
    const u = await new User(await client(s)).open();
    await u.manage();
    await until(() => u.editor._trash, 1000);
    await u.restore(0);
    const first = brief(s.templates().T);
    await u.restore([...u.popup.querySelectorAll(".trash-row")].length - 1);
    verdict("deux-versions", "Deux versions du même nom en corbeille : restaurer l'une garde l'autre", first === "premier" && s.trash().some((x) => brief(x.raw) === "premier") !== (brief(s.templates().T) === "premier"), { templates: s.templates(), corbeille: s.trash().map((x) => brief(x.raw)) });
  }]
]);
