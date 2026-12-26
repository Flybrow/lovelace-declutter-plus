"use strict";
// Plusieurs onglets modifient le même template en même temps, sur un serveur lent qui échoue
// parfois ou dont la réponse se perd. À la fin, rien ne doit être perdu ni en double.
const { Server, client, User, clone, wait, until, DP, GRID, view } = require("../simulated");
const { random } = require("./generate");

// chaque carte a un repère (id) que personne ne change
const item = (id, content) => ({ type: "markdown", id, content });
const cardsOf = (raw) => (raw ? raw.card.cards || [raw.card] : []);

// Un onglet : enchaîne des gestes et note ce que Home Assistant ou le plugin a répondu
async function act(u, r, log, name, count, pause) {
  const { c } = u;
  let n = 0;
  const shownIds = () => [...u.preview.querySelectorAll("hui-card-edit-mode > *")].map((x) => x.config && x.config.id);
  for (let k = 0; k < count; k++) {
    await wait(r.int(pause));
    c.toasts.length = 0;
    c.confirms.length = 0;
    const ids = shownIds();
    const kind = r.pick(["add", "add", "edit", "edit", "edit", "remove", "move", "paste"]);
    const index = r.int(ids.length || 1);
    const op = { name, kind };
    if (kind === "add" || kind === "paste") op.id = name + "-" + ++n;
    else op.id = ids[index];
    if (op.id === undefined || (kind === "move" && ids.length < 2) || (kind === "remove" && ids.length < 3)) continue;
    op.value = kind === "remove" || kind === "move" ? undefined : name + " " + k;
    log.push(op);
    c.answers.length = 0;
    if (kind === "edit" || kind === "add") {
      // éditeur de Home Assistant : en cas d'échec il reste ouvert, on réessaie puis on annule
      const parent = u.dialog._params;
      if (kind === "edit") await u.menu(index, "ll-edit-card");
      else {
        u.preview.querySelector(".dp-add").click();
        await until(() => c.picker() && c.picker()._open, 3000);
        c.picker().pick(item(op.id, op.value));
      }
      await u.other(parent);
      const child = u.dialog._params;
      op.id = u.config.id; // la carte ouverte, si la liste a changé entre-temps
      u.dialog.change(Object.assign(u.config, { content: op.value }));
      await u.save();
      for (let retry = 0; retry < 2 && c.toasts.length; retry++) {
        op.retried = true;
        c.toasts.length = 0;
        await u.save();
      }
      if (c.toasts.length) {
        op.failed = true;
        u.dialog.cancel();
      }
      if (!(await u.other(child))) op.lost = true;
    } else {
      if (kind === "remove") await u.remove(index);
      else if (kind === "paste") await u.paste(index, item(op.id, op.value));
      else await u.move(index, (index + 1) % ids.length);
      await u.idle();
      op.failed = !!u.panel.querySelector(".notice.err");
      op.message = u.message;
    }
    op.asked = c.confirms.filter((x) => !/^Retirer/.test(x)).length;
  }
}

// Home Assistant ne sait pas écrire « seulement si rien n'a changé depuis ma lecture » : un onglet
// peut écraser ce qu'un autre a écrit depuis sa lecture. Le plugin relit donc après avoir écrit, et
// recommence s'il a été écrasé. Relève les seules collisions qu'il ne peut pas voir, pour ne pas
// les confondre avec une erreur : écrasé après cette relecture. Relève aussi les cartes qui ont été
// en double à un moment, même si l'une des deux a été retirée depuis.
function watch(s) {
  const key = "declutter_plus";
  const read = {}; // nombre de versions écrites, à la dernière lecture de chaque onglet
  const versions = []; // auteur de chaque version, et s'il a relu depuis
  const collisions = [];
  const doubled = new Set();
  const handle = s._handle.bind(s);
  s._handle = async (msg, user) => {
    const result = await handle(msg, user);
    if (msg.key !== key) return result;
    if (msg.type === "frontend/get_system_data") {
      read[user.id] = versions.length;
      versions.forEach((v) => { if (v.user === user.id) v.checked = true; });
    }
    if (msg.type === "frontend/set_system_data") {
      if (versions.slice(read[user.id]).some((v) => v.checked)) collisions.push(user.id);
      versions.push({ user: user.id, checked: false });
      read[user.id] = versions.length;
      const ids = cardsOf(msg.value.templates.T).map((x) => x.id);
      ids.filter((id, i) => ids.indexOf(id) !== i).forEach((id) => doubled.add(id));
    }
    return result;
  };
  return { collisions, doubled };
}

