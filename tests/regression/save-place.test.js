"use strict";
// Enregistrer une carte la met à sa place dans le dashboard tel qu'il est à ce moment-là : cartes
// ajoutées ou supprimées entre-temps, réponse perdue, deux enregistrements à la suite, dashboard quitté
// puis rouvert, autre onglet, très grand dashboard. Rien d'autre ne change.
const { Server, client, User, run, verdict, allowError, DP, CARD0, CARD1, clone, md, tpl, grid, view, lib, shows, until, wait, mix, play, all, wrong } = require("../simulated");
const { SAVE, VERSIONS, KINDS, PLACES, at, width, name, names, own, inSections, server, open, change, changed, saveAndLeave, leaveShown, secondCard, native, page } = require("../simulated/saving");

const OWN = "declutter_plus_templates";
// questions : garder sa version, mais ne pas ajouter de nouveau une carte disparue
const keepOnly = (c) => { c.w.confirm = (text) => !/ajouter de nouveau/.test(text); };

run("Une carte s'enregistre à sa place", [
  ["grand-dashboard", async () => {
    // plus de 20 000 valeurs avant la vue de la carte
    const tile = (i) => ({ type: "tile", entity: "light.piece_" + i, name: "Lampe " + i, icon: "mdi:lightbulb", color: "amber", vertical: false, hide_state: false, tap_action: { action: "toggle" }, hold_action: { action: "more-info" }, features: [{ type: "light-brightness" }], grid_options: { columns: 6, rows: 1 } });
    const views = Array.from({ length: 28 }, (_v, v) => view(Array.from({ length: 42 }, (_i, i) => tile(v * 42 + i))));
    const list = ["views", 28, "sections", 0, "cards"];
    const seen = await play(mix(VERSIONS, KINDS, PLACES), async (profile, kind, place) => {
      const s = server([], place);
      const { config } = s.dash.get("lovelace");
      config.views = clone(views).concat([view([DP("T"), DP("U")])]);
      const c = await client(s, { profile });
      const u = new User(c, list.concat(0));
      if (kind === "existante") await u.open();
      else {
        (await c.openPicker(list)).pick(DP("T"));
        await u.other(null);
      }
      await change(u, place);
      await u.change(width(4));
      await u.save();
      const saved = s.dash.get("lovelace").config;
      return [saved.views[28].sections[0].cards.map(name).join(), own(s), saved.views.length, c.toasts.length];
    });
    verdict("grand-dashboard", "Très grand dashboard : un template renommé ou modifié dans la boîte le reste quand la carte s'enregistre",
      all(seen, (id) => [changed(/nouvelle/.test(id) ? "T,U,T4" : "T4,U", id.slice(-3)), /1.x/.test(id) ? "U" : "", 29, 0]), seen);
  }],
  ["reponse-perdue", async () => {
    // enregistrée par Home Assistant, réponse perdue ; Enregistrer de nouveau, page relue ou non
    const seen = await play(mix(VERSIONS, KINDS, ["page relue", "pas encore relue"], PLACES), async (profile, kind, reload, place) => {
      const s = server([DP("T"), DP("U")], place);
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 0 : DP("T"));
      await change(u, place);
      await u.change(width(4));
      s.lose(SAVE);
      await u.save();
      if (reload === "page relue") s.online();
      await s.idle();
      const told = c.toasts.map((x) => /^Connexion coupée/.test(x)).join() === "true" && !!u.dialog._params;
      await u.change(width(5));
      await u.save();
      return [names(s), own(s), told, c.toasts.length];
    });
    verdict("reponse-perdue", "Réponse perdue en enregistrant la carte (un message le dit), puis Enregistrer de nouveau : la carte y est une seule fois, et le template renommé ou modifié le reste",
      all(seen, (id) => [changed(/nouvelle/.test(id) ? "T,U,T5" : "T5,U", id.slice(-3)), /1.x/.test(id) ? "U" : "", true, 1]), seen);
  }],
  ["trois-essais", async () => {
    const s = server([DP("T"), DP("U")]);
    const c = await client(s);
    const u = await open(c, DP("U"));
    await u.change(width(6));
    s.lose(SAVE);
    await u.save(); // enregistrée, réponse perdue
    s.online();
    await u.change(width(9));
    s.fail(SAVE);
    await u.save(); // refusée
    await u.renameTemplate("T", "T2");
    await u.change(width(12));
    await u.save();
    verdict("trois-essais", "Nouvelle carte, enregistrée au troisième essai après une réponse perdue et un refus : elle n'est ajoutée qu'une fois", names(s) === "T2,U,U12", { cartes: names(s), messages: c.toasts });
  }],
  ["nouvel-essai", async () => {
    // premier essai perdu ou refusé, puis le template ou le dashboard change avant le deuxième
    const acts = {
      "template renommé": [(u) => u.renameTemplate("T", "T2"), (x) => x.replace(/T/g, "T2")],
      "template modifié": [(u) => u.duplicate(1), (x) => x],
      "carte ajoutée ailleurs": [(_u, s) => s.cards("lovelace").unshift(md("n")), (x) => "n," + x],
      "section ajoutée ailleurs": [(_u, s) => s.dash.get("lovelace").config.views[0].sections.unshift({ type: "grid", cards: [md("n")] }), (x) => "n|" + x]
    };
    const seen = await play(mix(VERSIONS, KINDS.concat("dupliquée"), ["perdu", "refusé"], PLACES, Object.keys(acts)), async (profile, kind, first, place, act) => {
      const s = server([DP("T"), DP("T"), md("m")], place);
      const c = await client(s, { profile });
      const u = new User(c, CARD1);
      if (kind === "existante") await u.open();
      else if (kind === "nouvelle") await u.newCard(DP("T"));
      else {
        c.duplicateCard(CARD0);
        await u.other(null);
      }
      await u.change(width(4));
      s[first === "perdu" ? "lose" : "fail"](SAVE);
      await u.save();
      const told = c.toasts.splice(0).length === 1 && !!u.dialog._params;
      if (first === "perdu") s.online();
      await s.idle();
      await acts[act][0](u, s);
      await u.save();
      return [inSections(s.dash.get("lovelace").config), told, c.toasts.length, !u.dialog._params];
    });
    verdict("nouvel-essai", "Enregistrement perdu ou refusé (un message le dit), puis le template ou le dashboard change, puis Enregistrer de nouveau : la carte y est une seule fois, à sa place",
      all(seen, (id) => [acts[id.split(", ")[4]][1](/existante/.test(id) ? "T,T4,m" : "T,T,m,T4"), true, 0, true]), seen);
  }],
  ["nom-repris", async () => {
    // C renommé en N, puis B en C : la carte qui s'appelle C n'est plus la même
    const next = { B: "C", C: "N" };
    const cases = mix(VERSIONS, KINDS.concat("dupliquée"), PLACES, ["C,B", "B,C"], [0, 1], ["aussitôt", "après un refus", "rouverte"]);
    const isUseful = ([, kind, place, , , when]) => when === "aussitôt" || (place === "système" && (kind === "existante" || when !== "rouverte"));
    const seen = await play(cases.filter(isUseful), async (profile, kind, place, cards, index, when) => {
      const templates = { B: grid("b", "b bis"), C: grid("c", "c bis") };
      const s = new Server({ system: lib(place === "1.x" ? { Z: tpl("z") } : templates) });
      s.users.u1 = { declutter_plus_prefs: { skip_decluttering_import: true } };
      s.addDashboard("lovelace", Object.assign({ views: [view(cards.split(",").map((x) => DP(x)))] }, place === "1.x" ? { [OWN]: templates } : {}));
      const c = await client(s, { profile });
      const u = new User(c, at(index));
      if (kind === "existante") await u.open();
      else if (kind === "nouvelle") await u.newCard(DP(cards.split(",")[index]));
      else {
        c.duplicateCard(at(index));
        await u.other(null);
      }
      await u.renameTemplate("C", "N");
      if (when === "après un refus") {
        await u.change(width(3));
        s.fail(SAVE);
        await u.save();
        c.toasts.splice(0);
      }
      await u.renameTemplate("B", "C");
      if (when === "rouverte") {
        await u.cancel();
        await u.open();
      }
      await u.change(width(4));
      await u.save();
      return [names(s), page(c), c.toasts.length];
    });
    verdict("nom-repris", "Template renommé, puis un autre qui prend son ancien nom : la carte ouverte est enregistrée à sa place, et les autres affichent la même chose qu'avant", all(seen, (id) => {
      const [, kind, , ...rest] = id.split(", ");
      const list = rest[0].split(",").map((x) => next[x]);
      const index = Number(rest[1]);
      if (kind === "existante") list[index] += "4";
      else list.push(list[index] + "4");
      return [list.join(), list.join(), 0];
    }), seen);
  }],
  ["deux-attentes", async () => {
    // connexion lente : la première carte attend encore son template quand la deuxième s'enregistre
    const seen = await play(mix(VERSIONS, KINDS, KINDS, PLACES), async (profile, first, second, place) => {
      const s = server([DP("T"), DP("U")], place);
      const c = await client(s, { profile });
      const u = await open(c, first === "existante" ? 0 : DP("T"));
      await u.change(width(4));
      s.latency = () => 50;
      const { saving } = await saveAndLeave(u);
      if (second === "existante") c.showCard(CARD1);
      else (await c.openPicker()).pick(DP("U"));
      await secondCard(u);
      const waiting = !/4/.test(names(s));
      await u.dialog.save();
      await saving;
      await s.idle(250);
      return [names(s), waiting, c.toasts.length];
    });
    verdict("deux-attentes", "Deux cartes enregistrées l'une juste après l'autre, connexion lente : les deux y sont", all(seen, (id) => {
      const [, first, second] = id.split(", ");
      const added = [first === "nouvelle" && "T4", second === "nouvelle" && "U8"].filter(Boolean);
      return [[first === "existante" ? "T4" : "T", second === "existante" ? "U8" : "U"].concat(added).join(), true, 0];
    }), seen);
  }],
  ["pendant-l-attente", async () => {
    // la boîte est fermée, l'enregistrement attend encore le template ; l'utilisateur continue avec HA
    const acts = {
      "supprime la première": [(cards) => cards.shift(), "T4,U,m", "T,U,m,T4"],
      "ajoute au début": [(cards) => cards.unshift(md("n")), "n,m0,T4,U,m", "n,m0,T,U,m,T4"],
      "ajoute à la fin": [(cards) => cards.push(md("n")), "m0,T4,U,m,n", "m0,T,U,m,n,T4"],
      "déplace la carte": [(cards) => cards.push(cards.splice(1, 1)[0]), "m0,U,m,T4", "m0,U,m,T,T4"]
    };
    const seen = await play(mix(VERSIONS, KINDS, PLACES, Object.keys(acts)), async (profile, kind, place, act) => {
      const s = server([md("m0"), DP("T"), DP("U"), md("m")], place);
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 1 : DP("T"));
      await u.change(width(4));
      s.latency = () => 40;
      const { saving } = await saveAndLeave(u);
      await native(c, acts[act][0]);
      await saving;
      await s.idle(200);
      return [names(s), c.toasts.length];
    });
    verdict("pendant-l-attente", "Dashboard modifié avec Home Assistant pendant qu'une carte s'enregistre : elle garde sa place, les autres ne changent pas",
      all(seen, (id) => [acts[id.split(", ")[3]][/existante/.test(id) ? 1 : 2], 0]), seen);
  }],
  ["deja-montree", async () => {
    // la page montre déjà la carte : ce que l'utilisateur change avec HA part avec elle. Sauf s'il a quitté
    // puis rouvert le dashboard : HA l'a relu, sans elle (il garde en mémoire celui par défaut)
    const acts = {
      "supprime la première": [(cards) => cards.shift(), "T4,U,m", "T,U,m,T4", "T,U,m,T4"],
      "ajoute au début": [(cards) => cards.unshift(md("n")), "n,m0,T4,U,m", "n,m0,T,U,m,T4", "n,m0,T,U,m,T4"],
      "ajoute à la fin": [(cards) => cards.push(md("n")), "m0,T4,U,m,n", "m0,T,U,m,T4,n", "m0,T,U,m,n,T4"],
      "déplace la carte": [(cards) => cards.push(cards.splice(1, 1)[0]), "m0,U,m,T4", "m0,U,m,T4,T", "m0,U,m,T,T4"]
    };
    const seen = await play(mix(VERSIONS, ["lovelace", "mon-dash"], KINDS, ["reste", "revient"], Object.keys(acts)), async (profile, path, kind, where, act) => {
      const s = server([md("m0"), DP("T"), DP("U"), md("m")]);
      s.addDashboard("mon-dash", s.dash.get("lovelace").config).addDashboard("ailleurs", { views: [view([md("ailleurs")])] });
      const c = await client(s, { profile, urlPath: path });
      const u = await open(c, kind === "existante" ? 1 : DP("T"));
      await u.change(width(4));
      const { saving } = await leaveShown(u, s);
      if (where === "revient") {
        await c.go("ailleurs");
        await c.go(path);
        await wait(60);
      }
      await native(c, acts[act][0]);
      await saving;
      await s.idle(200);
      return [names(s, path), page(c), c.toasts.length];
    });
    verdict("deja-montree", "Dashboard modifié avec Home Assistant alors que la page montre déjà la carte en cours d'enregistrement : la carte y est une seule fois, et rien d'autre ne change", all(seen, (id) => {
      const [, path, kind, where, act] = id.split(", ");
      const want = acts[act][kind === "existante" ? 1 : where === "revient" && path !== "lovelace" ? 3 : 2];
      return [want, want, 0];
    }), seen);
  }],
  ["version-montree", async () => {
    // HA met une nouvelle carte dans le dashboard de l'ouverture du sélecteur (2026.10 et avant), et une carte
    // existante là où elle était : ce que la page montre pendant l'attente, le geste suivant l'enregistre
    const relu = async (c, s, index) => {
      const u = await open(c, 1);
      s.cards("lovelace").splice(index, 1);
      s.online();
      await s.idle();
      await u.change(width(8));
    };
    const cases = {
      "autre carte enregistrée entre-temps": [async (c, s) => {
        const u = await open(c, 0);
        await u.change(width(4));
        s.latency = () => 40;
        await saveAndLeave(u);
        (await c.openPicker()).pick(DP("U"));
        await secondCard(u);
        await until(() => /4/.test(names(s)), 2000);
        await s.idle(60);
      }, "T4,U,m,U8,n", 0],
      "dashboard relu, première carte supprimée": [(c, s) => relu(c, s, 0), "U8,m,n", 0],
      "dashboard relu, carte supprimée": [(c, s) => relu(c, s, 1), "T,m,n", 1]
    };
    const seen = await play(mix(VERSIONS, Object.keys(cases)), async (profile, id) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const c = await client(s, { profile });
      await cases[id][0](c, s);
      const { saving } = await leaveShown(new User(c), s, /8/);
      const shown = page(c);
      await native(c, (cards) => cards.push(md("n")));
      await saving;
      await s.idle(200);
      return [names(s), page(c), shown + ",n", c.toasts.length];
    });
    verdict("version-montree", "Carte en cours d'enregistrement : la page la montre à sa place dans le dashboard actuel, et ce que l'utilisateur change ensuite n'efface rien", all(seen, (id) => {
      const [, want, told] = cases[id.split(/, (.*)/)[1]];
      return [want, want, want, told];
    }), seen);
  }],
  ["refus-tardif", async () => {
    // refusée après d'autres changements, déjà enregistrés : HA remet alors la page comme elle était avant la
    // carte, et le geste suivant les effacerait
    const cases = {
      "refus du serveur": [async (c, s) => { await native(c, (cards) => cards.push(md("n"))); s.fail(SAVE); }, { existante: "T4,U,n", nouvelle: "T,U,T4,n" }, 1],
      "deux cartes refusées": [async (c, s, go) => {
        c.showCard(CARD1);
        const u = new User(c, CARD1);
        await secondCard(u);
        s.fail(Object.assign({ times: 2 }, SAVE));
        const saving = u.dialog.save();
        go();
        await saving;
        await u.cancel();
      }, { existante: "T,U", nouvelle: "T,U" }, 2]
    };
    const seen = await play(mix(VERSIONS, KINDS, Object.keys(cases)), async (profile, kind, id) => {
      const s = server([DP("T"), DP("U")]);
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 0 : DP("T"));
      await u.change(width(4));
      const { saving, go } = await leaveShown(u, s);
      await cases[id][0](c, s, go);
      await saving;
      await s.idle(200);
      const shown = page(c);
      const told = c.toasts.length;
      await native(c, (cards) => cards.push(md("z")));
      await s.idle();
      return [names(s), shown, told];
    });
    verdict("refus-tardif", "Enregistrement refusé après d'autres changements : la page montre ce que le serveur a, et le geste suivant n'efface rien", all(seen, (id) => {
      const [, kind, what] = id.split(", ");
      const [, want, told] = cases[what];
      return [want[kind] + ",z", want[kind], told];
    }), seen);
  }],
  ["annonce-apres-refus", async () => {
    // Home Assistant ignore l'annonce de son propre enregistrement ; refusé ici, il n'est jamais parti
    const seen = await play(mix(VERSIONS, ["carte supprimée", "vue disparue"]), async (profile, what) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const c = await client(s, { profile });
      const u = new User(c, CARD1);
      if (what === "carte supprimée") {
        await u.open();
        s.cards("lovelace").splice(1, 1);
        c.answers.push(false); // l'ajouter de nouveau ?
      } else {
        s.dash.get("lovelace").config.views.push(view([DP("T")]));
        s.online();
        await s.idle();
        c.showHeader(DP("T"), 1);
        await u.other(null);
        s.dash.get("lovelace").config.views.pop();
        s.online();
        await s.idle();
      }
      await u.change(width(4));
      allowError(/Cannot edit missing item|n'est plus dans le dashboard/); // en-tête : HA n'attend pas la réponse
      await u.save();
      await u.cancel();
      const told = c.toasts.length;
      s.write("lovelace", { views: [view([md("ailleurs")])] });
      return [told, c.external || 0];
    });
    verdict("annonce-apres-refus", "Carte refusée, car elle n'est plus dans le dashboard : le changement suivant fait ailleurs est annoncé", all(seen, () => [1, 1]), seen);
  }],
  ["annonce-pour-rien", async () => {
    // l'annonce de l'autre geste arrive avant l'enregistrement de la carte, dont HA doit encore ignorer la sienne
    const seen = await play(mix(["2026.6"].concat(VERSIONS), KINDS), async (profile, kind) => {
      const s = server([md("m"), DP("T"), DP("U")]);
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 1 : DP("T"));
      await u.change(width(4));
      const { saving } = await leaveShown(u, s);
      await native(c, (cards) => cards.push(cards.shift()));
      await saving;
      await s.idle(300);
      return [names(s).split(",").sort().join(), page(c) === names(s), c.external || 0, c.toasts.length];
    });
    verdict("annonce-pour-rien", "Autre geste fait ici pendant qu'une carte s'enregistre : les deux sont gardés, sans annoncer un changement fait ailleurs", all(seen, (id) => [/existante/.test(id) ? "T4,U,m" : "T,T4,U,m", true, 0, 0]), seen);
  }],
  ["annuler-ensuite", async () => {
    // ↶ de Home Assistant après l'enregistrement d'une carte. Il normalise les anciennes formes d'un dashboard :
    // la page ne doit pas les prendre pour un changement
    const forms = {
      "actuelle": (x) => x,
      "badges en texte": (x) => Object.assign(x, { badges: ["light.a", { entity: "light.b" }, null] }),
      "éléments vides": (x, profile) => {
        x.sections[0].cards.push(null);
        if (profile === "2026.12") x.sections.push(null); // avant, Home Assistant n'affiche pas ce dashboard
        return x;
      },
      "titre d'une stratégie": (x) => { x.sections.push({ strategy: { type: "common-controls" }, title: "Titre" }); return x; },
      "sections imbriquées": (x) => { x.sections.push({ type: "grid", sections: [{ type: "grid", title: "Dedans", cards: [md("d")] }] }); return x; }
    };
    const seen = await play(mix(["2026.6"].concat(VERSIONS), Object.keys(forms), KINDS), async (profile, form, kind) => {
      const s = server([]);
      s.dash.get("lovelace").config.views = [forms[form](view([DP("T"), DP("U")]), profile)];
      const c = await client(s, { profile });
      const before = JSON.stringify(c.root.lovelace.config);
      const u = await open(c, kind === "existante" ? 0 : DP("T"));
      await u.change(width(4));
      await u.save();
      await c.closed(1000);
      const saved = /T4/.test(names(s));
      await c.undo();
      await s.idle();
      const stray = s.dash.get("lovelace").config.views[0].sections.some((x) => x && x.strategy && x.cards);
      return [saved, /T4/.test(names(s)), JSON.stringify(c.root.lovelace.config) === before, stray, c.toasts.length];
    });
    verdict("annuler-ensuite", "Carte enregistrée, puis ↶ de Home Assistant : une seule pression la retire, même sur un dashboard écrit à l'ancienne", all(seen, () => [true, false, true, false, 0]), seen);
  }],
  ["annuler-aussitot", async () => {
    // ↶ avant la réponse du serveur : la page montre de nouveau la version que le serveur avait
    const seen = await play(mix(VERSIONS, KINDS), async (profile, kind) => {
      const s = server([DP("T"), DP("U")]);
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 0 : DP("T"));
      await u.change(width(4));
      s.latency = (message) => (message.type === SAVE.type ? 200 : 5);
      const saving = u.dialog.save();
      await wait(80);
      u.dialog.cancel();
      await c.closed(1000);
      const undoing = c.undo();
      await saving;
      await undoing;
      await s.idle(300);
      return [names(s), page(c), c.toasts.length];
    });
    verdict("annuler-aussitot", "Même chose avant la réponse du serveur : la carte ne revient pas", all(seen, () => ["T,U", "T,U", 0]), seen);
  }],
  ["place-refusee", async () => {
    // depuis 2026.11, HA refuse une place qui n'existe plus ; l'extension enregistre la carte elle-même, et ce que
    // l'utilisateur fait pendant ce temps n'est pas cet enregistrement
    const s = server([md("m0"), DP("T")]);
    const c = await client(s, { profile: "2026.12" });
    const u = await open(c, 1);
    s.cards("lovelace").shift();
    s.online();
    await s.idle();
    await u.change(width(4));
    allowError(/Cannot edit missing item/);
    const { saving } = await leaveShown(u, s, /rien/);
    const next = clone(c.root.lovelace.config);
    next.views[0].title = "Titre changé";
    await c.root.lovelace.saveConfig(next);
    await saving;
    await s.idle(300);
    const { title } = s.dash.get("lovelace").config.views[0];
    verdict("place-refusee", "Place de la carte disparue, et un autre changement fait pendant qu'elle s'enregistre : les deux sont gardés", names(s) === "T4" && title === "Titre changé" && page(c) === "T4" && !c.toasts.length, { cartes: names(s), titre: title, page: page(c), messages: c.toasts });
  }],
  ["carte-supprimee", async () => {
    // la carte ouverte elle-même est supprimée
    const cases = { "au milieu": [[md("m0"), DP("T"), DP("U")], 1, "m0,U"], "la dernière": [[md("m0"), DP("T")], 1, "m0"], "sa jumelle à côté": [[DP("T"), DP("T"), md("m")], 0, "T,m"] };
    const seen = await play(mix(VERSIONS, Object.keys(cases)), async (profile, id) => {
      const [cards, index] = cases[id];
      const s = server(cards);
      const c = await client(s, { profile });
      const u = await open(c, index);
      await u.change(width(4));
      s.latency = () => 40;
      const { saving } = await saveAndLeave(u);
      await native(c, (x) => x.splice(index, 1));
      await saving;
      await s.idle(200);
      return [names(s), page(c), c.toasts.map((x) => x.slice(0, 44))];
    });
    verdict("carte-supprimee", "Carte supprimée pendant qu'elle s'enregistre : aucune autre n'est remplacée, et un message le dit", all(seen, (id) => {
      const left = cases[id.split(", ")[1]][2];
      return [left, left, ["Cette carte ou sa section n'est plus dans le"]];
    }), seen);
  }],
  ["derniere-place", async () => {
    // une carte supprimée avant elle : sa place d'origine n'existe plus
    const seen = await play(mix(VERSIONS), async (profile) => {
      const s = server([md("m0"), DP("T")]);
      const c = await client(s, { profile });
      const u = await open(c, 1);
      await u.change(width(4));
      s.latency = () => 40;
      const { saving } = await saveAndLeave(u);
      await native(c, (cards) => cards.shift());
      await saving;
      await s.idle(200);
      return [names(s), page(c), c.toasts.length];
    });
    verdict("derniere-place", "Dernière carte d'une section, une autre supprimée avant elle pendant l'enregistrement : la carte est enregistrée", all(seen, () => ["T4", "T4", 0]), seen);
  }],
  ["jumelles", async () => {
    // cartes identiques : c'est celle qui est ouverte qui change, même décalée par un autre onglet
    const seen = await play(mix(VERSIONS, [0, 1, 2]), async (profile, index) => {
      const s = server([DP("T"), DP("T"), DP("T")]);
      const u = await open(await client(s, { profile }), index);
      await u.change(width(4));
      s.cards("lovelace").unshift(md("n"));
      await u.save();
      return names(s);
    });
    verdict("jumelles", "Trois cartes identiques, une autre ajoutée avant elles dans un autre onglet : la carte ouverte est bien celle qui change",
      all(seen, (id) => ["n,T4,T,T", "n,T,T4,T", "n,T,T,T4"][id.slice(-1)]), seen);
  }],
  ["copie-identique", async () => {
    // une carte dupliquée est identique à l'original, qu'une carte ajoutée plus haut met à la place de la copie
    const seen = await play(mix(VERSIONS), async (profile) => {
      const s = server([DP("T")]);
      const c = await client(s, { profile });
      c.duplicateCard(CARD0);
      await c.shown((x) => x.template === "T");
      await s.idle();
      const { saving } = await leaveShown(new User(c, CARD0), s, /T,T/);
      s.cards("lovelace").unshift(md("n"));
      await saving;
      await s.idle(200);
      return [names(s), page(c), c.toasts.length];
    });
    verdict("copie-identique", "Carte dupliquée, et une autre ajoutée avant elle dans un autre onglet pendant qu'elle s'enregistre : la copie est ajoutée", all(seen, () => ["n,T,T", "n,T,T", 0]), seen);
  }],
  ["jumelles-a-la-suite", async () => {
    // deux cartes identiques, ou deux sections identiques, changées l'une après l'autre : la deuxième est
    // ouverte avant que la première soit enregistrée
    const seen = await play(mix(VERSIONS, [[0, 1], [1, 0]], ["cartes", "sections"]), async (profile, [first, second], what) => {
      const s = server([DP("T"), DP("T")]);
      const { sections } = s.dash.get("lovelace").config.views[0];
      if (what === "sections") sections.splice(0, 1, { type: "grid", cards: [DP("T")] }, { type: "grid", cards: [DP("T")] });
      const place = (i) => (what === "sections" ? ["views", 0, "sections", i, "cards", 0] : at(i));
      const c = await client(s, { profile });
      const u = await new User(c, place(first)).open();
      await u.change(width(4));
      s.latency = () => 40;
      const { saving } = await saveAndLeave(u);
      c.showCard(place(second));
      const { _params } = await c.shown((x) => x.template === "T");
      await wait(20);
      await u.dialog.change(Object.assign(u.config, width(8)));
      await until(() => u.dialog._params === _params && u.dialog.isDirtyState, 1500);
      await u.dialog.save();
      await saving;
      await s.idle(200);
      return [sections.length, s.dash.get("lovelace").config.views[0].sections.flatMap((x) => x.cards.map(name)).join(), c.toasts.length];
    });
    verdict("jumelles-a-la-suite", "Deux cartes ou deux sections identiques, changées l'une juste après l'autre, connexion lente : chacune garde son changement",
      all(seen, (id) => [/sections/.test(id) ? 2 : 1, / 0,1/.test(id) ? "T4,T8" : "T8,T4", 0]), seen);
  }],
  ["rouverte-pendant", async () => {
    // la même carte est rouverte alors que son enregistrement attend encore : la page ne l'a pas
    const seen = await play(mix(VERSIONS, ["une seule", "deux identiques"], ["avant la fin", "après"]), async (profile, count, when) => {
      const s = server([DP("T"), count === "une seule" ? DP("U") : DP("T")]);
      const c = await client(s, { profile });
      const u = await open(c, 0);
      await u.change(width(4));
      s.latency = () => 40;
      const { saving } = await saveAndLeave(u);
      c.showCard(CARD0);
      const shown = !!(await c.shown((x) => x.template === "T" && !!x.grid_options, 1500));
      await wait(20);
      if (when === "après") await saving;
      u.dialog.change(Object.assign(u.config, { visibility: [] }));
      await wait(20);
      await u.dialog.save();
      await saving;
      await s.idle(200);
      return [shown, names(s), "visibility" in s.cards("lovelace")[0], c.toasts.length, !u.dialog._params];
    });
    verdict("rouverte-pendant", "Carte rouverte pendant qu'elle s'enregistre : la boîte montre ses derniers réglages, et les deux modifications sont enregistrées",
      all(seen, (id) => [true, /une seule/.test(id) ? "T4,U" : "T4,T", true, 0, true]), seen);
  }],
  ["sections-deplacees", async () => {
    // sections et vues déplacées, ajoutées ou supprimées pendant l'attente ; la carte est dans la deuxième
    // section de la deuxième vue, une carte identique dans chacune des autres
    const section = (text) => ({ type: "grid", cards: [DP("T"), md(text)] });
    const acts = {
      "supprime la première section": (views) => views[1].sections.shift(),
      "inverse les sections": (views) => views[1].sections.reverse(),
      "supprime la première vue": (views) => views.shift(),
      "ajoute une vue au début": (views) => views.unshift({ title: "neuve", sections: [section("neuve")] }),
      "supprime sa section": (views) => views[1].sections.pop()
    };
    const seen = await play(mix(VERSIONS, KINDS.concat("dupliquée"), Object.keys(acts)), async (profile, kind, act) => {
      const s = server([]);
      s.dash.get("lovelace").config.views = [{ title: "a", sections: [section("a1"), section("a2")] }, { title: "b", sections: [section("b1"), section("b2")] }];
      const c = await client(s, { profile });
      const u = new User(c, ["views", 1, "sections", 1, "cards", 0]);
      if (kind === "existante") await u.open();
      else {
        if (kind === "dupliquée") c.duplicateCard(u.path);
        else (await c.openPicker([1, 1])).pick(DP("T"));
        await u.other(null);
      }
      await u.change(width(4));
      s.latency = () => 40;
      const { saving } = await saveAndLeave(u);
      const next = clone(c.root.lovelace.config);
      acts[act](next.views);
      const wanted = clone(next);
      const { cards } = wanted.views.flatMap((x) => x.sections).find((x) => x.cards[1].content === "b2") || { cards: [] };
      if (kind === "existante") Object.assign(cards[0] || {}, width(4));
      else cards.push(Object.assign(DP("T"), width(4)));
      await c.root.lovelace.saveConfig(next);
      await saving;
      await s.idle(200);
      const saved = s.dash.get("lovelace").config;
      return [JSON.stringify(saved) === JSON.stringify(wanted) ? "ok" : saved, c.toasts.map((x) => x.slice(0, 11)).join()];
    });
    verdict("sections-deplacees", "Vues et sections déplacées, ajoutées ou supprimées pendant qu'une carte s'enregistre : elle va dans sa section, ou un message dit qu'elle n'y est plus",
      all(seen, (id) => ["ok", /supprime sa section/.test(id) ? "Cette carte" : ""]), seen);
  }],
  ["autre-onglet", async () => {
    // un autre onglet change le dashboard pendant que la boîte est ouverte ici
    const wanted = {
      existante: { "une autre carte": "T4,U9,m", "la même carte": "T4,U,m", "la remplace": "n,U,m" },
      nouvelle: { "une autre carte": "T,U9,m,T4", "la même carte": "T9,U,m,T4", "la remplace": "n,U,m,T4" }
    };
    const seen = await play(mix(VERSIONS, KINDS, Object.keys(wanted.nouvelle)), async (profile, kind, what) => {
      const s = server([DP("T"), DP("U"), md("m")]);
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 0 : DP("T"));
      const other = await client(s, { profile });
      await native(other, (cards) => {
        if (what === "la remplace") cards[0] = md("n");
        else Object.assign(cards[what === "la même carte" ? 0 : 1], width(9));
      });
      await u.change(width(4));
      keepOnly(c);
      await u.save();
      const told = c.toasts.join() === "Rien n'a été enregistré.";
      return [names(s), told ? wanted[kind][what] : page(c), told];
    });
    verdict("autre-onglet", "Dashboard modifié dans un autre onglet pendant qu'une carte est ouverte ici : l'enregistrer garde les deux modifications, et la page les montre ; si la carte y a été remplacée, une question est posée, et rien n'est enregistré si on refuse", all(seen, (id) => {
      const [, kind, what] = id.split(", ");
      return [wanted[kind][what], wanted[kind][what], kind === "existante" && what === "la remplace"];
    }), seen);
  }],
  ["aller-retour", async () => {
    // dashboard quitté puis rouvert pendant l'attente ; HA garde celui par défaut en mémoire, relit les autres
    const seen = await play(mix(VERSIONS, ["lovelace", "mon-dash"], KINDS, PLACES, ["avant la fin", "après"]), async (profile, path, kind, place, back) => {
      const s = server([DP("T"), DP("U")], place);
      s.addDashboard("mon-dash", s.dash.get("lovelace").config).addDashboard("ailleurs", { views: [view([md("ailleurs")])] });
      const c = await client(s, { profile, urlPath: path });
      const u = await open(c, kind === "existante" ? 0 : DP("T"));
      await u.change(width(4));
      s.latency = () => 30;
      if (place === "système") {
        await u.manage();
        await u.unfold("U");
        u.type(u.row("U").querySelector("input.text"), "U2");
        u.row("U").querySelector(".actions .primary").click();
        await until(() => c.confirms.length, 3000);
        c.fire(c.ha.shadowRoot.querySelector("dialog"), "cancel");
      }
      const { saving } = await saveAndLeave(u);
      await c.go("ailleurs");
      if (back === "avant la fin") await c.go(path);
      await saving;
      await s.idle(250);
      if (back === "après") await c.go(path);
      return [names(s, path), page(c), own(s, path), names(s, "ailleurs"), c.toasts.length];
    });
    verdict("aller-retour", "Autre dashboard ouvert pendant l'enregistrement, puis retour : la carte est enregistrée, rien ne revient en arrière, et la page montre la bonne version", all(seen, (id) => {
      const [, , kind, place] = id.split(", ");
      const cards = changed(kind === "existante" ? "T4,U" : "T,U,T4", place);
      return [cards, cards, place === "1.x" ? "U" : "", "ailleurs", 0];
    }), seen);
  }],
  ["retour-pendant-la-lecture", async () => {
    // section ajoutée au début ou supprimée pendant l'attente, puis dashboard quitté et rouvert : la carte
    // s'enregistre alors que la page n'a pas encore reçu la version actuelle
    const acts = {
      "ajoute une section": (sections) => sections.unshift({ type: "grid", cards: [md("neuve")] }),
      "supprime sa section": (sections) => sections.shift()
    };
    const wanted = {
      "ajoute une section": { "première": "neuve|T4,U|fin", "deuxième": "neuve|U,T4|fin", "nouvelle": "neuve|T,U,T4|fin" },
      "supprime sa section": { "première": "fin", "deuxième": "fin", "nouvelle": "fin" }
    };
    const seen = await play(mix(VERSIONS, ["lovelace", "mon-dash"], ["première", "deuxième", "nouvelle"], Object.keys(acts)), async (profile, path, kind, act) => {
      const s = server(kind === "deuxième" ? [DP("U"), DP("T")] : [DP("T"), DP("U")]);
      const { config } = s.dash.get("lovelace");
      config.views[0].sections.push({ type: "grid", cards: [md("fin")] });
      s.addDashboard("mon-dash", config).addDashboard("ailleurs", { views: [view([md("ailleurs")])] });
      const c = await client(s, { profile, urlPath: path });
      const u = await open(c, kind === "nouvelle" ? DP("T") : kind === "première" ? 0 : 1);
      await u.change(width(4));
      let slow = false;
      s.latency = (message) => {
        if (!slow || message.type !== "lovelace/config") return 30;
        slow = false;
        return 300; // la lecture de la page
      };
      const { saving } = await saveAndLeave(u);
      const next = clone(c.root.lovelace.config);
      acts[act](next.views[0].sections);
      c.root.lovelace.saveConfig(next);
      await c.go("ailleurs");
      slow = true;
      await c.go(path);
      await saving;
      await s.idle(400);
      return [inSections(s.dash.get(path).config), inSections(c.root.lovelace.config), c.toasts.map((x) => x.slice(0, 11)).join()];
    });
    verdict("retour-pendant-la-lecture", "Carte enregistrée pendant que la page relit le dashboard, où une section a été ajoutée ou supprimée : la carte est à sa place et la page le montre, ou un message dit qu'elle n'y est plus", all(seen, (id) => {
      const [, , kind, act] = id.split(", ");
      return [wanted[act][kind], wanted[act][kind], act === "supprime sa section" ? "Cette carte" : ""];
    }), seen);
  }],
  ["relecture-croisee", async () => {
    // au retour de la connexion, Home Assistant relit le dashboard : sa lecture croise notre enregistrement
    const delays = Array.from({ length: 14 }, (_, i) => i * 10);
    const seen = await play(mix(VERSIONS, KINDS, delays), async (profile, kind, delay) => {
      const s = server([DP("T"), DP("U")]);
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 0 : DP("T"));
      await u.change(width(4));
      s.latency = () => 40;
      const saving = u.save();
      await wait(delay);
      s.online();
      await saving;
      await s.idle(150);
      return [names(s), page(c), c.toasts.length];
    });
    verdict("relecture-croisee", "Dashboard relu par Home Assistant pendant qu'une carte s'enregistre (connexion revenue) : la page garde la version enregistrée", all(seen, (id) => {
      const cards = /existante/.test(id) ? "T4,U" : "T,U,T4";
      return [cards, cards, 0];
    }), seen);
  }],
  ["relue-boite-ouverte", async () => {
    // un autre onglet déplace des sections ou des cartes, et la page relit ou non le dashboard, alors que le
    // sélecteur est déjà ouvert, ou une pile dont l'onglet Declutter Plus ne l'est pas encore
    const section = (...texts) => ({ type: "grid", cards: texts.map((x) => md(x)) });
    const acts = {
      "section ajoutée": [(views) => views[0].sections.unshift(section("n")), "n|a1,pile,a2|b"],
      "section supprimée": [(views) => views[0].sections.pop(), "a1,pile,a2"],
      "sections inversées": [(views) => views[0].sections.reverse(), "b|a1,pile,a2"],
      "vue ajoutée": [(views) => views.unshift({ title: "N", sections: [section("n"), section("n2")] }), "a1,pile,a2|b"],
      "carte ajoutée": [(views) => views[0].sections[0].cards.unshift(md("n")), "n,a1,pile,a2|b"],
      "carte supprimée": [(views) => views[0].sections[0].cards.shift(), "pile,a2|b"]
    };
    const inBrief = (config) => config.views.slice(-1)[0].sections.map((x) => x.cards.map((y) => (y.cards ? "pile" + (y.title || "") : name(y))).join()).join("|");
    const seen = await play(mix(VERSIONS, ["sélecteur", "pile"], ["page relue", "pas encore relue"], Object.keys(acts)), async (profile, box, reload, act) => {
      const s = server([md("a1"), { type: "vertical-stack", cards: [md("p"), DP("T")] }, md("a2")]);
      s.dash.get("lovelace").config.views[0].sections.push(section("b"));
      const c = await client(s, { profile });
      const u = new User(c, CARD1);
      const picker = box === "pile" ? null : await c.openPicker();
      if (!picker) await u.open();
      const { config } = s.dash.get("lovelace");
      acts[act][0](config.views);
      if (reload === "page relue") s.online();
      await s.idle();
      if (picker) picker.pick(DP("U"));
      if (picker) await u.other(null);
      else await u.tab(1);
      await u.change(picker ? width(4) : { title: "!" });
      await u.save();
      return [inBrief(s.dash.get("lovelace").config), c.toasts.length, !u.dialog._params];
    });
    verdict("relue-boite-ouverte", "Sections ou cartes déplacées dans un autre onglet pendant que le sélecteur ou une pile est ouvert : la carte est enregistrée à sa place",
      all(seen, (id) => {
        const [, box, , act] = id.split(", ");
        return [box === "pile" ? acts[act][1].replace("pile", "pile!") : acts[act][1].replace("pile,a2", "pile,a2,U4"), 0, true];
      }), seen);
  }],
  ["section-remplacee", async () => {
    // un autre onglet change la section, ou en met une autre à sa place, pendant que la boîte est ouverte ici.
    // Entre les mêmes voisines, c'est la même section, comme pour Home Assistant ; la carte, elle, doit y être.
    const title = (heading) => ({ type: "heading", heading });
    const cases = {
      "une autre section": [[title("A"), DP("T")], (views) => { views[0].sections[0].cards = [title("B"), DP("U")]; }, null, "heading,U,T4|fin"],
      "une autre section, même template": [[title("A"), DP("T")], (views) => { views[0].sections[0].cards = [title("B"), DP("T", width(9))]; }, "heading,T4|fin", "heading,T9,T4|fin"],
      "une autre vue": [[DP("T")], (views) => views.splice(0, 1, { title: "neuve", sections: [{ type: "grid", cards: [DP("T", width(9))] }] }), null, null],
      "une autre vue, vide": [[DP("T")], (views) => views.splice(0, 1, { title: "neuve", sections: [{ type: "grid", cards: [] }] }), null, null],
      "son titre changé": [[title("A"), DP("T")], (views) => { views[0].sections[0].cards[0] = title("B"); }, "heading,T4|fin", "heading,T,T4|fin"],
      "toutes ses cartes changées, une ajoutée": [[md("a"), DP("T")], (views) => { views[0].sections[0].cards = [md("a2"), DP("T", width(9)), md("b")]; }, "a2,T4,b|fin", "a2,T9,b,T4|fin"],
      "sa seule carte changée": [[DP("T")], (views) => { views[0].sections[0].cards = [DP("T", width(9))]; }, "T4|fin", "T9,T4|fin"],
      "vide, une carte ajoutée": [[], (views) => { views[0].sections[0].cards.push(md("m")); }, null, "m,T4|fin"],
      "vidée": [[title("A"), DP("T")], (views) => { views[0].sections[0].cards = []; }, null, "T4|fin"]
    };
    const seen = await play(mix(VERSIONS, KINDS, Object.keys(cases)).filter(([, kind, id]) => kind === "nouvelle" || cases[id][0].length), async (profile, kind, id) => {
      const [cards, act] = cases[id];
      const s = server(cards);
      s.dash.get("lovelace").config.views[0].sections.push({ type: "grid", cards: [md("fin")] });
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? cards.length - 1 : DP("T"));
      const other = await client(s, { profile });
      const next = clone(other.root.lovelace.config);
      act(next.views);
      await other.root.lovelace.saveConfig(next);
      const before = inSections(s.dash.get("lovelace").config);
      await u.change(width(4));
      keepOnly(c);
      await u.save();
      const now = inSections(s.dash.get("lovelace").config);
      return [now === before ? null : now, c.toasts.map((x) => x.slice(0, 11)).join()];
    });
    verdict("section-remplacee", "Section changée dans un autre onglet : la carte y est enregistrée ; si la carte ou la vue n'y est plus, rien n'est enregistré sans accord et un message le dit", all(seen, (id) => {
      const [, kind, ...rest] = id.split(", ");
      const [, , existing, added] = cases[rest.join(", ")];
      const want = kind === "existante" ? existing : added;
      return [want, want ? "" : added ? "Rien n'a ét" : "Cette carte"]; // une section, où l'ajouter de nouveau, existe encore
    }), seen);
  }],
  ["section-supprimee", async () => {
    // une section du même genre est ajoutée dans un autre onglet boîte ouverte, la page est relue, puis la section de
    // la carte est supprimée ailleurs, avant ou pendant l'enregistrement
    const section = (heading, ...cards) => ({ type: "grid", cards: [{ type: "heading", heading }].concat(cards) });
    const seen = await play(mix(VERSIONS, KINDS, ["avant", "pendant"]), async (profile, kind, when) => {
      const s = server([]);
      const write = (act) => s.write("lovelace", { views: s.dash.get("lovelace").config.views.map((v) => Object.assign({}, v, { sections: act(v.sections) })) });
      write(() => [section("A", DP("T"), DP("U"))]);
      const c = await client(s, { profile });
      const u = await open(c, kind === "existante" ? 1 : DP("T"));
      write((list) => [section("S", DP("T"))].concat(list));
      s.online();
      await s.idle();
      const remove = () => write((list) => list.filter((x) => x.cards[0].heading !== "A"));
      await u.change(width(4));
      if (when === "avant") remove();
      else s.before({ type: "lovelace/config" }, remove);
      await u.save();
      await s.idle();
      return [inSections(s.dash.get("lovelace").config), c.toasts.map((x) => x.slice(0, 11)).join(), !!u.dialog._params];
    });
    verdict("section-supprimee", "Section de la carte supprimée dans un autre onglet, une autre du même genre à côté : la carte n'y va pas, et n'y remplace rien", all(seen, () => ["heading,T", "Cette carte", true]), seen);
  }],
  ["cartes-ajoutees", async () => {
    // Home Assistant enregistrerait la nouvelle carte dans la version d'avant ces ajouts
    const s = server([DP("T"), DP("U")]);
    const c = await client(s);
    const u = await open(c, DP("U"));
    await native(c, (cards) => cards.push(md("a"), md("b")));
    await u.save();
    verdict("cartes-ajoutees", "Cartes ajoutées pendant que l'éditeur d'une nouvelle carte est ouvert : elles restent, la nouvelle vient après", names(s) === "T,U,a,b,U" && !c.toasts.length, { cartes: names(s), messages: c.toasts });
  }],
  ["en-tete", async () => {
    // carte de l'en-tête d'une vue : Home Assistant n'attend pas la fin de l'enregistrement, et laisse
    // son échec sans suite
    allowError(/^\[object Object\]$/);
    const seen = await play(mix(VERSIONS, KINDS), async (profile, kind) => {
      const s = server([DP("U")]);
      s.dash.get("lovelace").config.views[0].header = Object.assign({ layout: "center" }, kind === "existante" ? { card: DP("T") } : {});
      const c = await client(s, { profile });
      const u = new User(c);
      c.showHeader(kind === "existante" ? undefined : DP("T"));
      await u.other(null);
      await u.renameTemplate("U", "U2");
      await u.change(width(4));
      s.fail(Object.assign({ error: { code: "error", message: "refus du serveur" } }, SAVE));
      await u.save();
      const told = c.toasts.join() === "refus du serveur" && !!u.dialog._params;
      await u.save();
      const { header } = s.dash.get("lovelace").config.views[0];
      return [names(s), header.card ? name(header.card) : "-", header.layout, told, !u.dialog._params];
    });
    verdict("en-tete", "Carte de l'en-tête d'une vue : un refus est signalé, la carte s'enregistre ensuite, et le template renommé entre-temps le reste",
      all(seen, () => ["U2", "T4", "center", true, true]), seen);
  }],
  ["en-tete-ailleurs", async () => {
    // il n'y a de place que pour une carte : celle qu'un autre y a mise reste
    allowError(/n'est plus dans le dashboard/);
    const acts = {
      "changée": (header) => { header.card = DP("T", { variables: { v: "b" } }); },
      "remplacée": (header) => { header.card = DP("U"); },
      "supprimée": (header) => { delete header.card; }
    };
    const cases = mix(VERSIONS, Object.keys(acts)).map((x) => [...x, "existante"]).concat(mix(VERSIONS, ["remplacée"], ["nouvelle"]));
    const seen = await play(cases, async (profile, act, kind) => {
      const s = server([DP("U")]);
      const [first] = s.dash.get("lovelace").config.views;
      first.header = Object.assign({ layout: "center" }, kind === "existante" ? { card: DP("T") } : {});
      const c = await client(s, { profile });
      const u = new User(c);
      c.showHeader(kind === "existante" ? undefined : DP("T"));
      await u.other(null);
      await u.change(width(4));
      acts[act](first.header);
      await u.save();
      const { header } = s.dash.get("lovelace").config.views[0];
      return [name(header.card), (header.card.variables || {}).v || "", header.layout, c.confirms.map((x) => x.slice(0, 32)).join(), c.toasts.map((x) => x.slice(0, 11)).join(), !!u.dialog._params];
    });
    const want = (id) => {
      if (/changée/.test(id)) return ["T4", "b", "center", "Cette carte a été modifiée ou re", "", false];
      if (/supprimée/.test(id)) return ["T4", "", "center", "Cette carte n'est plus dans le d", "", false];
      return ["U", "", "center", "", "Cette carte", true];
    };
    verdict("en-tete-ailleurs", "Carte de l'en-tête changée, supprimée ou remplacée ailleurs pendant que sa boîte est ouverte : rien n'y est écrasé sans le dire", all(seen, want), wrong(seen, want));
  }],
  ["vue-disparue", async () => {
    // nouvelle carte d'en-tête ; sa vue est supprimée dans un autre onglet. Home Assistant laisse cet échec
    // sans suite ; depuis 2026.11, il refuse lui-même, en anglais, si la page le sait déjà
    allowError(/n'est plus dans le dashboard/);
    const seen = await play(mix(VERSIONS, ["page relue", "pas encore relue"]), async (profile, reload) => {
      const s = server([DP("U")]);
      const { views } = s.dash.get("lovelace").config;
      views.push({ title: "B", header: { layout: "center" }, sections: [] });
      const c = await client(s, { profile });
      const u = new User(c);
      c.showHeader(DP("T"), 1);
      await u.other(null);
      views.pop();
      if (reload === "page relue") s.online();
      await s.idle();
      await u.change(width(4));
      await u.save();
      return [s.dash.get("lovelace").config.views.length, names(s), c.toasts.map((x) => x.slice(0, 11)).join(), !!u.dialog._params];
    });
    verdict("vue-disparue", "Nouvelle carte d'en-tête d'une vue supprimée entre-temps : un message le dit et la boîte reste ouverte",
      all(seen, () => [1, "U", "Cette carte", true]), seen);
  }],
  ["titre-de-section", async () => {
    // ancien titre de section : HA l'affiche comme une carte, la place des autres est décalée ; une section
    // vide n'est pas la même dans la page et sur le serveur
    const seen = await play(mix(VERSIONS, ["existante", "nouvelle", "première"]), async (profile, kind) => {
      const s = server(kind === "première" ? [] : [DP("T"), DP("U"), md("m")]);
      const { sections } = s.dash.get("lovelace").config.views[0];
      sections[0].title = "Salon";
      sections.push({ type: "grid", title: "Cuisine", cards: [] });
      const u = await open(await client(s, { profile }), kind === "existante" ? 2 : DP("T"));
      const opened = u.config.template;
      await u.change(width(4));
      await u.save();
      return [opened, inSections(s.dash.get("lovelace").config), u.c.toasts.length];
    });
    const wanted = { "existante": ["U", "heading,T,U4,m|heading", 0], "nouvelle": ["T", "heading,T,U,m,T4|heading", 0], "première": ["T", "heading,T4|heading", 0] };
    verdict("titre-de-section", "Section avec un ancien titre, jamais réenregistrée : la bonne carte change ou s'ajoute, et le titre reste",
      all(seen, (id) => wanted[id.split(", ")[1]]), seen);
  }],
  ["dupliquer", async () => {
    // carte dupliquée depuis le dashboard ; l'original est supprimé, ou une carte est ajoutée avant lui, pendant
    // que la copie s'enregistre
    const acts = {
      "rien": [() => {}, "U,T,T4"],
      "supprime l'original": [(cards) => cards.splice(1, 1), "U,T4"],
      "vide la section": [(cards) => cards.splice(0, 2), "T4"],
      "ajoute avant": [(cards) => cards.unshift(md("neuve")), "neuve,U,T,T4"]
    };
    const seen = await play(mix(VERSIONS, Object.keys(acts)), async (profile, act) => {
      const s = server([DP("U"), DP("T")]);
      const c = await client(s, { profile });
      const u = new User(c);
      c.duplicateCard(CARD1);
      await u.other(null);
      await u.change(width(4));
      s.latency = () => 40;
      const { saving } = await saveAndLeave(u);
      if (act !== "rien") await native(c, acts[act][0]);
      await saving;
      await s.idle(200);
      return [names(s), c.toasts.length];
    });
    verdict("dupliquer", "Carte dupliquée, et le dashboard changé pendant que la copie s'enregistre : la copie est à la fin, l'original reste comme il était",
      all(seen, (id) => [Object.entries(acts).find(([act]) => id.endsWith(act))[1][1], 0]), seen);
  }],
  ["editeur-enfant", async () => {
    // carte d'un template 1.x enregistrée puis Annuler ; une autre carte s'enregistre pendant l'écriture
    const seen = await play(mix([0, 60, 120, 180, 240]), async (delay) => {
      const s = server([DP("T"), DP("U")], "1.x");
      const c = await client(s);
      const u = await open(c, 0);
      const parent = u.dialog._params;
      await u.menu(1, "ll-edit-card");
      await u.other(parent);
      await u.dialog.change(md("changé"));
      await u.idle();
      s.latency = () => 30;
      const saving = u.dialog.save();
      await wait(5);
      u.dialog.cancel();
      await c.closed(1000);
      c.showCard(CARD1);
      await secondCard(u);
      await wait(delay);
      await u.dialog.save();
      await saving;
      await s.idle(250);
      s.latency = () => 1;
      return [names(s), own(s), (await shows(s, "lovelace")).join()];
    });
    verdict("editeur-enfant", "Carte d'un template enregistrée, puis une autre carte pendant cette écriture : les deux changements sont là", all(seen, () => ["T,U8", "U", "t+changé,u"]), seen);
  }],
  ["une-seule-ecriture", async () => {
    // le dashboard n'est jamais écrit dans un état intermédiaire
    const seen = await play(mix(VERSIONS, KINDS), async (profile, kind) => {
      const s = server([DP("T"), DP("U")]);
      const u = await open(await client(s, { profile }), kind === "existante" ? 0 : DP("T"));
      await u.renameTemplate("U", "U2");
      await u.change(width(4));
      const before = s.calls.length;
      await u.save();
      return s.calls.slice(before).filter((x) => x.type === SAVE.type).map((x) => x.config.views[0].sections[0].cards.map(name).join());
    });
    verdict("une-seule-ecriture", "Enregistrer écrit le dashboard une seule fois, directement dans la bonne version", all(seen, (id) => [/existante/.test(id) ? "T4,U2" : "T,U2,T4"]), seen);
  }]
]);
