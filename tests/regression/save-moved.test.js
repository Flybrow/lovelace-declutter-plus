"use strict";
// Carte déplacée dans une autre section ou une autre vue, supprimée ou modifiée, alors que sa boîte est ouverte
// ou qu'elle s'enregistre, ici ou dans un autre onglet : elle suit, elle ne revient pas, ou une question est posée.
const { client, User, run, verdict, DP, CARD1, clone, md, view, mix, play, all, wrong } = require("../simulated");
const { KINDS, name, server, width, open, saveAndLeave, leaveShown } = require("../simulated/saving");

const PROFILES = ["2026.6", "2026.10", "2026.12"];
// première vue : deux sections ; deuxième vue : une. « a,T4|b/c » : cartes, sections et vues en bref
const start = (kind) => {
  const s = server(kind === "existante" ? [md("a"), DP("T")] : [md("a")]);
  const { views } = s.dash.get("lovelace").config;
  views[0].sections.push({ type: "grid", cards: [md("b")] });
  views.push(view([md("c")], { title: "Vue 2" }));
  return s;
};
const brief = (config) => config.views.map((v) => v.sections.map((x) => x.cards.map(name).join()).join("|")).join("/");
const saved = (s) => brief(s.dash.get("lovelace").config);
const shown = (c) => brief(c.root.lovelace.config);
const isOurs = (x) => x.template === "T";
// carte retirée de sa section
const take = (views) => {
  const { cards } = views[0].sections[0];
  const i = cards.findIndex(isOurs);
  return i === -1 ? [] : cards.splice(i, 1);
};
const MOVES = {
  "autre section": (views) => views[0].sections[1].cards.push(...take(views)),
  "autre vue": (views) => views[1].sections[0].cards.unshift(...take(views)),
  "section déplacée dans l'autre vue": (views) => views[1].sections.push(views[0].sections.shift())
};
const DELETES = {
  "supprimée": (views) => take(views),
  "avec sa section": (views) => views[0].sections.shift(),
  "avec sa vue": (views) => views.shift()
};
const after = (act, cards) => {
  const config = { views: [view([md("a")].concat(cards)), view([md("c")])] };
  config.views[0].sections.push({ type: "grid", cards: [md("b")] });
  act(config.views);
  return brief(config);
};
const change = async (c, act) => {
  const next = clone(c.root.lovelace.config);
  act(next.views);
  await c.root.lovelace.saveConfig(next);
};
const T4 = DP("T", width(4));

