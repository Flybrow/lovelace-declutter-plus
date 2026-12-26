"use strict";
// Faux serveur Home Assistant : données système et utilisateur (frontend/storage.py) et
// dashboards (lovelace/websocket.py, lovelace/dashboard.py). Tout est en mémoire.
const { clone, wait } = require("./tools");

const TRASH_KEY = "declutter_plus_trash";
const storageKey = (library) => "declutter_plus" + (library ? "_" + library : "");

class Server {
  // opts : { system : données système de départ, latency : (message, utilisateur) => ms, le temps d'arriver au
  // serveur (ou une promesse, attendue) ; back : (utilisateur) => ms, celui du retour, pour les réponses et les
  // annonces }
  constructor(opts) {
    const o = opts || {};
    this.system = clone(o.system || {});
    this.users = {};
    this.dash = new Map();
    this.calls = [];
    this.failures = [];
    this.lost = [];
    this.hooks = [];
    this.offline = new Set(); // utilisateurs dont la connexion est coupée
    this.subs = [];
    this.pages = new Map(); // pages ouvertes : ce que Home Assistant relit à la reconnexion
    this.watchers = new Set(); // pages prévenues de chaque enregistrement de leur dashboard : { path, ou all : de tous, updated }
    this.latency = o.latency || (() => 1);
    this.back = o.back || (() => 0);
    this.pending = 0;
    this.last = Date.now();
  }

  // Attend que plus aucun message ne circule depuis quiet ms (et assez de tours de boucle pour
  // que la page ait eu la main, même sur une machine chargée)
  async idle(quiet) {
    const ms = quiet || 90;
    let calm = 0;
    let last = (this.last = Date.now());
    for (let turn = 0; turn < 1500; turn++) {
      await wait(10);
      calm = this.pending || this.last !== last ? 0 : calm + 1;
      last = this.last;
      if (calm >= ms / 16 && Date.now() - last >= ms) return;
    }
    throw new Error("le serveur simulé n'est jamais au repos");
  }

  // urlPath null : dashboard par défaut, absent de la liste
  addDashboard(urlPath, config, opts) {
    const o = opts || {};
    const mode = o.mode || "storage";
    this.dash.set(urlPath, {
      mode,
      config: clone(config),
      info: urlPath === null ? null : {
        id: String(urlPath).replace(/-/g, "_"), url_path: urlPath, title: o.title || urlPath, mode,
        show_in_sidebar: o.show_in_sidebar !== false, require_admin: false
      }
    });
    return this;
  }

  // Sans url_path : « lovelace » s'il existe, sinon le stockage par défaut
  resolve(urlPath) {
    return urlPath === null || urlPath === undefined ? this.dash.get("lovelace") || this.dash.get(null) : this.dash.get(urlPath);
  }

  // Le prochain message de ce type échoue. rule : { type, key, url_path, times, error }
  fail(rule) {
    this.failures.push(Object.assign({ times: 1, error: { code: "timeout", message: "Connection lost" } }, rule));
  }

  // Le prochain message de ce type est appliqué, mais sa réponse se perd (connexion coupée). Avec
  // rule.cut, la connexion de cet utilisateur reste coupée ensuite, jusqu'à online().
  lose(rule) {
    this.lost.push(Object.assign({ times: 1 }, rule));
  }

  // act() a lieu juste avant que le serveur traite le prochain message de ce type
  before(rule, act) {
    this.hooks.push(Object.assign({ times: 1, act }, rule));
  }

  // Prévient une page à chaque enregistrement d'un dashboard (événement lovelace_updated) : fn(url_path), avant
  // la réponse à celui qui l'a fait. Rend l'arrêt de l'abonnement.
  onUpdated(user, fn) {
    const watcher = {
      all: true,
      updated: (urlPath) => {
        const tell = () => { if (!this.offline.has(user.id)) fn(urlPath || null); };
        const ms = this.back(user);
        if (ms) setTimeout(tell, ms);
        else tell();
      }
    };
    this.watchers.add(watcher);
    return () => this.watchers.delete(watcher);
  }

  // Dashboard enregistré, par une page ou par un autre onglet (lovelace_updated)
  write(urlPath, config) {
    const d = this.resolve(urlPath);
    d.config = clone(config);
    this.watchers.forEach((x) => { if (x.all || this.resolve(x.path) === d) x.updated(urlPath); });
  }

