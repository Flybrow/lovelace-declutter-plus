"use strict";
// Coupures de connexion au hasard : une demande sur six se perd, avant d'arriver au serveur ou au
// retour de sa réponse, et la connexion revient aussitôt. Une même demande ne se perd qu'une fois
// par geste : l'extension doit alors s'en sortir seule.
const { wait } = require("../simulated");

const LOST = { type: "result", success: false, error: { code: 3, message: "Connection lost" } };

// server : faux serveur ; r : tirage. Renvoie next(), à appeler avant chaque geste, stop() (plus de
// coupure jusqu'au suivant) et le journal.
function outages(server, r) {
  const handle = server.handle.bind(server);
  const log = [];
  let once = null; // demandes déjà perdues pendant ce geste ; null : pas de coupure
  server.handle = async (msg, user) => {
    const what = [msg.type, msg.key || msg.url_path || ""].join(" ");
    // enregistrement du dashboard affiché : c'est Home Assistant qui le fait, et qui dit son échec
    const own = what === "lovelace/config/save lovelace";
    if (!once || own || once.has(what) || !r.chance(1 / 6)) return handle(msg, user);
    once.add(what);
    const received = r.chance(0.5);
    log.push((received ? "réponse perdue : " : "demande perdue : ") + what);
    server.pending++;
    try {
      if (received) await handle(msg, user).catch(() => {});
      else await wait(1);
    } finally {
      server.pending--;
      server.last = Date.now();
    }
    setTimeout(() => server.online(), 1); // connexion revenue : abonnements refaits
    throw LOST;
  };
  return { log, next: () => { once = new Set(); }, stop: () => { once = null; } };
}

module.exports = { outages };