// opts : { plugin, tabs, count, pause } ; renvoie { seed, problems, collisions, log, cards }
async function together(seed, opts) {
  const o = Object.assign({ tabs: 2, count: 4, pause: 60, plugin: null }, opts);
  const r = random(seed);
  const slow = random(seed + 7);
  const start = ["i1", "i2", "i3", "i4"];
  const s = new Server({
    system: { declutter_plus: { version: 1, templates: { T: { card: { type: GRID, cards: start.map((id) => item(id, "départ " + id)) } } } } },
    latency: () => 1 + slow.int(25)
  }).addDashboard("lovelace", { views: [view([DP("T")])] });
  const log = [];
  const pages = [];
  const problems = [];
  const { collisions, doubled } = watch(s);
  try {
    for (let i = 0; i < o.tabs; i++) pages.push(await client(s, { userId: "u" + i, plugin: o.plugin }));
    const users = [];
    for (const c of pages) users.push(await new User(c).open());
    for (let i = 0; i < r.int(4); i++) {
      const rule = { type: "frontend/set_system_data", key: r.pick(["declutter_plus", "declutter_plus", "declutter_plus_trash"]) };
      const when = r.int(600);
      setTimeout(() => (r.chance(0.5) ? s.fail(rule) : s.lose(rule)), when);
    }
    await Promise.all(users.map((u, i) => act(u, random(seed * 31 + i), log, "abc"[i], o.count, o.pause)));
    s.failures.length = 0;
    s.lost.length = 0;
    await s.idle(150);
    const raw = s.templates().T;
    const cards = cardsOf(raw);
    const count = (id) => cards.filter((x) => x.id === id).length;
    const asked = log.some((x) => x.asked);
    const ids = new Set(start.concat(log.map((x) => x.id)));
    ids.forEach((id) => {
      const ops = log.filter((x) => x.id === id);
      const added = start.includes(id) || ops.some((x) => /add|paste/.test(x.kind) && !x.failed);
      const removed = ops.filter((x) => x.kind === "remove");
      const n = count(id);
      if (doubled.has(id)) {
        problems.push({ what: "carte en double", id, n });
        return;
      }
      if (added && !removed.length && n === 0) problems.push({ what: asked ? "carte perdue après une question" : "carte perdue sans question", id });
      if (removed.some((x) => !x.failed) && !asked && n > 0) problems.push({ what: "carte retirée qui revient", id });
      const written = ops.filter((x) => x.value !== undefined);
      const last = written[written.length - 1];
      if (n === 1 && written.length === 1 && last.kind === "edit" && !last.failed && !asked && cards.find((x) => x.id === id).content !== last.value) problems.push({ what: "modification perdue sans question", id });
      const known = ["départ " + id].concat(written.map((x) => x.value));
      if (n === 1 && !known.includes(cards.find((x) => x.id === id).content)) problems.push({ what: "contenu inconnu", id });
    });
    if (!raw) problems.push({ what: "template disparu" });
    // tous les onglets affichent la même chose
    const views = users.map((u) => JSON.stringify([...u.preview.querySelectorAll("hui-card-edit-mode > *")].map((x) => x.config && [x.config.id, x.config.content])));
    const real = JSON.stringify(cards.map((x) => [x.id, x.content]));
    views.forEach((v, i) => { if (v !== real) problems.push({ what: "onglet pas à jour", tab: i, found: v, expected: real }); });
    if (log.some((x) => x.lost)) problems.push({ what: "pas de retour à la carte Declutter Plus" });
    pages.forEach((c) => c.errors.length && problems.push({ what: "erreur JavaScript", found: c.errors }));
    return { seed, problems, collisions: collisions.length, log, cards: clone(cards), trash: s.trash().length };
  } finally {
    pages.forEach((c) => c.close());
  }
}

module.exports = { together };
