"use strict";
// ↶ et ↷ de Home Assistant après l'enregistrement d'une carte : une pression retire cette carte et rien
// d'autre, même si le dashboard a changé ailleurs entre-temps ou si l'enregistrement a échoué.
const { client, User, Server, run, verdict, DP, CARD0, md, tpl, view, lib, shows, until, wait, mix, play, all, wrong } = require("../simulated");
const { SAVE, KINDS, width, name, names, server, open, leaveShown, native, page } = require("../simulated/saving");

const PROFILES = ["2026.6", "2026.10", "2026.12"];
const steps = (c) => c.root._undoRedoController._undoStack.length;
const openAs = async (c, kind, index) => {
  if (kind !== "dupliquée") return open(c, kind === "existante" ? index : DP("T"));
  c.duplicateCard(CARD0);
  const u = new User(c);
  await u.other(null);
  return u;
};
// laisse la page réagir, sans que ses minuteries aient eu leur tour
const turns = async (n) => { for (let i = 0; i < n; i++) await null; };

run("Annuler (↶) et rétablir (↷) de Home Assistant", [
  ["change-ailleurs", async () => {
    // la page n'a pas ce que l'autre onglet a changé : l'enregistrement de la carte l'y ajoute
    const acts = {
      "autre carte changée": [(cards) => Object.assign(cards[1], width(9)), "T,U9,m"],
      "carte ajoutée avant": [(cards) => cards.unshift(md("n")), "n,T,U,m"],
      "carte supprimée": [(cards) => cards.pop(), "T,U"]
    };
    const seen = await play(mix(PROFILES, KINDS.concat("dupliquée"), Object.keys(acts)), async (profile, kind, act) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const c = await client(s, { profile });
      const u = await openAs(c, kind, 0);
      await native(await client(s, { profile }), acts[act][0]);
      await u.change(width(4));
      await u.save();
      await c.closed(1000);
      const saved = names(s);
      await c.undo();
      await s.idle();
      const undone = [names(s), page(c)];
      await c.redo();
      await s.idle();
      return [saved, ...undone, names(s), page(c), c.toasts.length];
    });
    const want = (id) => {
      const [, kind, act] = id.split(", ");
      const left = acts[act][1];
      const saved = kind === "existante" ? left.replace("T", "T4") : left + ",T4";
      return [saved, left, left, saved, saved, 0];
    };
    verdict("change-ailleurs", "Dashboard changé dans un autre onglet, carte enregistrée ici, puis ↶ : une pression retire la carte et garde l'autre changement ; ↷ la remet", all(seen, want), wrong(seen, want));
  }],
  ["refusee", async () => {
    // Home Assistant compte chaque version montrée comme une étape, même celle d'une carte refusée
    const seen = await play(mix(PROFILES, KINDS, ["refus du serveur", "carte supprimée ailleurs", "lecture impossible"]).filter(([, kind, why]) => kind === "existante" || why !== "carte supprimée ailleurs"), async (profile, kind, why) => {
      const s = server([md("m"), DP("T"), DP("U")]);
      const c = await client(s, { profile });
      await native(c, (cards) => cards.push(md("n")));
      await s.idle();
      const before = steps(c);
      const u = await open(c, kind === "existante" ? 1 : DP("T"));
      await u.change(width(4));
      if (why === "refus du serveur") s.fail(SAVE);
      else if (why === "lecture impossible") s.fail({ type: "lovelace/config", error: { code: "error", message: "refus" } });
      else s.write("lovelace", { views: [Object.assign({}, s.dash.get("lovelace").config.views[0], { sections: [{ type: "grid", cards: [md("m"), DP("U"), md("n")] }] })] });
      c.answers.push(false); // carte supprimée : ne pas l'ajouter de nouveau
      await u.save();
      await u.cancel();
      const told = c.toasts.length;
      const added = steps(c) - before;
      await c.undo();
      await s.idle();
      return [told, added, names(s), page(c)];
    });
    const want = () => [1, 0, "m,T,U", "m,T,U"];
    verdict("refusee", "Carte refusée (un message le dit), puis ↶ : il retire le geste d'avant, la carte refusée ne revient pas", all(seen, want), wrong(seen, want));
  }],
  ["geste-pendant-l-attente", async () => {
    // une carte ajoutée avec Home Assistant pendant que l'autre s'enregistre : deux étapes, dans l'ordre
    const seen = await play(mix(PROFILES, KINDS, ["seul", "avec un autre onglet"], ["avant l'envoi", "à l'envoi"]), async (profile, kind, where, when) => {
      const s = server([DP("T"), DP("U")]);
      const c = await client(s, { profile });
      const other = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 0 : DP("T"));
      await u.change(width(4));
      const { saving } = await leaveShown(u, s);
      const add = () => native(c, (cards) => cards.push(md("n")));
      let added = when === "avant l'envoi" ? add() : null;
      await added;
      if (where !== "seul") {
        const next = JSON.parse(JSON.stringify(s.dash.get("lovelace").config));
        next.views[0].title = "Ailleurs";
        await other.hass.callWS({ type: SAVE.type, url_path: "lovelace", config: next });
      }
      s.latency = (message) => {
        if (message.type === SAVE.type && !added) added = turns(20).then(add);
        return 20;
      };
      await saving;
      await added;
      await s.idle(200);
      const saved = [names(s), s.dash.get("lovelace").config.views[0].title];
      await c.undo();
      await s.idle();
      const once = names(s);
      await c.undo();
      await s.idle();
      return [...saved, once, names(s), page(c), c.toasts.length];
    });
    const want = (id) => {
      const saved = /existante/.test(id) ? "T4,U" : "T,U,T4";
      return [saved + ",n", / ailleurs|avec/.test(id) ? "Ailleurs" : "Accueil", saved, "T,U", "T,U", 0];
    };
    verdict("geste-pendant-l-attente", "Autre geste fait pendant qu'une carte s'enregistre : une pression sur ↶ le retire, la suivante retire la carte", all(seen, want), wrong(seen, want));
  }],
  ["avant-l-envoi", async () => {
    // la page montre déjà la carte, qui attend encore la lecture du dashboard : ↶, puis parfois ↷
    const seen = await play(mix(PROFILES, KINDS.concat("dupliquée"), ["↶", "↶ ↷"]), async (profile, kind, keys) => {
      const s = server([DP("T"), DP("U")]);
      const c = await client(s, { profile });
      const u = await openAs(c, kind, 0);
      await u.change(width(4));
      const { saving } = await leaveShown(u, s);
      const early = !/4/.test(names(s));
      await c.undo();
      if (keys === "↶ ↷") await c.redo();
      await saving;
      await s.idle(300);
      return [early, names(s), page(c), c.toasts.length];
    });
    const want = (id) => {
      const cards = !/↷/.test(id) ? "T,U" : /existante/.test(id) ? "T4,U" : "T,U,T4";
      return [true, cards, cards, 0];
    };
    verdict("avant-l-envoi", "↶ pendant que la carte s'enregistre : elle ne revient pas, sauf avec ↷", all(seen, want), wrong(seen, want));
  }],
  ["template-renomme", async () => {
    // ↶ rend un dashboard d'avant le renommage : ses cartes doivent garder le nouveau nom. Le renommage change
    // aussi d'autres dashboards et la bibliothèque : ce n'est pas une étape que ↶ peut défaire
    const cases = {
      "geste avant": [async (c, rename) => { await add(c); await rename(); }, "T2,U,n", "T2,U"],
      "carte avant": [async (c, rename) => { await save(c); await rename(); }, "T24,U", "T2,U"],
      "geste après": [async (c, rename) => { await rename(); await add(c); }, "T2,U,n", "T2,U"],
      "nom repris": [async (c, rename) => { await add(c); await rename(); await rename("U", "T"); }, "T2,T,n", "T2,T"]
    };
    const add = (c) => native(c, (cards) => cards.push(md("n")));
    const save = async (c) => {
      const u = await open(c, 0);
      await u.change(width(4));
      await u.save();
      await c.closed(1000);
    };
    const seen = await play(mix(PROFILES, Object.keys(cases)), async (profile, id) => {
      const s = server([DP("T"), DP("U")]);
      s.addDashboard("autre", { views: [{ title: "a", sections: [{ type: "grid", cards: [DP("T")] }] }] });
      const c = await client(s, { profile });
      const rename = async (from, to) => {
        const u = await open(c, 0);
        await u.renameTemplate(from || "T", to || "T2");
        await u.cancel();
        await c.closed(1000);
      };
      await cases[id][0](c, rename);
      const before = names(s);
      await c.undo();
      await s.idle();
      const undone = [names(s), page(c), (await shows(s, "lovelace")).join(), s.cards("autre")[0].template];
      await c.redo();
      await s.idle();
      return [before, ...undone, names(s), page(c), c.toasts.length];
    });
    const want = (id) => {
      const [, full, less] = cases[id.split(", ")[1]];
      return [full, less, less, "t+t bis,u", "T2", full, full, 0];
    };
    verdict("template-renomme", "Template renommé, puis ↶ : le geste précédent est annulé, et les cartes affichent encore leur template ; ↷ le refait", all(seen, want), wrong(seen, want));
  }],
  ["en-tete", async () => {
    // l'en-tête d'une vue n'a qu'une carte, sans liste. Ancien titre de section : Home Assistant l'enregistre autrement
    const acts = {
      "↶": (c) => c.undo(),
      "geste, ↶ ↶": async (c) => {
        await native(c, (cards) => cards.push(md("n")));
        await c.undo();
        await c.undo();
      },
      "supprimée": (c) => native(c, (_cards, views) => { delete views[0].header.card; })
    };
    const seen = await play(mix(PROFILES, KINDS, ["récent", "ancien titre"], Object.keys(acts)), async (profile, kind, age, act) => {
      const s = server([DP("T"), DP("U")]);
      const [first] = s.dash.get("lovelace").config.views;
      first.header = Object.assign({ layout: "center" }, kind === "existante" ? { card: DP("T") } : {});
      if (age !== "récent") first.sections[0].title = "Salon";
      const c = await client(s, { profile });
      c.showHeader(kind === "existante" ? undefined : DP("T"));
      const u = new User(c);
      await u.other(null);
      await u.change(width(4));
      await u.save();
      await s.idle();
      const inHeader = () => name(s.dash.get("lovelace").config.views[0].header.card);
      const saved = inHeader();
      await acts[act](c);
      await s.idle(250);
      return [saved, inHeader(), c.confirms.length, c.toasts.length];
    });
    const want = (id) => ["T4", /existante/.test(id) && !/supprimée/.test(id) ? "T" : "vide", 0, 0];
    verdict("en-tete", "Carte de l'en-tête d'une vue enregistrée, puis annulée ou supprimée aussitôt : elle ne revient pas", all(seen, want), wrong(seen, want));
  }],
  ["renommage-autre-dashboard", async () => {
    // template 1.x de « mon-dash » renommé. Le premier dashboard, rouvert, en affiche un autre qui a ce nom
    const seen = await play(mix(PROFILES, ["après", "avant la fin"]), async (profile, when) => {
      const s = new Server({ system: lib({ T: tpl("commun") }) })
        .addDashboard("lovelace", { views: [view([DP("T"), md("m")])] })
        .addDashboard("mon-dash", { views: [view([DP("T")])], declutter_plus_templates: { T: tpl("à lui") } });
      s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
      const c = await client(s, { profile });
      await native(c, (cards) => cards.push(md("n")));
      await s.idle();
      await c.go("mon-dash");
      const u = await new User(c).open();
      await u.manage();
      if (when !== "après") s.latency = () => 60;
      const renamed = u.rename("T", "T2").catch(() => {}); // la gestion se ferme pendant ce temps
      if (when === "après") await renamed;
      else {
        await until(() => c.confirms.length, 3000);
        await wait(30);
      }
      c.dialog().cancel();
      await c.closed(1000);
      await c.go("lovelace");
      await renamed;
      s.latency = () => 1;
      await s.idle(200);
      await c.undo();
      await s.idle();
      return [names(s), names(s, "mon-dash"), (await shows(s, "lovelace")).join(), (await shows(s, "mon-dash")).join()];
    });
    const want = () => ["T,m", "T2", "commun,m", "à lui"];
    verdict("renommage-autre-dashboard", "Template propre à un dashboard renommé, puis ↶ sur un autre dashboard : ses cartes gardent leur template", all(seen, want), wrong(seen, want));
  }]
]);
