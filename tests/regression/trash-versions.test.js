"use strict";
// La corbeille garde chaque version qu'un geste retire : celle du moment, même changée par un autre
// onglet, où qu'elle soit rangée et même si une autre version du même nom y est depuis peu.
const { Server, client, User, run, verdict, DP, CARD1, md, tpl, grid, view, lib, brief, shows } = require("../simulated");

const own = (templates) => ({ declutter_plus_templates: templates });
const inTrash = (s) => s.trash().map((x) => x.name + ":" + brief(x.raw));

run("Versions gardées dans la corbeille", [
  ["remplace", async () => {
    // « neuf » renommé en « salon », qui existe et contient peut-être une carte de « neuf »
    for (const where of ["systeme", "bibliotheque-1x"]) for (const contains of [false, true]) {
      const extra = where === "systeme" ? {} : { library: "ici" };
      const all = { salon: grid("précieux", contains ? DP("neuf", extra) : "autre"), neuf: tpl("neuf") };
      const s = new Server({ system: where === "systeme" ? lib(all) : {} })
        .addDashboard("ici", Object.assign({ views: [view([DP("salon", extra), DP("neuf", extra)])] }, where === "systeme" ? {} : own(all)));
      const u = await new User(await client(s, { urlPath: "ici" }), CARD1).open();
      await u.manage();
      await u.rename("neuf", "salon");
      verdict("remplace-" + where + (contains ? "-contient" : ""), "Template renommé comme un autre" + (contains ? ", qui le contient" : "") + " : celui qu'il remplace est dans la corbeille, comme la question le dit",
        inTrash(s).some((x) => x.startsWith("salon:précieux")) && u.c.confirms.some((x) => /corbeille/.test(x)), { corbeille: inTrash(s), questions: u.c.confirms });
    }
  }],
  ["autre-onglet", async () => {
    // T, dans ce dashboard (1.x), change dans un autre onglet pendant que la boîte est ouverte
    const seen = {};
    for (const act of ["supprimer", "modifier"]) {
      const s = new Server({ system: lib({ Z: tpl("z") }) }).addDashboard("lovelace", Object.assign({ views: [view([DP("T")])] }, own({ T: grid("un", "deux") })));
      const u = await new User(await client(s)).open();
      s.dash.get("lovelace").config.declutter_plus_templates.T = grid("un", "deux", "de l'autre onglet");
      if (act === "supprimer") {
        await u.manage();
        await u.deleteTemplate("T");
      } else await u.duplicate(0);
      seen[act] = { corbeille: inTrash(s), dashboard: Object.keys(s.own("lovelace")), systeme: brief(s.templates().T) };
    }
    verdict("autre-onglet", "Template 1.x changé dans un autre onglet, puis supprimé ou modifié d'ici : la corbeille garde la version de l'autre onglet",
      Object.values(seen).every((x) => x.corbeille.includes("T:un+deux+de l'autre onglet") && !x.dashboard.length) && seen.modifier.systeme === "un+un+deux", seen);
  }],
  ["homonymes-recents", async () => {
    // une version du T du stockage système vient d'y aller ; le T d'un dashboard (1.x) y va ensuite
    const s = new Server({ system: lib({ T: grid("système") }) })
      .addDashboard("lovelace", { views: [view([DP("T")])] })
      .addDashboard("ancien", Object.assign({ views: [view([DP("T")])] }, own({ T: grid("précieux", "reste") })));
    const first = await new User(await client(s)).open();
    await first.add(md("ajout"));
    await first.manage();
    await first.rename("T", "T2");
    await first.closeManage();
    await first.save();
    const u = await new User(await client(s, { urlPath: "ancien" })).open();
    await u.remove(1);
    verdict("homonymes-recents", "Template 1.x modifié peu après un autre du même nom : sa version d'avant va aussi dans la corbeille",
      inTrash(s).includes("T:précieux+reste") && inTrash(s).includes("T:système") && (await shows(s, "ancien")).join() === "précieux", { corbeille: inTrash(s), affiche: await shows(s, "ancien") });
  }]
]);
