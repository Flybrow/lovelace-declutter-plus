"use strict";
// Plusieurs pages enregistrent le même dashboard au même moment. Home Assistant remplace tout le dashboard à
// chaque fois, sans vérifier qu'il n'a pas changé depuis sa lecture : le dernier efface l'autre. Rien ne doit
// être perdu, quel que soit l'ordre d'arrivée des messages.
const { client, User, run, verdict, DP, md, wait, until, clone, mix, play, all, wrong } = require("../simulated");
const { SAVE, at, width, name, names, own, inSections, page, server, open, native } = require("../simulated/saving");

const PROFILES = ["2026.10", "2026.12"];
// connexions : aller puis retour, en millisecondes ; « lente » : téléphone, ou accès à distance
const SPEEDS = { rapide: 4, lente: 45 };
const LINKS = mix(["rapide", "lente"], ["rapide", "lente"]).map((x) => x.join("/"));
const setLinks = (s, links) => {
  const speeds = links.split("/");
  const of = (user) => SPEEDS[speeds[user.id.slice(1) - 1] || speeds[0]];
  s.latency = (_message, user) => of(user);
  s.back = of;
};
// n pages, sur des ordinateurs différents (connexions u1, u2…)
const pages = async (s, n, profile) => {
  const list = [];
  for (let i = 1; i <= n; i++) {
    s.users["u" + i] = clone(s.users.u1);
    list.push(await client(s, { profile, userId: "u" + i }));
  }
  return list;
};
// chacun son geste, delay ms après le précédent, puis tout se calme
const together = async (s, delay, ...acts) => {
  const done = [];
  for (const act of acts) {
    done.push(act());
    await wait(delay);
  }
  await Promise.all(done);
  await s.idle(250);
};
const asked = (...list) => list.reduce((n, c) => n + c.confirms.length, 0);
const told = (...list) => list.flatMap((c) => c.toasts).join();

