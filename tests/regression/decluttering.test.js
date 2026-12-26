"use strict";
// Originaux decluttering-card : chaque dashboard a les siens, parfois sous le même nom. Leur copie
// dans le stockage système ne doit jamais changer, sans le dire, ce qu'affiche un autre dashboard.
const { Server, client, User, run, verdict, DP, md, tpl, grid, view, lib, brief, shows } = require("../simulated");

const templates = (s) => Object.fromEntries(Object.entries(s.templates()).map(([k, v]) => [k, brief(v)]));

run("Originaux decluttering-card", [
  ["homonymes", async () => {
    // T existe sur les deux dashboards, différent
    const make = async () => {
      const s = new Server({ system: lib({}) })
        .addDashboard("lovelace", { views: [view([DP("T")])], decluttering_templates: { T: grid("a1", "a2") } })
        .addDashboard("autre", { views: [view([DP("T")])], decluttering_templates: { T: grid("b1", "b2") } });
      return { s, u: new User(await client(s)) };
    };
    const acts = {
      "modifier": [async (u) => u.edit(0, () => md("a1 bis")), "a1 bis+a2"],
      "deplacer": [async (u) => { await u.manage(); await u.unfold("T"); await u.click(/^Déplacer vers le stockage système/); }, "a1+a2"],
      "importer": [async (u) => { await u.manage(); u.editor._importText(JSON.stringify({ T: grid("a1", "a2", "a3") })); await u.idle(); }, "a1+a2+a3"]
    };
    for (const [id, [act, after]] of Object.entries(acts)) {
      const question = (u) => u.c.confirms.some((x) => x.includes("autre"));
      const yes = await make();
      await yes.u.open();
      await act(yes.u);
      verdict("homonymes-" + id + "-oui", "Original decluttering-card « T » " + { modifier: "modifié", deplacer: "déplacé", importer: "remplacé par un import" }[id] + ", alors qu'un autre dashboard affiche son propre T : la question est posée",
        question(yes.u) && (await shows(yes.s, "lovelace")).join() === after, { questions: yes.u.c.confirms, lovelace: await shows(yes.s, "lovelace"), messages: yes.u.notices });
      const no = await make();
      await no.u.open();
      no.u.c.answers.push(...(id === "importer" ? [true, false] : [false]));
      try { await act(no.u); } catch (e) { await no.u.cancel(); }
      verdict("homonymes-" + id + "-non", "Refuser ne change rien, nulle part", question(no.u) && !Object.keys(no.s.templates()).length && (await shows(no.s, "autre")).join() === "b1+b2" && (await shows(no.s, "lovelace")).join() === "a1+a2", { questions: no.u.c.confirms, systeme: templates(no.s) });
    }
  }],
  ["question-utile", async () => {
    // importé sous un autre nom, T ne remplace rien : pas de deuxième question
    const own = (...texts) => ({ views: [view([DP("T")])], decluttering_templates: { T: grid(...texts) } });
    const s = new Server({ system: lib({}) }).addDashboard("lovelace", own("a1", "a2")).addDashboard("autre", own("b1", "b2"));
    const c = await client(s);
    c.answers.push(false);
    const u = await new User(c).open();
    await u.manage();
    u.editor._importText(JSON.stringify({ T: tpl("x") }));
    await u.idle();
    verdict("question-utile-import", "Fichier importé sous un autre nom : une seule question, rien n'est remplacé", c.confirms.length === 1 && JSON.stringify(templates(s)) === JSON.stringify({ T_import: "x" }) && (await shows(s, "autre")).join() === "b1+b2", { questions: c.confirms, systeme: templates(s) });
    // « Ne plus demander » : les originaux des autres dashboards ne sont pas lus à l'ouverture
    for (const answer of [true, false]) {
      const s2 = new Server({ system: lib({}) }).addDashboard("lovelace", { views: [view([DP("")])] }).addDashboard("autre", own("b1", "b2"));
      s2.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
      const c2 = await client(s2);
      const u2 = await new User(c2).open();
      await u2.create("T");
      c2.answers.push(answer);
      if (answer) await u2.add(md("x"));
      else await u2.dialog.save();
      await u2.idle();
      verdict("question-utile-" + (answer ? "oui" : "non"), "« Ne plus demander », nouveau template T alors qu'un autre dashboard affiche son propre T : la question est posée" + (answer ? "" : ", et refuser ne crée rien"),
        c2.confirms.length === 1 && c2.confirms[0].includes("autre") && !!s2.templates().T === answer, { questions: c2.confirms, systeme: templates(s2) });
    }
  }],
  ["copie", async () => {
    // la proposition copie chaque original : ceux du même nom, différents, sous un autre nom
    const s = new Server({ system: lib({}) })
      .addDashboard("lovelace", { views: [view([DP("T"), DP("U")])], decluttering_templates: { T: grid("a1", "a2"), U: tpl("u") } })
      .addDashboard("autre", { views: [view([DP("T"), DP("U")])], decluttering_templates: { T: grid("b1", "b2"), U: tpl("u") } });
    const u = await new User(await client(s)).open();
    const offer = await u.offer();
    await u.click(/^Copier/);
    const kept = Object.values(templates(s)).sort().join();
    const seen = [...(await shows(s, "lovelace")), ...(await shows(s, "autre"))].join();
    verdict("copie-homonymes", "Originaux du même nom sur deux dashboards : chacun est copié, et aucune carte n'affiche autre chose qu'avant", !!offer && kept === "a1+a2,b1+b2,u" && seen === "a1+a2,u,b1+b2,u", { proposition: offer, systeme: templates(s), affiche: seen });
    const again = await (await new User(await client(s)).open()).offer();
    verdict("copie-une-fois", "Ils ne sont plus proposés ensuite", !again, { proposition: again });
  }],
  ["bibliotheque", async () => {
    // proposition acceptée depuis une carte qui nomme une bibliothèque
    const s = new Server({ system: { declutter_plus: { version: 1, templates: { M: tpl("m") } }, declutter_plus_x: { version: 1, templates: { Z: tpl("z") } } } })
      .addDashboard("lovelace", { views: [view([DP("Z", { library: "x" }), DP("M")])], decluttering_templates: { D: tpl("d") } });
    const u = await new User(await client(s)).open();
    await u.offer();
    await u.click(/^Copier/);
    const where = [Object.keys(s.templates()).join(), Object.keys(s.templates("x")).join()];
    await u.cancel();
    const other = await new User(await client(s), ["views", 0, "sections", 0, "cards", 1]).open();
    verdict("bibliotheque", "Proposition acceptée depuis une carte « library: x » : copié dans la bibliothèque principale, comme les cartes decluttering-card l'attendent, et plus proposé", where.join(" / ") === "M,D / Z" && !(await other.offer()), { templates: where });
  }],
  ["illisible", async () => {
    // template sans carte, écrit à la main : il était compté, mais ni affiché ni supprimable
    const bad = { description: "vide", cards: [md("x")] };
    for (const [id, own] of [["systeme", false], ["dashboard", true]]) {
      const s = new Server({ system: lib(Object.assign({ T: tpl("t") }, own ? {} : { abime: bad })) })
        .addDashboard("lovelace", Object.assign({ views: [view([DP("abime"), DP("T")])] }, own ? { declutter_plus_templates: { abime: bad } } : {}));
      const c = await client(s);
      const text = c.text(await c.place(DP("abime")));
      const u = await new User(c, ["views", 0, "sections", 0, "cards", 1]).open();
      await u.manage();
      const listed = u.rows.includes("abime");
      await u.deleteTemplate("abime");
      const gone = !s.templates().abime && !(s.dash.get("lovelace").config.declutter_plus_templates || {}).abime;
      await u.restore(0);
      const back = own ? s.dash.get("lovelace").config.declutter_plus_templates : s.templates();
      verdict("illisible-" + id, "Template sans carte (" + (own ? "1.x du dashboard" : "stockage système") + ") : la carte dit pourquoi rien ne s'affiche, et la gestion permet de le supprimer et de le restaurer", !/introuvable/i.test(text) && /abime/.test(text) && listed && gone && JSON.stringify((back || {}).abime) === JSON.stringify(bad), { texte: text, lignes: u.rows, supprimé: gone, restauré: (back || {}).abime, messages: u.notices });
    }
  }]
]);
