"use strict";
// Carte native, que Home Assistant enregistre seul, dans une boîte ouverte avant que le plugin ne remplace la
// version du dashboard que la page montrait : HA la met dans la version d'avant, ou à la place qu'elle y avait.
const { client, run, verdict, DP, md, wait, until, clone, mix, play, all, wrong } = require("../simulated");
const { at, width, names, page, server, open, leaveShown } = require("../simulated/saving");

const PROFILES = ["2026.6", "2026.10", "2026.12"];
const GONE = "Cette carte ou sa section n'est plus dans le dashboard : elle a été supprimée, déplacée ou remplacée entre-temps. Rien n'a été enregistré.";
// changement fait ailleurs, que la page ne connaît pas encore
const elsewhere = (s, act) => {
  const next = clone(s.dash.get("lovelace").config);
  act(next.views[0].sections[0].cards);
  s.write("lovelace", next);
};
const before = (cards) => cards.unshift(md("ailleurs"));
// ouvre une boîte de Home Assistant ; rend ce qu'il reste à y faire
const GESTURES = {
  "modifiée": async (c) => {
    c.showCard(at(1));
    return () => c.dialog().change(md("m2"));
  },
  "dupliquée": async (c) => {
    c.duplicateCard(at(1));
    return () => c.dialog().change(md("neuve"));
  },
  "ajoutée": async (c) => {
    const picker = await c.openPicker();
    return () => picker.pick(md("neuve"));
  },
  // suggestion du sélecteur : enregistrée sans éditeur
  "suggérée": async (c) => {
    const picker = await c.openPicker();
    return () => picker.suggest(md("neuve"));
  }
};
const finish = async (c, act, end) => {
  end();
  if (act !== "suggérée") {
    await c.shown((x) => /neuve|m2/.test(x.content));
    await wait(20);
    await c.dialog().save();
  }
  await c.server.idle(60);
};
// une carte Declutter Plus s'enregistre, Annuler, et une boîte native s'ouvre pendant ce temps ; ready : ce que
// le dashboard contient quand cet enregistrement est fini
const during = async (s, c, act, ready) => {
  const u = await open(c, 0);
  await u.change(width(4));
  elsewhere(s, act.elsewhere || before);
  const { saving } = await leaveShown(u, s);
  const end = await GESTURES[act.gesture || act](c);
  await saving;
  await until(() => names(s) === ready);
  await s.idle(40);
  return end;
};

run("Cartes natives", [
  ["pendant-l-enregistrement", async () => {
    const seen = await play(mix(PROFILES, Object.keys(GESTURES)), async (profile, act) => {
      const s = server([DP("T"), md("m")]);
      const c = await client(s, { profile });
      await finish(c, act, await during(s, c, act, "ailleurs,T4,m"));
      const saved = [names(s), page(c), c.toasts.join(), c.confirms.length];
      await c.undo();
      await s.idle(40);
      return saved.concat(names(s));
    });
    const want = (id) => {
      const cards = /modifiée/.test(id) ? "ailleurs,T4,m2" : "ailleurs,T4,m,neuve";
      return [cards, cards, "", 0, "ailleurs,T4,m"];
    };
    verdict("pendant-l-enregistrement", "Carte native modifiée ou ajoutée pendant l'enregistrement d'une carte Declutter Plus : rien de ce qui a été fait ailleurs n'est perdu, et ↶ ne défait qu'elle",
      all(seen, want), wrong(seen, want));
  }],
  ["changee-ailleurs", async () => {
    const acts = {
      "supprimée": [(cards) => cards.splice(1, 1, { type: "tile" }), "T4,tile", "T4,tile", GONE],
      "élargie": [(cards) => Object.assign(cards[1], width(6)), "T4,m6", "T4,m26", ""],
      "réécrite": [(cards) => cards.splice(1, 1, Object.assign(md("m3"), width(6))), "T4,m36", "T4,m26", ""]
    };
    const seen = await play(mix(PROFILES, Object.keys(acts)), async (profile, act) => {
      const s = server([DP("T"), md("m")]);
      const c = await client(s, { profile });
      const [change, ready] = acts[act];
      await finish(c, "modifiée", await during(s, c, { elsewhere: change, gesture: "modifiée" }, ready));
      return [names(s), c.toasts.join()];
    });
    const want = (id) => acts[id.split(", ")[1]].slice(2);
    verdict("changee-ailleurs", "Carte native ouverte dans sa boîte et changée ailleurs : les changements sont réunis ; supprimée, aucune autre carte n'est remplacée",
      all(seen, want), wrong(seen, want));
  }],
  ["apres-une-reprise", async () => {
    // un autre administrateur enregistre au même moment : notre carte est remise dans sa version, alors que
    // l'utilisateur ajoute déjà la carte suivante
    const seen = await play(mix(PROFILES, Object.keys(GESTURES)), async (profile, act) => {
      const s = server([DP("T"), md("m")]);
      const c = await client(s, { profile });
      const u = await open(c, 0);
      await u.change(width(4));
      const old = clone(s.dash.get("lovelace").config);
      await u.save();
      await c.closed(1000);
      const end = await GESTURES[act](c);
      before(old.views[0].sections[0].cards);
      s.write("lovelace", old);
      await until(() => names(s) === "ailleurs,T4,m");
      await s.idle(40);
      await finish(c, act, end);
      return [names(s), page(c), c.toasts.join()];
    });
    const want = (id) => Array(2).fill(/modifiée/.test(id) ? "ailleurs,T4,m2" : "ailleurs,T4,m,neuve").concat("");
    verdict("apres-une-reprise", "Même chose quand la carte Declutter Plus vient d'être remise dans un dashboard enregistré ailleurs au même moment", all(seen, want), wrong(seen, want));
  }]
]);