  // Connexions rétablies : la bibliothèque de HA se réabonne et reçoit les valeurs actuelles, et la
  // page relit son dashboard
  online() {
    this.offline.clear();
    this.subs.forEach((s) => s.cb({ value: s.key in this.system ? clone(this.system[s.key]) : null }));
    this.pages.forEach((refresh) => refresh());
  }

  _use(rules, msg) {
    const rule = rules.find((r) => r.times > 0 && r.type === msg.type && (!r.key || r.key === msg.key) && (r.url_path === undefined || r.url_path === msg.url_path));
    if (rule) rule.times--;
    return rule;
  }

  _failure(msg) {
    const rule = this._use(this.failures, msg);
    return rule ? rule.error : null;
  }

  async handle(msg, user) {
    const lost = { type: "result", success: false, error: { code: 3, message: "Connection lost" } };
    if (this.offline.has(user.id)) throw lost;
    this.pending++;
    this.last = Date.now();
    try {
      const answer = await this._handle(msg, user).then((result) => ({ result }), (error) => ({ error }));
      // après les événements déjà envoyés à cette page : Home Assistant n'a qu'une file par connexion
      await wait(this.back(user));
      if (answer.error) throw answer.error;
      const rule = this._use(this.lost, msg);
      if (rule && rule.cut) this.offline.add(user.id);
      if (rule) throw lost;
      return answer.result;
    } finally {
      this.pending--;
      this.last = Date.now();
    }
  }

  async _handle(msg, user) {
    this.calls.push(msg);
    const late = this.latency(msg, user);
    await (typeof late === "number" ? wait(late) : late);
    const hook = this._use(this.hooks, msg);
    if (hook) hook.act();
    const failure = this._failure(msg);
    if (failure) throw failure;
    const adminOnly = () => {
      if (!user.is_admin) throw { code: "unauthorized", message: "Unauthorized" };
    };
    const own = (this.users[user.id] = this.users[user.id] || {});
    switch (msg.type) {
      case "frontend/get_system_data":
        return { value: msg.key in this.system ? clone(this.system[msg.key]) : null };
      case "frontend/set_system_data":
        adminOnly();
        this.system[msg.key] = clone(msg.value);
        this.subs.filter((s) => s.key === msg.key && !this.offline.has(s.user)).forEach((s) => s.cb({ value: clone(this.system[msg.key]) }));
        return null;
      case "frontend/get_user_data":
        return { value: msg.key in own ? clone(own[msg.key]) : null };
      case "frontend/set_user_data":
        own[msg.key] = clone(msg.value);
        return null;
      case "lovelace/dashboards/list":
        return [...this.dash.values()].filter((d) => d.info).map((d) => clone(d.info));
      case "lovelace/config": {
        const d = this.resolve(msg.url_path);
        if (!d || !d.config) throw { code: "config_not_found", message: "No config found." };
        return clone(d.config);
      }
      case "lovelace/config/save": {
        adminOnly();
        const d = this.resolve(msg.url_path);
        if (!d) throw { code: "config_not_found", message: "Unknown config specified" };
        if (d.mode === "yaml") throw { code: "error", message: "Not supported" };
        this.write(msg.url_path, msg.config);
        return null;
      }
      case "lovelace/dashboards/delete": {
        adminOnly();
        const key = [...this.dash.keys()].find((k) => this.dash.get(k).info && this.dash.get(k).info.id === msg.dashboard_id);
        if (key === undefined) throw { code: "not_found", message: "Unable to find dashboard" };
        this.dash.delete(key);
        return null;
      }
      case "lovelace/resources":
        return [];
      default:
        throw { code: "unknown_command", message: "Unknown command " + msg.type };
    }
  }

  // --- Lecture directe par les tests

  templates(library) {
    const stored = this.system[storageKey(library)];
    return (stored && stored.templates) || {};
  }

  trash() {
    const stored = this.system[TRASH_KEY];
    return (stored && stored.items) || [];
  }

  // cartes de la première section d'un dashboard
  cards(urlPath) {
    return this.resolve(urlPath).config.views[0].sections[0].cards;
  }

  // templates 1.x stockés dans un dashboard
  own(urlPath) {
    return this.resolve(urlPath).config.declutter_plus_templates || {};
  }
}

module.exports = { Server };
