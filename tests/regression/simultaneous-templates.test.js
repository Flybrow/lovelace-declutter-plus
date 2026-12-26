"use strict";
// Plusieurs pages écrivent les mêmes données système au même moment : templates d'une bibliothèque, corbeille.
// Home Assistant remplace toute la valeur à chaque fois : le dernier efface l'autre, parfois après que le premier a
// vérifié son écriture. Rien ne doit être perdu.
const { client, User, Server, run, verdict, DP, md, grid, tpl, view, lib, brief, shows, clone, until, wait, mix, play, all, wrong } = require("../simulated");

// connexions : aller puis retour, en millisecondes. Une page lente lit, puis écrit bien plus tard ; pendant ce
// temps, une page rapide a écrit et vérifié : d'où des départs de plus en plus tardifs pour celle-ci
const SPEEDS = { rapide: 2, lente: 40 };
const LATE = mix(["lente/rapide"], [0, 40, 80, 120, 160, 200, 240, 280, 320, 360, 400]);
const TIMES = LATE.concat(mix(["rapide/lente", "rapide/rapide"], [0, 30]));
const start = (templates) => new Server({ system: lib(templates) })
  .addDashboard("lovelace", { views: [view([DP("T"), DP("U")])] });
const pages = async (s) => {
  const list = [];
  for (const userId of ["u1", "u2"]) {
    s.users[userId] = { declutter_plus_prefs: { skip_decluttering_import: true } };
    list.push(await client(s, { userId }));
  }
  return list;
};
const cardOf = (index) => ["views", 0, "sections", 0, "cards", index];
const editors = async (s) => {
  const [a, b] = await pages(s);
  return [await new User(a, cardOf(0)).open(), await new User(b, cardOf(1)).open()];
};
// deux gestes, le second delay ms après le premier, puis tout se calme
const together = async (s, links, delay, first, second) => {
  const speeds = links.split("/");
  const of = (user) => SPEEDS[speeds[user.id === "u1" ? 0 : 1]];
  s.latency = (_message, user) => of(user);
  s.back = of;
  const done = [first()];
  await wait(delay);
  done.push(second());
  await Promise.all(done);
  await s.idle(300);
};
// ouvre l'éditeur d'une carte du template et change son texte ; rend de quoi l'enregistrer
const editing = async (u, index, text) => {
  const parent = u.dialog._params;
  await u.menu(index, "ll-edit-card");
  await u.other(parent);
  await u.change({ content: text });
  return () => u.save();
};
const inLibrary = (s) => Object.entries(s.templates()).map(([name, raw]) => name + ":" + brief(raw)).sort().join(" ");
const inTrash = (s) => s.trash().map((x) => x.name + ":" + brief(x.raw)).sort().join(" ");
const asked = (...users) => users.reduce((n, u) => n + u.c.confirms.length, 0);
const errors = (...users) => users.flatMap((u) => u.notices).filter((x) => /Erreur|Rien n'a|coupée/.test(x)).join();

run("Templates écrits au même moment", [
  ["deux-templates", async () => {
    const seen = await play(TIMES, async (links, delay) => {
      const s = start({ T: grid("t"), U: grid("u") });
      const [a, b] = await editors(s);
      await together(s, links, delay, () => a.duplicate(0), () => b.duplicate(0));
      return [inLibrary(s), asked(a, b), errors(a, b)];
    });
    const want = () => ["T:t+t U:u+u", 0, ""];
    verdict("deux-templates", "Deux personnes modifient chacune un template au même moment : les deux modifications y sont", all(seen, want), wrong(seen, want));
  }],
  ["meme-template", async () => {
    // une carte changée par chacun
    const seen = await play(TIMES, async (links, delay) => {
      const s = start({ T: grid("un", "deux"), U: { card: DP("T") } });
      s.dash.get("lovelace").config.views[0].sections[0].cards[1] = DP("T");
      const [a, b] = await editors(s);
      await together(s, links, delay, await editing(a, 0, "un (a)"), await editing(b, 1, "deux (b)"));
      return [brief(s.templates().T), asked(a, b), errors(a, b)];
    });
    const want = () => ["un (a)+deux (b)", 0, ""];
    verdict("meme-template", "Une carte du même template changée par chacun : les deux changements y sont, sans question", all(seen, want), wrong(seen, want));
  }],
  ["meme-carte", async () => {
    // la même carte : une question ; l'autre version est dans la corbeille
    const seen = await play(LATE.flatMap((x) => [[...x, "OK"], [...x, "Annuler"]]), async (links, delay, answer) => {
      const s = start({ T: grid("un"), U: grid("u") });
      s.dash.get("lovelace").config.views[0].sections[0].cards[1] = DP("T");
      const [a, b] = await editors(s);
      [a, b].forEach((u) => u.c.answers.push(answer === "OK", answer === "OK"));
      await together(s, links, delay, await editing(a, 0, "un (a)"), await editing(b, 0, "un (b)"));
      const stored = brief(s.templates().T);
      const other = stored === "un (a)" ? "un (b)" : "un (a)";
      // question posée dans l'éditeur, encore ouvert : la version refusée y est toujours, la corbeille n'en a pas besoin
      const isOpen = [a, b].some((u) => u.dialog._params && u.config.content === other);
      return [/^un \([ab]\)$/.test(stored), asked(a, b) > 0, isOpen || inTrash(s).includes("T:" + other)];
    });
    const want = () => [true, true, true];
    verdict("meme-carte", "La même carte changée par les deux : une question, et aucune des deux versions n'est perdue", all(seen, want), wrong(seen, want));
  }],
  ["creations", async () => {
    const seen = await play(TIMES, async (links, delay) => {
      const s = start({ T: grid("t"), U: grid("u") });
      const [a, b] = await editors(s);
      await a.manage();
      await b.manage();
      await together(s, links, delay, () => a.duplicateTemplate("T"), () => b.duplicateTemplate("U"));
      return [inLibrary(s), asked(a, b), errors(a, b)];
    });
    const want = () => ["T:t T_copy:t U:u U_copy:u", 0, ""];
    verdict("creations", "Un template créé par chacun : les deux y sont", all(seen, want), wrong(seen, want));
  }],
  ["suppression", async () => {
    const seen = await play(TIMES, async (links, delay) => {
      const s = start({ T: grid("t"), U: grid("u"), V: tpl("v") });
      const [a, b] = await editors(s);
      await a.manage();
      await together(s, links, delay, () => a.deleteTemplate("V"), () => b.duplicate(0));
      return [inLibrary(s), errors(a, b)];
    });
    const want = () => ["T:t U:u+u", ""];
    verdict("suppression", "Un template supprimé pendant qu'un autre est modifié : il ne revient pas", all(seen, want), wrong(seen, want));
  }],
  ["renommage", async () => {
    const seen = await play(TIMES, async (links, delay) => {
      const s = start({ T: grid("t"), U: grid("u"), P: grid(DP("T")) });
      const [a, b] = await editors(s);
      await a.manage();
      await together(s, links, delay, () => a.rename("T", "T2"), () => b.duplicate(0));
      return [inLibrary(s), s.cards("lovelace").map((x) => x.template).join(), errors(a, b)];
    });
    const want = () => ["P:T2 T2:t U:u+u", "T2,U", ""];
    verdict("renommage", "Un template renommé pendant qu'un autre est modifié : le nouveau nom reste, partout", all(seen, want), wrong(seen, want));
  }],
  ["renomme-et-modifie", async () => {
    // le même template, renommé par l'un (avec une description, ou non) et modifié par l'autre
    const seen = await play(TIMES.flatMap((x) => [[...x, "renommé"], [...x, "renommé et décrit"]]), async (links, delay, what) => {
      const s = start({ T: grid("t"), U: grid("u"), P: grid(DP("T")) });
      const [first, second] = await pages(s);
      const [a, by] = [await new User(first, cardOf(1)).open(), await new User(second, cardOf(0)).open()];
      await a.manage();
      await together(s, links, delay, () => a.rename("T", "T2", what === "renommé" ? undefined : "décrit"), () => by.duplicate(0));
      return [inLibrary(s), s.templates().T2 ? s.templates().T2.description || "" : null, s.cards("lovelace").map((x) => x.template).join(), asked(by), errors(a, by)];
    });
    const want = (id) => ["P:T2 T2:t+t U:u", /décrit/.test(id) ? "décrit" : "", "T2,U", 0, ""];
    verdict("renomme-et-modifie", "Un template renommé par l'un pendant que l'autre le modifie : la modification est dans le template renommé, sans question", all(seen, want), wrong(seen, want));
  }],
  ["template-1.x", async () => {
    // T, propre au dashboard, est d'abord écrit dans le stockage système, puis retiré du dashboard. L'autre personne agit
    // entre les deux : la première attend, avant d'enregistrer le dashboard
    const rename = (name) => [(u) => u.rename("T", name), (s) => !!s.templates()[name]];
    const change = [(u) => u.duplicate(0), (s) => /:t\+t/.test(inLibrary(s))];
    const acts = {
      "renommé, puis modifié": [rename("T2"), change],
      "modifié, puis renommé": [change, rename("T2")],
      "renommé, puis renommé": [rename("T2"), rename("T3")],
      "modifié, puis modifié": [change, [(u) => u.add(md("n")), (s) => /\+n/.test(inLibrary(s))]]
    };
    const seen = await play(mix(["2026.10", "2026.12"], Object.keys(acts)), async (profile, what) => {
      const s = new Server({ system: lib({ U: grid("u") }) })
        .addDashboard("lovelace", { views: [view([DP("T"), DP("T")])], declutter_plus_templates: { T: grid("t"), P: grid(DP("T")) } });
      const users = [];
      for (const [i, userId] of ["u1", "u2"].entries()) {
        s.users[userId] = { declutter_plus_prefs: { skip_decluttering_import: true } };
        const u = await new User(await client(s, { userId, profile }), cardOf(i)).open();
        if (/^renommé/.test(what.split(", puis ")[i])) await u.manage();
        users.push(u);
      }
      let release;
      const held = new Promise((resolve) => { release = resolve; });
      s.latency = (message, user) => (message.type === "lovelace/config/save" && user.id === "u1" ? held : 1);
      const done = [];
      for (const [i, [act, isWritten]] of acts[what].entries()) {
        done.push(act(users[i]));
        await until(() => isWritten(s), 3000);
      }
      await wait(100);
      release();
      await Promise.all(done);
      await s.idle(300);
      const texts = await shows(s, "lovelace");
      return [inLibrary(s), Object.keys(s.own("lovelace")).join(), s.cards("lovelace").map((x) => x.template).join(), texts.join(), asked(...users.filter((_u, i) => !/^renommé/.test(what.split(", puis ")[i]))), errors(...users)];
    });
    const want = (id) => {
      if (/renommé, puis renommé/.test(id)) return null;
      return /modifié, puis modifié/.test(id) ? ["T:t+t+n U:u", "P", "T,T", "t+t+n,t+t+n", 0, ""] : ["T2:t+t U:u", "P", "T2,T2", "t+t,t+t", 0, ""];
    };
    // renommé des deux côtés : les cartes ont l'un des deux noms, et s'affichent
    const twice = ([library, own, cards, texts]) => /T2:t T3:t|T3:t T2:t/.test(library) && own === "P" && /^(T2|T3),(T2|T3)$/.test(cards) && texts === "t,t";
    const isRight = (id, x) => (want(id) ? JSON.stringify(x) === JSON.stringify(want(id)) : twice(x));
    const bad = Object.entries(seen).filter(([id, x]) => !isRight(id, x));
    verdict("template-1.x", "Un template propre au dashboard (1.x) modifié ou renommé par les deux au même moment : tout y est, et ses cartes s'affichent", !bad.length, bad);
  }],
  ["supprime-par-l-un", async () => {
    const seen = await play(TIMES, async (links, delay) => {
      const s = start({ T: grid("t"), U: grid("u") });
      const [a, b] = await editors(s);
      await a.manage();
      let isTooLate = false; // déjà supprimé dans l'aperçu : plus rien à modifier
      await together(s, links, delay, () => a.deleteTemplate("U"), () => b.duplicate(0).catch(() => { isTooLate = true; }));
      return [`${inLibrary(s)} ${inTrash(s)}`.includes(isTooLate ? "U:u" : "U:u+u"), errors(a)];
    });
    const want = () => [true, ""];
    verdict("supprime-par-l-un", "Un template modifié pendant qu'un autre administrateur le supprime : la version modifiée est gardée, ou dans la corbeille", all(seen, want), wrong(seen, want));
  }]
]);

run("Corbeille écrite au même moment", [
  ["ancienne-version", async () => {
    // une page d'une version ancienne écrit les templates sans numéros d'écriture ; ici, un geste juste avant et un après
    const seen = await play(mix(["meme-carte", "autre-carte"], ["repare", "sans-suite"]), async (which, next) => {
      const s = start({ T: grid("un", "deux") });
      const [a, b] = await editors(s);
      await (await editing(a, 0, "un (a)"))();
      await s.idle(100);
      await s.handle({ type: "frontend/set_system_data", key: "declutter_plus", value: { version: 1, templates: { T: grid("un (b)", "deux (b)") } } }, { id: "u2", is_admin: true });
      await s.idle(100);
      const save = which === "meme-carte" ? await editing(a, 0, "un (encore a)") : await editing(a, 1, "deux (encore a)");
      await save();
      await s.idle(300);
      if (next === "repare") {
        // la réparation des écritures effacées marche encore ensuite
        const old = clone(s.system.declutter_plus);
        old.writes = ["autre"];
        old.templates = { T: grid("un (b)", "deux (b)") };
        await s.handle({ type: "frontend/set_system_data", key: "declutter_plus", value: old }, { id: "u2", is_admin: true });
        await s.idle(300);
      }
      return [brief(s.templates().T), asked(a, b), errors(a, b)];
    });
    const want = (key) => [key.startsWith("meme-carte") ? "un (encore a)+deux (b)" : "un (b)+deux (encore a)", 0, ""];
    verdict("ancienne-version", "Templates écrits par une page d'une version ancienne entre deux modifications : la dernière reste, sans question de trop", all(seen, want), wrong(seen, want));
  }],
  ["deux-suppressions", async () => {
    const seen = await play(LATE, async (links, delay) => {
      const s = start({ T: grid("t"), U: grid("u"), V: tpl("v"), W: tpl("w") });
      const [a, b] = await editors(s);
      await a.manage();
      await b.manage();
      await together(s, links, delay, () => a.deleteTemplate("V"), () => b.deleteTemplate("W"));
      await wait(5200); // vérification faite un peu plus tard
      await s.idle();
      return [inLibrary(s), inTrash(s), errors(a, b)];
    });
    const want = () => ["T:t U:u", "V:v W:w", ""];
    verdict("deux-suppressions", "Un template supprimé par chacun au même moment : les deux sont dans la corbeille", all(seen, want), wrong(seen, want));
  }],
  ["liste-affichee", async () => {
    // gestion restée ouverte : l'élément effacé par l'autre page est remis, et la liste montre les deux ; restauré par
    // l'autre page, il ne revient pas
    const seen = await play([["effacé"], ["restauré"]], async (what) => {
      const s = start({ T: grid("t"), U: grid("u"), V: tpl("v"), W: tpl("w") });
      const [a, b] = await editors(s);
      await b.manage();
      await b.deleteTemplate("W");
      const [foreign] = s.trash();
      await b.closeManage();
      await a.manage();
      await a.deleteTemplate("V");
      if (what === "effacé") s.system.declutter_plus_trash = { version: 1, items: [foreign] };
      else {
        await b.manage();
        await b.restore([...b.popup.querySelectorAll(".trash-row .name")].findIndex((x) => x.textContent === "V"));
      }
      await wait(5200);
      await s.idle();
      return [inLibrary(s), inTrash(s), [...a.popup.querySelectorAll(".trash-row .name")].map((x) => x.textContent).sort().join()];
    });
    const want = (id) => (id === "effacé" ? ["T:t U:u", "V:v W:w", "V,W"] : ["T:t U:u V:v", "W:w", "W"]);
    verdict("liste-affichee", "Corbeille changée ailleurs juste après une suppression : elle garde ce qu'il faut, et la liste ouverte est à jour", all(seen, want), wrong(seen, want));
  }],
  ["coupure-ensuite", async () => {
    // connexion coupée juste après la modification : une autre page, qui avait lu les templates et la corbeille avant,
    // les efface pendant ce temps. « longue » : plus longtemps que la surveillance (cinq secondes)
    const acts = { "modifié": (u) => u.duplicate(0), "supprimé": async (u) => { await u.manage(); await u.deleteTemplate("V"); } };
    const seen = await play(mix(Object.keys(acts), ["courte", "longue"]), async (act, length) => {
      const s = start({ T: grid("t"), U: grid("u"), V: tpl("v"), W: tpl("w") });
      s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
      const a = await client(s, { real: true });
      const u = await new User(a, cardOf(0)).open();
      const { W, ...others } = clone(s.templates());
      await acts[act](u);
      a.link.cut(length === "longue" ? 7000 : 300);
      await wait(60);
      const write = (key, value) => s.handle({ type: "frontend/set_system_data", key, value }, { id: "u2", is_admin: true });
      await write("declutter_plus_trash", { version: 1, items: [{ id: "x", batch: "x", name: "W", library: "declutter-plus", raw: W, reason: "deleted", at: new Date().toISOString() }] });
      await write("declutter_plus", { version: 1, templates: others, writes: ["autre-page"] });
      const isDone = () => a.conn.connected && !s.templates().W && (act === "modifié" ? /T:t\+t/.test(inLibrary(s)) : !s.templates().V) && s.trash().length === 2;
      await until(isDone, 16000);
      await s.idle(300);
      const result = [inLibrary(s), inTrash(s), asked(u), errors(u)];
      a.conn.close();
      return result;
    });
    const want = (id) => (/modifié/.test(id) ? ["T:t+t U:u V:v", "T:t W:w", 0, ""] : ["T:t U:u", "V:v W:w", 1, ""]);
    verdict("coupure-ensuite", "Template modifié ou supprimé, puis rétabli par une autre page pendant une coupure de connexion : c'est refait quand elle revient, et la corbeille garde tout", all(seen, want), wrong(seen, want));
  }],
  ["videe-ensuite", async () => {
    const seen = await play([["vidée ici"], ["vidée ailleurs"], ["restauré"]], async (what) => {
      const s = start({ T: grid("t"), U: grid("u"), V: tpl("v") });
      const [a, b] = await editors(s);
      await a.manage();
      await a.deleteTemplate("V");
      if (what === "restauré") await a.restore(0);
      else if (what === "vidée ici") await a.click(/^Vider la corbeille/);
      else {
        await b.manage();
        await b.click(/^Vider la corbeille/);
      }
      await wait(5200);
      await s.idle();
      return [inLibrary(s), inTrash(s)];
    });
    const want = (id) => [id === "restauré" ? "T:t U:u V:v" : "T:t U:u", ""];
    verdict("videe-ensuite", "Corbeille vidée, ou template restauré, juste après : rien n'y revient", all(seen, want), wrong(seen, want));
  }]
]);