run("Carte déplacée ou supprimée pendant son enregistrement", [
  ["ici", async () => {
    // la boîte est fermée, la page montre déjà la carte, et l'utilisateur continue
    const acts = Object.assign({}, MOVES, DELETES);
    const seen = await play(mix(PROFILES, KINDS, Object.keys(acts)), async (profile, kind, act) => {
      const s = start(kind);
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 1 : DP("T"));
      await u.change(width(4));
      const { saving } = await leaveShown(u, s);
      await change(c, acts[act]);
      await saving;
      await s.idle(200);
      return [saved(s), shown(c), c.toasts.length];
    });
    const want = (id) => {
      const moved = after(acts[id.split(", ")[2]], [T4]);
      return [moved, moved, 0];
    };
    verdict("ici", "Carte déplacée ou supprimée avec Home Assistant pendant qu'elle s'enregistre : elle est là où on l'a mise, avec ses nouveaux réglages, ou ne revient pas", all(seen, want), wrong(seen, want));
  }],
  ["coupee-collee", async () => {
    // Couper, puis Coller dans une autre section : deux enregistrements de Home Assistant
    const seen = await play(mix(PROFILES, KINDS), async (profile, kind) => {
      const s = start(kind);
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 1 : DP("T"));
      await u.change(width(4));
      const { saving } = await leaveShown(u, s);
      let cut;
      await change(c, (views) => { cut = take(views); });
      await change(c, (views) => views[0].sections[1].cards.push(...cut));
      await saving;
      await s.idle(200);
      return [saved(s), shown(c), c.toasts.length];
    });
    const want = () => ["a|b,T4/c", "a|b,T4/c", 0];
    verdict("coupee-collee", "Même chose avec Couper et Coller : la carte n'est qu'à sa nouvelle place", all(seen, want), wrong(seen, want));
  }],
  ["pas-encore-montree", async () => {
    // l'enregistrement attend encore l'écriture du template : la page montre l'ancienne carte
    const acts = Object.assign({}, MOVES, DELETES);
    const seen = await play(mix(PROFILES, Object.keys(acts)), async (profile, act) => {
      const s = start("existante");
      const c = await client(s, { profile });
      const u = await open(c, 1);
      await u.change(width(4));
      s.latency = () => 40;
      const { saving } = await saveAndLeave(u);
      await change(c, acts[act]);
      await saving;
      await s.idle(200);
      return [saved(s), shown(c), c.confirms.length, c.toasts.map((x) => x.slice(0, 11)).join()];
    });
    const want = (id) => {
      const act = id.split(", ")[1];
      const moved = after(acts[act], act in MOVES ? [T4] : [DP("T")]);
      return [moved, moved, 0, act in MOVES ? "" : "Cette carte"];
    };
    verdict("pas-encore-montree", "Même chose alors que le template s'écrit encore : la carte suit, ou un message dit qu'elle n'est plus là", all(seen, want), wrong(seen, want));
  }],
  ["autre-onglet", async () => {
    const seen = await play(mix(PROFILES, Object.keys(MOVES), ["page relue", "pas encore relue"]), async (profile, act, reload) => {
      const s = start("existante");
      const c = await client(s, { profile });
      const u = await open(c, 1);
      await change(await client(s, { profile }), MOVES[act]);
      if (reload === "page relue") s.online();
      await s.idle();
      await u.change(width(4));
      await u.save();
      return [saved(s), shown(c), c.confirms.length, c.toasts.length, !u.dialog._params];
    });
    const want = (id) => {
      const moved = after(MOVES[id.split(", ")[1]], [T4]);
      return [moved, moved, 0, 0, true];
    };
    verdict("autre-onglet", "Carte déplacée dans un autre onglet pendant que sa boîte est ouverte ici : elle est enregistrée à sa nouvelle place", all(seen, want), wrong(seen, want));
  }],
  ["supprimee-ailleurs", async () => {
    // la section existe encore : l'ajouter de nouveau ?
    const seen = await play(mix(PROFILES, ["page relue", "pas encore relue"], ["OK", "Annuler", "Annuler puis OK"], ["seule", "suivie d'une autre"]), async (profile, reload, answer, where) => {
      const s = start("existante");
      if (where !== "seule") s.cards("lovelace").push(md("d"));
      const c = await client(s, { profile });
      const u = new User(c, CARD1);
      await u.open();
      await change(await client(s, { profile }), DELETES["supprimée"]);
      if (reload === "page relue") s.online();
      await s.idle();
      await u.change(width(4));
      c.answers.push(answer === "OK");
      await u.save();
      const first = [saved(s), c.confirms.length, c.toasts.join(), !u.dialog._params];
      if (answer === "Annuler puis OK") await u.save();
      const isOpen = !!u.dialog._params;
      return [...first, saved(s), isOpen, isOpen || shown(c) === saved(s)];
    });
    const want = (id) => {
      const [, , answer, where] = id.split(", ");
      const without = where === "seule" ? "a|b/c" : "a,d|b/c";
      const added = where === "seule" ? "a,T4|b/c" : "a,T4,d|b/c";
      const isAdded = answer === "OK";
      return [isAdded ? added : without, 1, isAdded ? "" : "Rien n'a été enregistré.", isAdded, answer === "Annuler" ? without : added, answer === "Annuler", true];
    };
    verdict("supprimee-ailleurs", "Carte supprimée dans un autre onglet pendant que sa boîte est ouverte ici : une question propose de l'ajouter de nouveau ; refusée, rien n'est enregistré et la boîte reste ouverte", all(seen, want), wrong(seen, want));
  }],
  ["modifiee-ailleurs", async () => {
    // la même carte est changée dans un autre onglet, ou remplacée par une autre du même template : une question,
    // puis les deux changements sont réunis
    const cases = {
      "autre réglage": [{ visibility: [] }, "OK", 1, { visibility: [], grid_options: { columns: 4 } }],
      "autre réglage, refusé": [{ visibility: [] }, "Annuler", 1, { visibility: [] }],
      "même valeur": [width(4), "OK", 0, width(4)],
      "même réglage": [width(9), "OK", 1, width(4)],
      "même réglage, refusé": [width(9), "Annuler", 1, width(9)],
      "encore changée pendant la question": [width(9), "OK", 2, { visibility: [], grid_options: { columns: 4 } }]
    };
    const seen = await play(mix(PROFILES, ["page relue", "pas encore relue"], Object.keys(cases)), async (profile, reload, id) => {
      const [theirs, answer] = cases[id];
      const s = start("existante");
      const c = await client(s, { profile });
      const u = await open(c, 1);
      const set = (settings) => Object.assign(s.cards("lovelace")[1], settings);
      set(theirs);
      if (reload === "page relue") s.online();
      await s.idle();
      await u.change(width(4));
      c.answers.push(answer === "OK");
      if (/encore/.test(id)) {
        c.onConfirm = () => {
          c.onConfirm = null;
          set({ visibility: [], grid_options: { columns: 10 } });
        };
      }
      await u.save();
      const { type, template, ...settings } = s.cards("lovelace")[1];
      const isSame = JSON.stringify(Object.entries(settings).sort()) === JSON.stringify(Object.entries(cases[id][3]).sort());
      return [type === T4.type && template === "T" && isSame, c.confirms.length, c.toasts.join(), !u.dialog._params];
    });
    const want = (id) => {
      const [, answer, asked] = cases[id.split(", ").slice(2).join(", ")];
      const isSaved = answer === "OK";
      return [true, asked, isSaved ? "" : "Rien n'a été enregistré.", isSaved];
    };
    verdict("modifiee-ailleurs", "Carte modifiée dans un autre onglet pendant que sa boîte est ouverte ici : une question est posée, puis les deux changements sont gardés ; refusée, rien n'est enregistré", all(seen, want), wrong(seen, want));
  }],
  ["modifiee-puis-reponse-perdue", async () => {
    // les deux changements ont été réunis et enregistrés, mais la réponse s'est perdue : le deuxième essai les garde
    const seen = await play(mix(PROFILES, [4, 5]), async (profile, columns) => {
      const s = start("existante");
      const c = await client(s, { profile });
      const u = await open(c, 1);
      s.cards("lovelace")[1].visibility = [];
      await u.change(width(4));
      s.lose({ type: "lovelace/config/save" });
      await u.save();
      await u.change(width(columns));
      await u.save();
      const card = s.cards("lovelace")[1];
      return [Array.isArray(card.visibility), name(card), c.confirms.length, c.toasts.length, !u.dialog._params];
    });
    const want = (id) => [true, "T" + id.slice(-1), 1, 1, true];
    verdict("modifiee-puis-reponse-perdue", "Même chose quand la réponse du premier enregistrement se perd : le deuxième garde les deux changements", all(seen, want), wrong(seen, want));
  }]
]);
