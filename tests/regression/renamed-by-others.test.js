"use strict";
// Template renommé dans un autre onglet, ou par un autre administrateur, pendant que cette page l'utilise : elle
// suit, comme pour un renommage fait ici.
const { clone, client, User, Server, run, verdict, DP, CARD0, grid, tpl, md, view, lib, brief, look, shows, until, mix, play, all, wrong } = require("../simulated");
const { VERSIONS, width, names, page, server, open, native } = require("../simulated/saving");

const other = async (s, profile, urlPath) => {
  s.users.u2 = { declutter_plus_prefs: { skip_decluttering_import: true } };
  return client(s, Object.assign({ profile, userId: "u2" }, urlPath ? { urlPath } : null));
};
const inLibrary = (s) => Object.entries(s.templates()).map(([name, raw]) => name + ":" + brief(raw)).sort().join(" ");
const lost = (u) => u.notices.concat(u.panel.textContent.match(/introuvable/g) || []).join();

run("Template renommé par quelqu'un d'autre", [
  ["boite-ouverte", async () => {
    // la carte ouverte est changée avant ou après ; « repris » : un autre template prend ensuite l'ancien nom
    const acts = {
      "seul": [["T", "T2"]],
      "avec sa description": [["T", "T2", "nouvelle"]],
      "repris": [["T", "T2"], ["U", "T"]]
    };
    const seen = await play(mix(VERSIONS, ["existante", "nouvelle", "dupliquée", "pile"], Object.keys(acts), ["avant", "après"]), async (profile, kind, act, when) => {
      const s = server(kind === "pile" ? [{ type: "vertical-stack", cards: [DP("T"), md("p")] }, DP("U")] : [DP("T"), DP("U")]);
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      let u = new User(a);
      if (kind === "dupliquée") {
        a.duplicateCard(CARD0);
        await u.other(null);
      } else u = await open(a, kind === "nouvelle" ? DP("T") : 0);
      const by = await open(b, 1);
      const change = () => (kind === "pile" ? u.change({ cards: [Object.assign(u.config.cards[0], width(4)), md("p")] }) : u.change(width(4)));
      if (when === "avant") await change();
      for (const args of acts[act]) {
        await by.manage();
        await by.rename(...args);
        await by.closeManage();
      }
      await s.idle(60);
      const shown = [u.editor._config.template, lost(u)];
      if (when === "après") await change();
      await u.save();
      await a.closed(1000);
      await s.idle(60);
      const cards = s.cards("lovelace").flatMap((x) => x.cards || [x]).map((x) => (x.content || x.template) + (x.grid_options ? x.grid_options.columns : "")).join();
      return [...shown, cards, a.confirms.length, a.toasts.join(), kind === "pile" || page(a) === names(s)];
    });
    const want = (id) => {
      const u = /repris/.test(id) ? "T" : "U";
      const cards = /pile/.test(id) ? `T24,p,${u}` : /existante/.test(id) ? `T24,${u}` : `T2,${u},T24`;
      return ["T2", "", cards, 0, "", true];
    };
    verdict("boite-ouverte", "Carte ouverte ici pendant qu'un autre onglet renomme son template : elle a le nouveau nom, et s'enregistre", all(seen, want), wrong(seen, want));
  }],
  ["editeur-ouvert", async () => {
    // une carte du template (ou du template P, qui le contient) est ouverte par-dessus
    const seen = await play(mix(VERSIONS, ["T", "P"], ["enregistrer", "annuler"]), async (profile, name, end) => {
      const s = server([DP(name), DP("U")]);
      s.templates().P = grid(DP("T"), "p");
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const u = await open(a, 0);
      const by = await open(b, 1);
      await u.child(() => u.menu(1, "ll-edit-card"), async () => {
        if (end === "enregistrer") await u.change({ content: "changé" });
        await by.renameTemplate("T", "T2");
        await s.idle(60);
      }, end === "annuler");
      const shown = [u.editor._config.template, lost(u)];
      await u.change(width(4));
      await u.save();
      await a.closed(1000);
      return [...shown, names(s), inLibrary(s), a.confirms.length, a.toasts.join()];
    });
    const want = (id) => {
      const [, name, end] = id.split(", ");
      const [t, p] = ["t bis", "p"].map((x, i) => (end === "enregistrer" && i === (name === "P" ? 1 : 0) ? "changé" : x));
      return [name === "T" ? "T2" : "P", "", (name === "T" ? "T24" : "P4") + ",U", `P:T2+${p} T2:t+${t} U:u`, 0, ""];
    };
    verdict("editeur-ouvert", "Carte du template ouverte par-dessus à ce moment-là : elle s'enregistre dans le template sous son nouveau nom, sans recréer l'ancien", all(seen, want), wrong(seen, want));
  }],
  ["carte-choisie", async () => {
    // « Ajouter une carte » : le sélecteur est ouvert à ce moment-là, ou l'ajout est en train de s'écrire
    const seen = await play(mix(VERSIONS, ["sélecteur ouvert", "à l'écriture"]), async (profile, when) => {
      const s = server([DP("T"), DP("U")]);
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const u = await open(a, 0);
      const by = await open(b, 1);
      const parent = u.dialog._params;
      (await until(() => u.preview.querySelector(".dp-add"), 3000)).click();
      await until(() => a.picker() && a.picker()._open, 3000);
      if (when === "sélecteur ouvert") {
        await by.renameTemplate("T", "T2");
        await s.idle(60);
      }
      a.picker().pick(md("neuf"));
      await u.other(parent);
      const child = u.dialog._params;
      if (when !== "sélecteur ouvert") {
        // l'autre page écrit les templates juste avant qu'ils ne soient relus ici
        s.before({ type: "frontend/get_system_data", key: "declutter_plus" }, () => {
          const { T, ...rest } = s.templates();
          s.system.declutter_plus = { version: 1, templates: { ...rest, T2: T }, writes: ["autre-page"], renames: [{ id: "autre-page", from: "T", to: "T2" }] };
          s.subs.filter((x) => x.key === "declutter_plus").forEach((x) => x.cb({ value: s.system.declutter_plus }));
          s.write("lovelace", { views: [view([DP("T2"), DP("U")])] });
        });
      }
      await u.save();
      await u.other(child);
      const shown = [u.editor._config.template, lost(u)];
      await u.change(width(4));
      await u.save();
      await a.closed(1000);
      return [...shown, names(s), inLibrary(s), a.confirms.length, a.toasts.join()];
    });
    const want = () => ["T2", "", "T24,U", "T2:t+t bis+neuf U:u", 0, ""];
    verdict("carte-choisie", "Template renommé ailleurs pendant qu'on y ajoute une carte : elle va dans le template sous son nouveau nom, sans question", all(seen, want), wrong(seen, want));
  }],
  ["gestion-ouverte", async () => {
    // T est déplié dans la gestion, et quelque chose y est tapé : [nom, description]
    const typed = { "rien": [], "description": ["T", "tapée"], "nom et description": ["T3", "tapée"] };
    const seen = await play(mix(VERSIONS, Object.keys(typed), ["accepté", "d'abord refusé", "renommé pendant l'écriture"]), async (profile, what, when) => {
      const s = server([DP("T"), DP("U")]);
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const [u, by] = [await open(a, 0), await open(b, 1)];
      await u.manage();
      await u.unfold("T");
      const inputs = (name) => [...u.row(name).querySelectorAll("input.text")].slice(0, 2);
      typed[what].forEach((x, i) => u.type(inputs("T")[i], x));
      const save = async (name) => {
        u.row(name).querySelector(".actions .primary").click();
        await u.idle();
        await s.idle(60);
      };
      const isLate = when === "renommé pendant l'écriture" && what === "description";
      if (isLate) {
        // l'autre page écrit les templates juste avant qu'ils ne soient relus ici, et cette page ne l'apprend qu'ensuite
        s.before({ type: "frontend/get_system_data", key: "declutter_plus" }, () => {
          const { T, ...rest } = s.templates();
          s.system.declutter_plus = { version: 1, templates: { ...rest, T2: T }, writes: ["autre-page"], renames: [{ id: "autre-page", from: "T", to: "T2" }] };
          s.subs.filter((x) => x.key === "declutter_plus").forEach((x) => x.cb({ value: s.system.declutter_plus }));
          s.write("lovelace", { views: [view([DP("T2"), DP("U")])] });
        });
      } else await by.renameTemplate("T", "T2");
      await s.idle(60);
      const shown = isLate ? [] : [u.rows.filter((x) => u.row(x).classList.contains("open")).join(), ...inputs("T2").map((x) => x.value)];
      if (when !== "accepté") s.fail({ type: "frontend/set_system_data", key: "declutter_plus", error: { code: "unknown_error", message: "refusé" } });
      if (what !== "rien") {
        await save(isLate ? "T" : "T2");
        if (when !== "accepté") await save(u.row("T2") ? "T2" : "T");
      } else s.failures = [];
      return [shown.join(), Object.entries(s.templates()).map(([name, raw]) => name + ":" + (raw.description || "")).sort().join(" "), names(s), a.confirms.length, u.editor._config.template];
    });
    const want = (id) => {
      const [, what, when] = id.split(", ");
      const [name, text] = { "rien": ["T2", ""], "description": ["T2", "tapée"], "nom et description": ["T3", "tapée"] }[what];
      const isLate = /pendant/.test(when) && what === "description";
      return [isLate ? "" : ["T2", name, text].join(), `${name}:${text} U:`, `${name},U`, name === "T3" ? (when === "accepté" ? 1 : 2) : 0, name];
    };
    verdict("gestion-ouverte", "Template renommé ailleurs alors qu'il est déplié dans la gestion : il le reste, ce qui y est tapé aussi, et l'enregistrer ne pose pas de question", all(seen, want), wrong(seen, want));
  }],
  ["propre-au-dashboard", async () => {
    // template 1.x : renommé, il quitte le dashboard pour le stockage système
    const acts = {
      "carte ouverte": async (_u, rename) => { await rename(); },
      "éditeur ouvert": (u, rename) => u.child(() => u.menu(1, "ll-edit-card"), async () => {
        await u.change({ content: "changé" });
        await rename();
      }),
      "nouvelle carte": async (_u, rename) => { await rename(); }
    };
    const seen = await play(mix(VERSIONS, Object.keys(acts)), async (profile, act) => {
      const s = server([DP("T"), DP("U"), DP("T")], "1.x");
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const u = await open(a, act === "nouvelle carte" ? DP("T") : 0);
      const by = await open(b, 1);
      await acts[act](u, async () => {
        await by.renameTemplate("T", "T2");
        await s.idle(60);
      });
      await u.change(width(4));
      await u.save();
      await a.closed(1000);
      return [names(s), inLibrary(s), Object.keys(s.own("lovelace")).join(), (await shows(s, "lovelace")).join(), a.confirms.length, a.toasts.join()];
    });
    const want = (id) => {
      const text = /éditeur/.test(id) ? "t+changé" : "t+t bis";
      const isNew = /nouvelle/.test(id);
      return [isNew ? "T2,U,T2,T24" : "T24,U,T2", "T2:" + text + " Z:z", "U", [text, "u", text].concat(isNew ? text : []).join(), 0, ""];
    };
    verdict("propre-au-dashboard", "Template propre au dashboard (1.x) renommé ailleurs pendant qu'une de ses cartes est ouverte : elle s'enregistre, sous le nouveau nom", all(seen, want), wrong(seen, want));
  }],
  ["propre-puis-renomme", async () => {
    // le premier changement met ce template 1.x dans le stockage système, où l'autre page le renomme ensuite : la
    // sienne montre encore le dashboard d'avant
    const acts = {
      "modifié, renommé": [[["T", "T", "changée"], ["T", "T2"]], "T2"],
      "renommé deux fois": [[["T", "T2"], ["T2", "T3"]], "T3"],
      "modifié, renommé deux fois": [[["T", "T", "changée"], ["T", "T2"], ["T2", "T3"]], "T3"],
      "nom repris": [[["T", "T2"], ["U", "T"]], "T2"]
    };
    const cases = ["ouverte avant", "ouverte après", "ouverte après une autre", "nouvelle", "déjà enregistrée", "nouvelle, déjà enregistrée", "template modifié"];
    const seen = await play(mix(VERSIONS, Object.keys(acts), cases), async (profile, act, what) => {
      const s = server([DP("T"), DP("U"), DP("T", { variables: { v: 1 } })], "1.x");
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const card = /nouvelle/.test(what) ? DP("T") : 0;
      if (/une autre/.test(what)) await (await open(a, 1)).cancel(); // la page a déjà lu les templates
      let u = /après/.test(what) ? null : await open(a, card);
      const by = await open(b, 1);
      await by.manage();
      if (/enregistrée/.test(what)) {
        await u.change(width(4));
        await u.save();
      }
      for (const args of acts[act][0]) await by.rename(...args);
      await s.idle(60);
      if (!u) u = await open(a, card);
      if (/modifié$/.test(what)) await u.duplicate(0);
      else if (!/enregistrée/.test(what)) {
        await u.change(width(4));
        await u.save();
        await a.closed(1000);
      }
      await s.idle(250);
      return [names(s), Object.keys(s.templates()).sort().join(), /T\d:t\+t( bis)?\+t( bis)? /.test(inLibrary(s) + " "), a.confirms.length, a.toasts.join()];
    });
    const want = (id) => {
      const [, act, ...rest] = id.split(", ");
      const what = Object.keys(acts).find((x) => id.includes(", " + x + ", ") && !(x === "modifié, renommé" && id.includes("deux fois"))) || act;
      const name = acts[what][1];
      const second = what === "nom repris" ? "T" : "U";
      const kind = rest.join(", ");
      const cards = /nouvelle/.test(kind) ? `${name},${second},${name},${name}4` : /modifié$/.test(kind) ? `${name},${second},${name}` : `${name}4,${second},${name}`;
      return [cards, what === "nom repris" ? "T,T2,Z" : name + ",Z", /modifié$/.test(kind), 0, ""];
    };
    verdict("propre-puis-renomme", "Template propre au dashboard (1.x) modifié puis renommé ailleurs, ou renommé deux fois : les cartes d'ici suivent, aucune n'est ajoutée en double", all(seen, want), wrong(seen, want));
  }],
  ["propre-revenu", async () => {
    // renommé pendant qu'une carte s'enregistre ici. L'ancien template 1.x revient un instant dans le dashboard, dont les
    // cartes ont déjà le nouveau nom ; ou l'autre page efface la carte en le retirant, puis renomme les cartes
    const seen = await play(mix(VERSIONS, ["existante", "nouvelle"], ["revenu", "effacée"]), async (profile, kind, what) => {
      const s = server([DP("T"), DP("U")], "1.x");
      const a = await client(s, { profile });
      const before = clone(s.dash.get("lovelace").config);
      const u = await open(a, kind === "existante" ? 0 : DP("T"));
      await u.change(width(4));
      await u.save();
      await s.idle();
      const { declutter_plus_templates: own, views } = what === "revenu" ? clone(s.dash.get("lovelace").config) : before;
      await s.handle({ type: "frontend/set_system_data", key: "declutter_plus", value: {
        version: 1, templates: { Z: tpl("z"), T2: own.T }, writes: ["autre-page"], renames: [{ id: "autre-page", from: "T", to: "T2", dashboard: "lovelace" }]
      } }, { id: "u2", is_admin: true });
      const rename = (list) => { list[0].sections[0].cards.forEach((x) => { if (x.template === "T") x.template = "T2"; }); return list; };
      s.write("lovelace", what === "revenu" ? { views: rename(views), declutter_plus_templates: own } : { views, declutter_plus_templates: { U: own.U } });
      await s.idle(60);
      s.write("lovelace", { views: rename(clone(s.dash.get("lovelace").config.views)), declutter_plus_templates: { U: own.U } });
      await s.idle(250);
      return [names(s), a.confirms.length, a.toasts.join()];
    });
    verdict("propre-revenu", "Template 1.x renommé ailleurs au moment où une carte s'enregistre : elle y est, une seule fois", all(seen, (id) => [/nouvelle/.test(id) ? "T2,U,T24" : "T24,U", 0, ""]), seen);
  }],
  ["propre-puis-repris", async () => {
    // T, propre au dashboard, devient T2 ; puis un nouveau template T est créé. La page d'ici était ailleurs, ou a été
    // actualisée : une carte du nouveau T y reste une carte de T. Revenue sans qu'il ait changé pendant son absence, elle
    // montre toujours l'ancien (Home Assistant garde en mémoire le dashboard par défaut) : c'est lui que l'on choisit
    const seen = await play(mix(VERSIONS, ["ailleurs", "revenue", "actualisée"]), async (profile, where) => {
      const s = server([DP("T"), DP("U")], "1.x").addDashboard("autre", { views: [view([md("a")])] });
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      await (await open(a, 1)).cancel(); // la page a déjà lu les templates
      if (where === "ailleurs") await a.go("autre");
      const by = await open(b, 1);
      await by.renameTemplate("T", "T2");
      await s.idle(60);
      if (where === "revenue") await a.go("autre");
      if (where === "actualisée") s.online();
      else await a.go("lovelace");
      await s.idle(60);
      await by.importFile({ T: tpl("nouveau") });
      await s.idle(60);
      const u = await open(a, DP("T"));
      await u.change(width(4));
      await u.save();
      await a.closed(1000);
      await s.idle(60);
      return [names(s), inLibrary(s), a.confirms.length, a.toasts.join()];
    });
    verdict("propre-puis-repris", "Template 1.x renommé ailleurs, puis un nouveau créé sous son ancien nom : une carte du nouveau ne devient pas une carte de l'ancien", all(seen, (id) => [/revenue/.test(id) ? "T2,U,T24" : "T2,U,T4", "T2:t+t bis T:nouveau Z:z", 0, ""]), seen);
  }],
  ["propre-qui-reste", async () => {
    // une carte d'un autre dashboard l'utilise avec library : ce template 1.x reste dans le sien, et l'autre page ne
    // peut pas annoncer son nouveau nom. Une carte existante, pas encore enregistrée, est à rouvrir : un message le dit
    const seen = await play(mix(VERSIONS, ["ouverte", "nouvelle", "enregistrée", "nouvelle, enregistrée"]), async (profile, what) => {
      const s = server([DP("T"), DP("U")], "1.x").addDashboard("autre", { views: [view([DP("T", { library: "lovelace" })])] });
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const u = await open(a, /nouvelle/.test(what) ? DP("T") : 0);
      const by = await open(b, 1);
      await by.manage();
      await u.change(width(4));
      if (/enregistrée/.test(what)) await u.save();
      await by.rename("T", "T2");
      await s.idle(60);
      if (!/enregistrée/.test(what)) await u.save();
      await s.idle(250);
      return [names(s), Object.keys(s.own("lovelace")).sort().join(), s.cards("autre").map((x) => x.template).join(), a.confirms.length, a.toasts.map((x) => x.slice(0, 11)).join()];
    });
    const want = (id) => [/nouvelle/.test(id) ? "T2,U,T24" : /enregistrée/.test(id) ? "T24,U" : "T2,U", "T2,U", "T2", 0, /ouverte/.test(id) ? "Cette carte" : ""];
    verdict("propre-qui-reste", "Template 1.x qui reste dans son dashboard, renommé ailleurs : la carte d'ici n'est jamais ajoutée en double", all(seen, want), wrong(seen, want));
  }],
  ["renomme-et-modifie", async () => {
    // d'un seul enregistrement : le contenu a changé aussi. La carte le découvre en s'enregistrant
    const seen = await play(mix(VERSIONS, ["existante", "nouvelle", "pile"]), async (profile, kind) => {
      const s = server(kind === "pile" ? [{ type: "vertical-stack", cards: [md("p"), DP("T")] }, DP("U")] : [DP("T"), DP("U")]);
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const u = await open(a, kind === "nouvelle" ? DP("T") : 0);
      const by = await open(b, 1);
      await by.manage();
      await by.unfold("T");
      const select = by.row("T").querySelector("select.text");
      by.type(select, [...select.options].find((x) => /content/.test(x.textContent)).value);
      await by.rename("T", "T2");
      await s.idle(60);
      await (kind === "pile" ? u.change({ cards: [md("p"), Object.assign({}, u.config.cards[1], width(4))] }) : u.change(width(4)));
      await u.save();
      await a.closed(1000);
      return [s.cards("lovelace").flatMap((x) => x.cards || [x]).map((x) => (x.content || x.template) + (x.grid_options ? x.grid_options.columns : "")).join(), inLibrary(s).replace(/\[\[.*?\]\]/, "[[…]]"), a.confirms.length, a.toasts.join()];
    });
    const want = (id) => [/pile/.test(id) ? "p,T24,U" : /nouvelle/.test(id) ? "T2,U,T24" : "T24,U", "T2:[[…]]+t bis U:u", 0, ""];
    verdict("renomme-et-modifie", "Template renommé et modifié à la fois ailleurs : la carte ouverte s'enregistre, sous le nouveau nom", all(seen, want), wrong(seen, want));
  }],
  ["carte-reparee", async () => {
    // deux cartes dont le template n'existe plus ; ailleurs, l'une ou les deux en ont reçu un autre
    const seen = await play(mix(VERSIONS, ["une seule", "les deux"], ["ouverte", "rouverte"]), async (profile, which, state) => {
      const s = server([DP("Disparu"), DP("U"), DP("Disparu", { variables: { v: 1 } })]);
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const u = await open(a, 0);
      await native(b, (cards) => {
        cards[2] = DP("U", { variables: { v: 1 } });
        if (which === "les deux") cards[0] = DP("U");
      });
      await s.idle(60);
      await u.change(width(4));
      await u.save();
      if (state === "rouverte") {
        const again = await open(a, 0);
        await again.change(width(8));
        await again.save();
      }
      await a.closed(1000);
      return [names(s), a.confirms.length, a.toasts.join()];
    });
    const gone = "Cette carte ou sa section n'est plus dans le dashboard : elle a été supprimée, déplacée ou remplacée entre-temps. Rien n'a été enregistré.";
    const want = (id) => {
      const size = /rouverte/.test(id) ? 8 : 4;
      if (!/les deux/.test(id)) return [`Disparu${size},U,U`, 0, ""];
      return [`U${size === 8 ? 8 : ""},U,U`, 0, gone];
    };
    verdict("carte-reparee", "Template disparu, remplacé ailleurs dans une carte ou dans les deux : ce n'est pas un renommage, la carte ouverte ne change pas de template toute seule", all(seen, want), wrong(seen, want));
  }],
  ["autre-template-donne", async () => {
    // T (1.x) n'a qu'une carte. Ailleurs, elle reçoit U, partagé, puis T est supprimé ; ici, la page montre encore T,
    // que l'on modifie
    const acts = { "carte dupliquée": (u) => u.duplicate(1), "description": async (u) => { await u.manage(); await u.rename("T", "T", "ici"); } };
    const seen = await play(mix(VERSIONS, Object.keys(acts)), async (profile, act) => {
      const s = new Server({ system: lib({ U: grid("u") }) })
        .addDashboard("lovelace", { views: [view([DP("T"), md("n")])], declutter_plus_templates: { T: grid("t", "t bis") } })
        .addDashboard("autre", { views: [view([DP("U")])] });
      s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const u = await open(a, 0);
      let by = await open(b, 0);
      by.dialog.change(DP("U"));
      await by.save();
      await b.closed(1000);
      by = await open(b, 0);
      await by.manage();
      await by.deleteTemplate("T");
      await s.idle(60);
      await acts[act](u);
      await s.idle(60);
      return [inLibrary(s), names(s), names(s, "autre"), a.confirms.filter((x) => /"U"|« U »/.test(x)).length];
    });
    const want = (id) => ["T:t+t bis" + (/dupliquée/.test(id) ? "+t bis" : "") + " U:u", "U,n", "U", 0];
    verdict("autre-template-donne", "Template 1.x supprimé ailleurs après que sa carte en a reçu un autre, puis modifié ici : cet autre template ne change pas", all(seen, want), wrong(seen, want));
  }],
  ["en-tete", async () => {
    // carte de l'en-tête d'une vue, la seule de ce template dans le dashboard
    const seen = await play(mix(VERSIONS, ["système", "1.x"], ["renommé", "renommé et décrit"]), async (profile, place, what) => {
      const s = server([DP("U")], place);
      s.dash.get("lovelace").config.views[0].header = { card: DP("T") };
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const u = new User(a);
      a.showHeader();
      await u.other(null);
      const by = await open(b, 0);
      await by.manage();
      await by.rename("T", "T2", what === "renommé" ? undefined : "décrit");
      await s.idle(60);
      await u.change(width(4));
      await u.save();
      await s.idle(60);
      const { header } = s.dash.get("lovelace").config.views[0];
      return [header.card.template, (header.card.grid_options || {}).columns, names(s), a.confirms.length, a.toasts.join()];
    });
    const want = () => ["T2", 4, "U", 0, ""];
    verdict("en-tete", "Template renommé ailleurs pendant que la carte de l'en-tête d'une vue est ouverte : elle s'enregistre, sous le nouveau nom", all(seen, want), wrong(seen, want));
  }],
  ["homonyme", async () => {
    // ce dashboard a son propre T (1.x) : celui du stockage système est un autre template
    const seen = await play(mix(VERSIONS, ["ouverte", "enregistrée juste avant"]), async (profile, when) => {
      const s = new Server({ system: lib({ T: grid("système"), U: tpl("u") }) })
        .addDashboard("lovelace", { views: [view([DP("T"), DP("U")])], declutter_plus_templates: { T: grid("à lui") } })
        .addDashboard("autre", { views: [view([DP("T"), DP("U")])] });
      s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
      const [a, b] = [await client(s, { profile }), await other(s, profile, "autre")];
      const u = await open(a, 0);
      const by = await open(b, 1);
      await u.change(width(4));
      if (when !== "ouverte") await u.save();
      await by.renameTemplate("T", "T2");
      await s.idle(60);
      if (when === "ouverte") await u.save();
      await a.closed(1000);
      await s.idle(60);
      return [names(s), names(s, "autre"), a.confirms.length, a.toasts.join()];
    });
    const want = () => ["T4,U", "T2,U", 0, ""];
    verdict("homonyme", "Dashboard qui a son propre template de ce nom : sa carte garde le sien", all(seen, want), wrong(seen, want));
  }],
  ["ancien-renommage", async () => {
    // renommé avant l'ouverture de cette page, et encore noté dans les données ; un nouveau template a pris l'ancien nom
    const seen = await play(mix(VERSIONS, ["page ouverte", "première lecture ratée"]), async (profile, start) => {
      const s = server([DP("T"), DP("T2"), DP("U")]);
      const { T, U } = s.templates();
      s.system.declutter_plus = { version: 1, templates: { T: grid("nouveau"), T2: T, U }, writes: ["a", "b"], renames: [{ id: "a", from: "T", to: "T2" }] };
      if (start !== "page ouverte") s.fail({ type: "frontend/get_system_data", key: "declutter_plus", error: { code: "error", message: "panne" } });
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const u = await open(a, 0);
      const by = await open(b, 2);
      await by.duplicate(0); // une autre page écrit : ce renommage est toujours dans la liste
      await s.idle(60);
      const noted = (s.system.declutter_plus.renames || []).length;
      await u.duplicate(0);
      await u.change(width(4));
      await u.save();
      await a.closed(1000);
      return [noted, names(s), inLibrary(s), a.confirms.length, a.toasts.join()];
    });
    const want = () => [1, "T4,T2,U", "T2:t+t bis T:nouveau+nouveau U:u+u", 0, ""];
    verdict("ancien-renommage", "Ancien renommage, dont le nom a été repris par un autre template : il n'est pas refait", all(seen, want), wrong(seen, want));
  }],
  ["renommage-efface", async () => {
    // renommé ici ; une autre page, qui avait lu les templates avant, l'efface en écrivant les siens : il est refait
    const seen = await play(mix(VERSIONS, ["T", "U"]), async (profile, name) => {
      const s = server([DP("T"), DP("U")]);
      const a = await client(s, { profile });
      const u = await open(a, name === "T" ? 0 : 1);
      await u.change(width(4));
      const old = JSON.parse(JSON.stringify(s.system.declutter_plus));
      await u.renameTemplate("T", "T2");
      old.templates.V = tpl("v");
      await s.handle({ type: "frontend/set_system_data", key: "declutter_plus", value: Object.assign(old, { writes: (old.writes || []).concat("autre-page") }) }, { id: "u2", is_admin: true });
      await s.idle(200);
      const shown = u.editor._config.template;
      await u.save();
      await a.closed(1000);
      return [shown, names(s), inLibrary(s), a.confirms.length, a.toasts.join()];
    });
    const want = (id) => (/T$/.test(id) ? ["T2", "T24,U"] : ["U", "T2,U4"]).concat("T2:t+t bis U:u V:v", 1, "");
    verdict("renommage-efface", "Renommage fait ici, effacé par une autre page puis refait : la carte ouverte garde le nouveau nom", all(seen, want), wrong(seen, want));
  }],
  ["autres-changements", async () => {
    // ni renommé, ni remplacé : la carte ne doit pas passer à un autre template
    const acts = {
      "supprimé, un autre créé": async (u) => { await u.manage(); await u.deleteTemplate("T"); await u.closeManage(); await u.importFile({ Autre: grid("autre") }); },
      "copié": async (u) => { await u.manage(); await u.duplicateTemplate("T"); await u.closeManage(); }
    };
    const seen = await play(mix(VERSIONS, Object.keys(acts)), async (profile, act) => {
      const s = server([DP("T"), DP("U")]);
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      const u = await open(a, 0);
      await acts[act](await open(b, 1));
      await s.idle(60);
      return [u.editor._config.template, Object.keys(s.templates()).sort().join()];
    });
    const want = (id) => ["T", /copié/.test(id) ? "T,T_copy,U" : "Autre,U"];
    verdict("autres-changements", "Template copié ailleurs, ou supprimé puis un autre créé : la carte ouverte garde le sien", all(seen, want), wrong(seen, want));
  }],
  ["autre-ecran", async () => {
    // Home Assistant n'y charge le nouveau dashboard que si on touche « Actualiser »
    const seen = await play(mix(["2026.6", ...VERSIONS], ["administrateur", "utilisateur"]), async (profile, who) => {
      const s = server([DP("T"), DP("U")]);
      s.templates().P = grid(DP("T"), "p");
      s.addDashboard("autre", { views: [view([DP("T")])], declutter_plus_templates: { T: tpl("à lui") } });
      s.users.u3 = {};
      const screens = [await client(s, { profile, userId: "u3", admin: who === "administrateur" }), await client(s, { profile, userId: "u3", admin: who === "administrateur", urlPath: "autre" })];
      const cards = [];
      for (const [c, name] of [[screens[0], "T"], [screens[0], "P"], [screens[1], "T"]]) cards.push(await c.place(DP(name)));
      const texts = () => cards.map((x) => look(x._element).map((y) => (y.config ? y.config.content : y)).filter((y) => !/^case/.test(y)).join("+")).join(" / ");
      const before = texts();
      const by = await open(await other(s, profile), 1);
      await by.renameTemplate("T", "T2");
      await s.idle(60);
      return [before, texts()];
    });
    const want = () => ["t+t bis / t+t bis+p / à lui", "t+t bis / t+t bis+p / à lui"];
    verdict("autre-ecran", "Autre écran déjà ouvert (tablette…) : ses cartes s'affichent encore, sans attendre qu'on actualise la page", all(seen, want), wrong(seen, want));
  }],
  ["annuler", async () => {
    // ↶ rend une version d'avant ce renommage
    const seen = await play(mix(["2026.6", ...VERSIONS]), async (profile) => {
      const s = server([DP("T"), DP("U")]);
      const [a, b] = [await client(s, { profile }), await other(s, profile)];
      await native(a, (cards) => cards.push(md("n")));
      const by = await open(b, 1);
      await by.renameTemplate("T", "T2");
      await s.idle(60);
      await a.undo();
      await s.idle(60);
      return [names(s), a.toasts.join()];
    });
    const want = () => ["T2,U", ""];
    verdict("annuler", "Puis ↶ : le geste d'avant est annulé, et les cartes gardent le nouveau nom", all(seen, want), wrong(seen, want));
  }]
]);