run("Enregistrements au même moment", [
  ["deux-cartes", async () => {
    const seen = await play(mix(PROFILES, ["existante", "nouvelle"], LINKS, [0, 20, 60]), async (profile, kind, links, delay) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const [a, b] = await pages(s, 2, profile);
      const ua = await open(a, kind === "existante" ? 0 : DP("T"));
      const ub = await open(b, 1);
      await ua.change(width(4));
      await ub.change(width(8));
      setLinks(s, links);
      await together(s, delay, () => ua.save(), () => ub.save());
      return [names(s), asked(a, b), told(a, b)];
    });
    const want = (id) => [/existante/.test(id) ? "T4,U8,m" : "T,U8,m,T4", 0, ""];
    verdict("deux-cartes", "Deux personnes enregistrent chacune une carte au même moment : les deux y sont", all(seen, want), wrong(seen, want));
  }],
  ["trois-cartes", async () => {
    const seen = await play(mix(PROFILES, LINKS, [0, 30]), async (profile, links, delay) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const [a, b, c] = await pages(s, 3, profile);
      const [ua, ub, uc] = [await open(a, 0), await open(b, 1), await open(c, DP("T"))];
      await ua.change(width(4));
      await ub.change(width(8));
      await uc.change(width(6));
      setLinks(s, links);
      await together(s, delay, () => ua.save(), () => ub.save(), () => uc.save());
      return [names(s), asked(a, b, c), told(a, b, c)];
    });
    const want = () => ["T4,U8,m,T6", 0, ""];
    verdict("trois-cartes", "Même chose à trois", all(seen, want), wrong(seen, want));
  }],
  ["meme-carte", async () => {
    // une question, au plus, à chacun
    const settings = { "deux réglages": { grid_options: { columns: 8 } }, "même réglage": { variables: { v: "b" } } };
    const seen = await play(mix(PROFILES, LINKS, Object.keys(settings), ["OK", "Annuler"]), async (profile, links, what, answer) => {
      const s = server([DP("T"), md("m")]);
      const [a, b] = await pages(s, 2, profile);
      const [ua, ub] = [await open(a, 0), await open(b, 0)];
      await ua.change({ variables: { v: "a" } });
      await ub.change(settings[what]);
      [a, b].forEach((c) => c.answers.push(answer === "OK"));
      setLinks(s, links);
      await together(s, 2, () => ua.save(), () => ub.save());
      const [{ variables, grid_options }] = s.cards("lovelace");
      const isBoth = !!variables && !!grid_options;
      const isOne = what === "même réglage" ? /^[ab]$/.test(variables.v) : !!variables !== !!grid_options;
      return [answer === "OK" && what === "deux réglages" ? isBoth : isOne, asked(a, b) > 0, asked(a) < 2 && asked(b) < 2, s.cards("lovelace").length];
    });
    const want = () => [true, true, true, 2];
    verdict("meme-carte", "La même carte changée par deux personnes au même moment : la question est posée, et OK réunit les deux changements", all(seen, want), wrong(seen, want));
  }],
  ["meme-carte-reunie", async () => {
    // l'autre personne a déjà enregistré : OK garde ses changements et ceux d'ici, réglage par réglage, carte par carte
    const V = (a, b, extra) => DP("T", Object.assign({ variables: Object.assign({ a }, b ? { b } : null) }, extra));
    const pile = (...cards) => ({ type: "vertical-stack", cards });
    const size = (columns, rows) => ({ grid_options: { columns, rows } });
    // carte au départ, changée ailleurs, changée ici, voulue
    const cases = {
      "deux variables": [V("1", "1"), V("1", "B"), V("A", "1"), V("A", "B")],
      "variable ajoutée, l'autre retirée": [V("1"), V("1", "B"), DP("T"), DP("T", { variables: { b: "B" } })],
      "largeur et hauteur": [DP("T", size(6, 2)), DP("T", size(8, 2)), DP("T", size(6, 3)), DP("T", size(8, 3))],
      "pile, une carte chacun": [pile(V("1"), md("m")), pile(V("1"), md("M")), pile(V("A"), md("m")), pile(V("A"), md("M"))],
      "pile, la même carte": [pile(V("1", "1"), md("m")), pile(V("1", "B"), md("m")), pile(V("A", "1"), md("m")), pile(V("A", "B"), md("m"))],
      "pile, une carte ajoutée ailleurs": [pile(V("1"), md("m")), pile(V("1"), md("n"), md("m")), pile(V("A"), md("m")), pile(V("A"), md("n"), md("m"))],
      "pile, une carte ajoutée par chacun": [pile(V("1"), md("m")), pile(V("1"), md("m"), md("b")), pile(md("a"), V("1"), md("m")), pile(md("a"), V("1"), md("m"), md("b"))],
      "pile, une carte retirée ailleurs": [pile(V("1"), md("m"), md("n")), pile(V("1"), md("n")), pile(V("A"), md("m"), md("n")), pile(V("A"), md("n"))],
      "pile, une carte retirée ici": [pile(V("1"), md("m"), md("n")), pile(V("B"), md("m"), md("n")), pile(V("1"), md("n")), pile(V("B"), md("n"))],
      "pile, cartes échangées ici": [pile(V("1"), md("m")), pile(V("B"), md("m")), pile(md("m"), V("1")), pile(md("m"), V("B"))],
      "pile dans une pile": [pile(pile(V("1"), md("m")), md("n")), pile(pile(V("1"), md("M")), md("n")), pile(pile(V("A"), md("m")), md("n")), pile(pile(V("A"), md("M")), md("n"))]
    };
    const seen = await play(mix(PROFILES, Object.keys(cases)), async (profile, id) => {
      const [first, theirs, ours] = cases[id].map(clone);
      const s = server([first, md("z")]);
      const [a, b] = await pages(s, 2, profile);
      const u = await open(a, 0);
      await native(b, (cards) => { cards[0] = theirs; });
      u.dialog.change(ours);
      await u.save();
      await a.closed(1000);
      await s.idle(150);
      return [s.cards("lovelace"), asked(a), asked(b), told(a, b)];
    });
    const want = (id) => [[cases[id.slice(9)][3], md("z")], 1, 0, ""];
    verdict("meme-carte-reunie", "La même carte, ou la même pile, déjà changée par quelqu'un d'autre : OK garde tout ce que chacun a changé", all(seen, want), wrong(seen, want));
  }],
  ["question-puis-retard", async () => {
    // la carte a été changée ou supprimée ailleurs avant : question, OK. Puis l'autre page, qui n'a pas été actualisée,
    // enregistre autre chose ; si elle recommence, le changement est perdu, et un message le dit
    const acts = {
      "changée": [(cards) => { cards[0] = DP("T", { variables: { v: "b" } }); }, [Object.assign(DP("T", { variables: { v: "b" } }), width(4)), "U", "n"]],
      "supprimée": [(cards) => cards.shift(), ["T4", "U", "n"]]
    };
    const seen = await play(mix(PROFILES, Object.keys(acts), [1, 2]), async (profile, act, times) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const [a, b] = await pages(s, 2, profile);
      const u = await open(a, 0);
      await u.change(width(4));
      await native(b, acts[act][0]);
      const late = clone(b.root.lovelace.config);
      await u.save();
      await a.closed(1000);
      await s.idle(60);
      const { cards } = late.views[0].sections[0];
      const saved = [];
      for (let i = 0; i < times; i++) {
        cards[cards.length - 1] = md("mn"[i + 1] || "o");
        s.write("lovelace", late);
        await s.idle(250);
        saved.push(s.cards("lovelace").map((x) => (x.variables ? x : name(x))));
      }
      return [saved[0], saved[1] && saved[1].length, asked(a), told(a)];
    });
    const want = (id) => {
      const [, act, times] = id.split(", ");
      const isLost = times === "2" && act === "changée";
      return [acts[act][1], times === "2" ? 3 : undefined, 1, isLost ? "Cette carte vient d'être de nouveau modifiée ailleurs : vos changements n'y sont plus. Actualisez la page, puis refaites-les si besoin." : ""];
    };
    verdict("question-puis-retard", "Carte changée ou supprimée ailleurs, enregistrée ici après la question, puis effacée par cette autre page en retard : elle est remise, sans deuxième question ; sinon un message le dit", all(seen, want), wrong(seen, want));
  }],
  ["question-sans-fin", async () => {
    // le même réglage changé par chacun, et chacun répond OK : la dernière réponse l'emporte, et tout s'arrête
    const seen = await play(mix(PROFILES, LINKS), async (profile, links) => {
      const s = server([DP("T"), md("m")]);
      const [a, b] = await pages(s, 2, profile);
      const [ua, ub] = [await open(a, 0), await open(b, 0)];
      await ua.change(width(4));
      await ub.change(width(8));
      setLinks(s, links);
      const before = s.calls.length;
      await together(s, 2, () => ua.save(), () => ub.save());
      const loser = { "T4,m": b, "T8,m": a }[names(s)];
      return [!!loser, asked(a) < 2 && asked(b) < 2, s.calls.slice(before).filter((x) => x.type === SAVE.type).length < 10, !!loser && loser.external > 0, told(loser === a ? b : a)];
    });
    const want = () => [true, true, true, true, ""];
    verdict("question-sans-fin", "Le même réglage changé par deux personnes qui répondent toutes deux OK : une question au plus à chacune, l'échange s'arrête, et Home Assistant annonce le changement à celle dont le réglage n'est pas gardé", all(seen, want), wrong(seen, want));
  }],
  ["autre-ajoutee-avant", async () => {
    // une carte du même template ajoutée ailleurs avant celle qui est ouverte, elle-même changée : c'est bien elle qui
    // reçoit le changement d'ici
    const T = (e, extra) => DP("T", Object.assign({ variables: { e } }, extra));
    const cases = {
      "ajoutée avant": [[T("a"), DP("U")], [T("c"), T("a", width(6)), DP("U")], [T("c"), T("b", width(6)), DP("U")]],
      "descendue": [[T("a"), T("z"), DP("U")], [T("z", width(3)), T("a", width(6)), DP("U")], [T("z", width(3)), T("b", width(6)), DP("U")]],
      "changée sur place": [[T("a"), DP("U")], [T("a", width(6)), T("c"), DP("U")], [T("b", width(6)), T("c"), DP("U")]]
    };
    const seen = await play(mix(PROFILES, Object.keys(cases)), async (profile, id) => {
      const [before, there] = cases[id];
      const s = server(clone(before));
      const [a] = await pages(s, 1, profile);
      const u = await open(a, 0);
      await u.change({ variables: { e: "b" } });
      const next = clone(s.dash.get("lovelace").config);
      next.views[0].sections[0].cards = clone(there);
      s.write("lovelace", next);
      await u.save();
      await a.closed(1000);
      await s.idle(150);
      return [s.cards("lovelace"), asked(a), told(a)];
    });
    const want = (id) => [cases[id.slice(9)][2], 1, ""];
    verdict("autre-ajoutee-avant", "Carte changée ailleurs, où une autre du même template a été ajoutée avant elle : OK change celle qui était ouverte, pas l'autre", all(seen, want), wrong(seen, want));
  }],
  ["carte-et-renommage", async () => {
    const seen = await play(mix(LINKS, [0, 20, 60, 100, 160]), async (links, delay) => {
      const s = server([DP("T"), DP("U"), DP("U")]);
      const [a, b] = await pages(s, 2, "2026.12");
      const ua = await open(a, 0);
      const ub = await open(b, 0);
      await ub.change(width(4));
      setLinks(s, links);
      await together(s, delay, () => ua.renameTemplate("U", "U2"), () => ub.save());
      return [names(s), asked(b), told(a, b)];
    });
    const want = () => ["T4,U2,U2", 0, ""];
    verdict("carte-et-renommage", "Un template renommé pendant qu'une carte s'enregistre ailleurs : toutes ses cartes ont suivi, l'autre est enregistrée", all(seen, want), wrong(seen, want));
  }],
  ["carte-et-template-1.x", async () => {
    // T va dans le stockage système et quitte le dashboard
    const seen = await play(mix(LINKS, [0, 20, 60, 100, 160]), async (links, delay) => {
      const s = server([DP("T"), DP("U"), md("m")], "1.x");
      const [a, b] = await pages(s, 2, "2026.12");
      const ua = await open(a, 0);
      const ub = await open(b, 1);
      await ub.change(width(8));
      setLinks(s, links);
      await together(s, delay, () => ua.duplicate(1), () => ub.save());
      return [names(s), own(s), s.templates().T.card.cards.length, asked(a, b), told(a, b)];
    });
    const want = () => ["T,U8,m", "U", 3, 0, ""];
    verdict("carte-et-template-1.x", "Un template 1.x modifié pendant qu'une carte s'enregistre ailleurs : l'ancienne version ne revient pas dans le dashboard", all(seen, want), wrong(seen, want));
  }],
  ["retiree-ensuite", async () => {
    // l'utilisateur continue pendant qu'une autre page enregistre : ce qu'il fait l'emporte
    const acts = {
      "supprimée": (c) => {
        const next = clone(c.root.lovelace.config);
        next.views[0].sections[0].cards = next.views[0].sections[0].cards.filter((x) => !x.grid_options);
        return c.root.lovelace.saveConfig(next);
      },
      "annulée (↶)": (c) => c.undo()
    };
    const seen = await play(mix(PROFILES, ["existante", "nouvelle"], Object.keys(acts)), async (profile, kind, act) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const [a, b] = await pages(s, 2, profile);
      const ua = await open(a, kind === "existante" ? 0 : DP("T"));
      const ub = await open(b, 1);
      await ua.change(width(4));
      await ub.change(width(8));
      await ua.save();
      await acts[act](a);
      await ub.save();
      await s.idle(250);
      return [names(s), asked(a, b), told(a, b)];
    });
    const want = (id) => [/existante, supprimée/.test(id) ? "U8,m" : "T,U8,m", 0, ""];
    verdict("retiree-ensuite", "Carte enregistrée, puis supprimée ou annulée, avant un enregistrement fait ailleurs : elle ne revient pas", all(seen, want), wrong(seen, want));
  }],
  ["retiree-ailleurs", async () => {
    // une autre page, qui a la carte, l'enlève aussitôt : elle ne revient pas. Une page en retard aurait un autre
    // changement à enregistrer ; elle peut aussi l'annuler avant que celle-ci ait relu le dashboard
    const seen = await play(mix(PROFILES, ["nouvelle", "existante"], ["supprimée", "remise comme avant", "effacée, par un changement annulé"]), async (profile, kind, act) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const [a] = await pages(s, 1, profile);
      const ua = await open(a, kind === "existante" ? 0 : DP("T"));
      const before = clone(s.dash.get("lovelace").config);
      await ua.change(width(4));
      await ua.save();
      a.answers.push(false); // l'ajouter de nouveau ?
      const after = clone(s.dash.get("lovelace").config);
      const { cards } = after.views[0].sections[0];
      cards.splice(cards.findIndex((x) => x.grid_options), 1);
      if (/annulé$/.test(act)) s.write("lovelace", { views: [Object.assign({}, before.views[0], { title: "Ailleurs" })] });
      s.write("lovelace", act === "supprimée" ? after : before);
      await s.idle(250);
      return [names(s), asked(a)];
    });
    // une carte qui existait déjà, supprimée : la question est posée
    const want = (id) => {
      if (/annulé$/.test(id)) return [/existante/.test(id) ? "T4,U,m" : "T,U,m,T4", 0];
      return /existante, supprimée/.test(id) ? ["U,m", 1] : ["T,U,m", 0];
    };
    verdict("retiree-ailleurs", "Carte enregistrée, puis enlevée aussitôt dans un autre onglet : elle ne revient pas toute seule", all(seen, want), wrong(seen, want));
  }],
  ["section-supprimee", async () => {
    // une section du même genre, ajoutée boîte ouverte ou ensuite, n'est pas la sienne
    const title = (heading) => ({ type: "heading", heading });
    const seen = await play(mix(PROFILES, ["nouvelle", "existante"], ["boîte ouverte", "ensuite"]), async (profile, kind, when) => {
      const s = server([title("A"), DP("T"), DP("U")]);
      const write = (act) => s.write("lovelace", { views: s.dash.get("lovelace").config.views.map((v) => Object.assign({}, v, { sections: act(v.sections) })) });
      const add = () => write((list) => [{ type: "grid", cards: [title("S"), DP("T")] }].concat(list));
      const [a] = await pages(s, 1, profile);
      const ua = await open(a, kind === "existante" ? 1 : DP("T"));
      await ua.change(width(4));
      if (when === "boîte ouverte") add();
      await ua.save();
      await s.idle();
      if (when === "ensuite") add();
      await s.idle();
      const saved = inSections(s.dash.get("lovelace").config);
      write((list) => list.filter((x) => x.cards[0].heading !== "A"));
      await s.idle(250);
      return [saved, inSections(s.dash.get("lovelace").config), asked(a), a.toasts.length, /n'est plus dans le dashboard/.test(told(a))];
    });
    const want = (id) => ["heading,T|heading," + (/existante/.test(id) ? "T4,U" : "T,U,T4"), "heading,T", 0, 1, true];
    verdict("section-supprimee", "Carte enregistrée, puis sa section supprimée aussitôt dans un autre onglet : elle ne va pas dans une autre section, un message le dit", all(seen, want), wrong(seen, want));
  }],
  ["reouverte-ensuite", async () => {
    const seen = await play(mix(PROFILES, ["existante", "nouvelle"], ["rapide/lente", "lente/rapide"], [0, 40]), async (profile, kind, links, delay) => {
      const s = server([DP("U"), DP("T"), md("m")]);
      const [a, b] = await pages(s, 2, profile);
      const ua = await open(a, kind === "existante" ? 1 : DP("T"));
      const ub = await open(b, 0);
      await ua.change(width(4));
      await ub.change(width(8));
      await ua.save();
      const again = await new User(a, at(kind === "existante" ? 1 : 3)).open();
      await again.change({ grid_options: { columns: 6 } });
      setLinks(s, links);
      await together(s, delay, () => again.save(), () => ub.save());
      return [names(s), asked(a, b), told(a, b)];
    });
    const want = (id) => [/existante/.test(id) ? "U8,T6,m" : "U8,T,m,T6", 0, ""];
    verdict("reouverte-ensuite", "Carte enregistrée deux fois de suite, avec un enregistrement fait ailleurs : la deuxième version reste, sans question", all(seen, want), wrong(seen, want));
  }],
  ["refusee-ensuite", async () => {
    // une deuxième version est refusée : la première est toujours celle du dashboard
    const seen = await play(mix(PROFILES, ["existante", "nouvelle"]), async (profile, kind) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const [a] = await pages(s, 1, profile);
      const [before] = clone(s.dash.get("lovelace").config).views;
      const first = await open(a, kind === "existante" ? 0 : DP("T"));
      await first.change(width(4));
      await first.save();
      const again = await open(a, kind === "existante" ? 0 : 3);
      await again.change(width(6));
      s.fail({ type: SAVE.type, error: { code: "error", message: "refus" } });
      await again.save();
      const refused = told(a);
      await again.cancel();
      await a.closed(1000);
      s.write("lovelace", { views: [Object.assign(before, { title: "Ailleurs" })] });
      await s.idle(250);
      return [refused, names(s), s.dash.get("lovelace").config.views[0].title, asked(a)];
    });
    const want = (id) => ["refus", /existante/.test(id) ? "T4,U,m" : "T,U,m,T4", "Ailleurs", 0];
    verdict("refusee-ensuite", "Carte enregistrée, puis une deuxième version refusée : la première est encore remise si une autre page l'efface", all(seen, want), wrong(seen, want));
  }],
  ["deux-fois-puis-ailleurs", async () => {
    // la page de l'autre date d'avant les deux enregistrements : elle ramène la carte telle qu'elle était au début
    const acts = { "ajoute": [(cards) => cards.push(md("n")), "a,T6,U,m,n"], "supprime la première": [(cards) => cards.shift(), "T6,U,m"], "déplace": [(cards) => cards.push(cards.splice(1, 1)[0]), "a,U,m,T6"] };
    const seen = await play(mix(PROFILES, Object.keys(acts), ["fermée", "rouverte"], ["Home Assistant", "une extension"]), async (profile, act, state, by) => {
      const s = server([md("a"), DP("T"), DP("U"), md("m")]);
      const [a, b] = await pages(s, 2, profile);
      for (const columns of [4, 6]) {
        const u = new User(a, at(1));
        if (columns === 4 && by === "une extension") {
          // elle donne à la boîte une copie de la carte, et l'enregistre à sa place
          a.showCard(at(1), { cardConfig: DP("T"), saveCardConfig: (card) => native(a, (cards) => { cards[1] = card; }) });
          await u.other(null);
        } else await u.open();
        await u.change(width(columns));
        await u.save();
      }
      if (state === "rouverte") await open(a, 1);
      await native(b, acts[act][0]);
      await s.idle(250);
      return [names(s), asked(a), told(a)];
    });
    const want = (id) => [acts[id.split(", ")[1]][1], 0, ""];
    verdict("deux-fois-puis-ailleurs", "Carte enregistrée deux fois, puis effacée par une page en retard : la deuxième version est remise à sa place, sans question ni doublon", all(seen, want), wrong(seen, want));
  }],
  ["deux-fois-puis-changee", async () => {
    // même page en retard, mais elle change aussi cette carte : question, puis tout y est, le premier enregistrement compris
    const V = (variables) => DP("T", Object.assign({ variables }, width(6)));
    const cases = {
      "autre réglage": [{ b: "B" }, V({ a: "A", b: "B" })],
      "réglage du premier": [{ a: "B" }, V({ a: "B" })]
    };
    const seen = await play(mix(PROFILES, Object.keys(cases)), async (profile, id) => {
      const s = server([DP("T"), DP("U")]);
      const [a, b] = await pages(s, 2, profile);
      const late = clone(b.root.lovelace.config);
      for (const settings of [{ variables: { a: "A" } }, width(6)]) {
        const u = await open(a, 0);
        await u.change(settings);
        await u.save();
        await a.closed(1000);
      }
      late.views[0].sections[0].cards[0].variables = cases[id][0];
      s.write("lovelace", late);
      await s.idle(250);
      return [s.cards("lovelace")[0], asked(a), told(a)];
    });
    const want = (id) => [cases[id.slice(9)][1], 1, ""];
    verdict("deux-fois-puis-changee", "Carte enregistrée deux fois, puis changée par une page qui date d'avant : après la question, les deux enregistrements et ce changement y sont", all(seen, want), wrong(seen, want));
  }],
  ["coupure-ensuite", async () => {
    // connexion coupée juste après l'enregistrement : une autre page efface la carte pendant ce temps. « longue » : plus
    // longtemps que la surveillance (cinq secondes)
    const seen = await play(mix(PROFILES, ["existante", "nouvelle"], ["courte", "longue"]), async (profile, kind, length) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const a = await client(s, { profile, real: true });
      const before = clone(s.dash.get("lovelace").config);
      const u = await open(a, kind === "existante" ? 0 : DP("T"));
      await u.change(width(4));
      await u.save();
      a.link.cut(length === "longue" ? 6000 : 300);
      await wait(60);
      s.write("lovelace", { views: [Object.assign(before.views[0], { title: "Ailleurs" })] });
      await until(() => a.conn.connected && /4/.test(names(s)), 14000);
      await s.idle(250);
      const seenNow = [names(s), s.dash.get("lovelace").config.views[0].title, asked(a), told(a)];
      a.conn.close();
      return seenNow;
    });
    const want = (id) => [/existante/.test(id) ? "T4,U,m" : "T,U,m,T4", "Ailleurs", 0, ""];
    verdict("coupure-ensuite", "Carte enregistrée, puis effacée par une autre page pendant une coupure de connexion : elle est remise quand la connexion revient", all(seen, want), wrong(seen, want));
  }],
  ["renommer-deux-fois", async () => {
    // une fois avant de rouvrir la carte, une fois sa boîte ouverte
    const seen = await play(mix(PROFILES, ["existante", "nouvelle"], ["depuis cette carte", "depuis une autre"]), async (profile, kind, from) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const [a] = await pages(s, 1, profile);
      const at4 = kind === "existante" ? 0 : 3;
      const first = await open(a, kind === "existante" ? 0 : DP("T"));
      await first.change(width(4));
      await first.save();
      await a.closed(1000);
      const by = await open(a, from === "depuis cette carte" ? at4 : 1);
      await by.renameTemplate("T", "T2");
      await by.cancel();
      await a.closed(1000);
      const again = await open(a, at4);
      await again.renameTemplate("T2", "T3");
      await again.change(width(6));
      await again.save();
      await s.idle(250);
      return [names(s), asked(a) - 2, told(a), a.root._undoRedoController._undoStack.length];
    });
    const want = (id) => [/existante/.test(id) ? "T36,U,m" : "T3,U,m,T36", 0, "", 2];
    verdict("renommer-deux-fois", "Carte enregistrée, son template renommé deux fois, puis carte enregistrée de nouveau : le dernier changement est gardé, sans question", all(seen, want), wrong(seen, want));
  }],
  ["renommer-ensuite", async () => {
    // la carte enregistrée est encore surveillée quand son template change de nom : seul, ou avec une nouvelle variable
    const acts = {
      "ici": (u) => u.renameTemplate("T", "T2"),
      "ailleurs": (u) => u.renameTemplate("T", "T2"),
      "ailleurs, et modifié": async (u) => {
        await u.manage();
        await u.unfold("T");
        const select = u.row("T").querySelector("select.text");
        u.type(select, [...select.options].find((x) => /content/.test(x.textContent)).value);
        await u.rename("T", "T2");
      }
    };
    const seen = await play(mix(PROFILES, ["existante", "nouvelle", "changée ailleurs"], Object.keys(acts), ["rapide/lente", "lente/rapide"]), async (profile, kind, where, links) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const [a, b] = await pages(s, 2, profile);
      const ua = await open(a, kind === "nouvelle" ? DP("T") : 0);
      if (kind === "changée ailleurs") await native(b, (cards) => Object.assign(cards[0], { variables: { v: "b" } }));
      await ua.change(width(4));
      setLinks(s, links);
      await ua.save();
      await a.closed(1000);
      const by = await open(where === "ici" ? a : b, 1);
      const before = s.calls.length;
      await acts[where](by);
      await s.idle(250);
      const isBack = s.calls.slice(before).some((x) => x.type === SAVE.type && x.config.views[0].sections[0].cards.map(name).some((n) => /^T4?$/.test(n)));
      return [names(s), page(where === "ici" ? a : b), isBack, asked(a, b) - 1, told(a, b), Object.keys(s.templates()).join()];
    });
    const want = (id) => {
      const cards = /nouvelle/.test(id) ? "T2,U,m,T24" : "T24,U,m";
      return [cards, cards, false, /changée/.test(id) ? 1 : 0, "", "U,T2"];
    };
    verdict("renommer-ensuite", "Carte enregistrée, puis son template renommé aussitôt, ici ou ailleurs : l'ancien nom n'est jamais réécrit, et rien d'autre n'est demandé", all(seen, want), wrong(seen, want));
  }],
  ["annuler-ensuite", async () => {
    // ↶ retire la carte, pas ce que l'autre a fait
    const seen = await play(mix(PROFILES, ["existante", "nouvelle"], ["rapide/lente", "lente/rapide"]), async (profile, kind, links) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const [a, b] = await pages(s, 2, profile);
      const ua = await open(a, kind === "existante" ? 0 : DP("T"));
      const ub = await open(b, 1);
      await ua.change(width(4));
      await ub.change(width(8));
      setLinks(s, links);
      await together(s, 20, () => ua.save(), () => ub.save());
      const shown = page(a);
      await a.undo();
      await s.idle(250);
      return [names(s), /T4/.test(shown), told(a, b)];
    });
    const want = () => ["T,U8,m", true, ""];
    verdict("annuler-ensuite", "Puis ↶ : il retire la carte, pas ce que l'autre personne a fait", all(seen, want), wrong(seen, want));
  }]
]);
