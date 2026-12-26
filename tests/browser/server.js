"use strict";
// Faux serveur Home Assistant, sur cet ordinateur uniquement : il sert l'interface officielle et
// répond à son API WebSocket. Les données viennent du serveur simulé, commun à tous les tests.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const TYPES = {
  ".js": "text/javascript", ".html": "text/html; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".woff2": "font/woff2", ".css": "text/css", ".wasm": "application/wasm", ".ico": "image/x-icon", ".webp": "image/webp"
};
const USER = { id: "u1", name: "Test", is_owner: true, is_admin: true, credentials: [], mfa_modules: [], local_only: false, group_ids: ["system-admin"] };
const lamp = (name) => ({ friendly_name: name, supported_color_modes: ["onoff"], color_mode: "onoff" });
const ENTITIES = {
  "light.salon": { s: "on", a: lamp("Salon") },
  "light.cuisine": { s: "off", a: lamp("Cuisine") },
  "light.chambre": { s: "off", a: lamp("Chambre") },
  "sensor.temp": { s: "20.5", a: { friendly_name: "Température", unit_of_measurement: "°C", device_class: "temperature", state_class: "measurement" } }
};
const CONFIG = {
  latitude: 48.8, longitude: 2.3, elevation: 0, radius: 100, location_name: "Test", time_zone: "Europe/Paris", components: ["lovelace", "frontend", "config", "light", "sensor"],
  unit_system: { length: "km", accumulated_precipitation: "mm", area: "m²", mass: "g", pressure: "Pa", temperature: "°C", volume: "L", wind_speed: "m/s" },
  config_dir: "/config", whitelist_external_dirs: [], allowlist_external_dirs: [], allowlist_external_urls: [], config_source: "storage",
  recovery_mode: false, safe_mode: false, state: "RUNNING", external_url: null, internal_url: null, currency: "EUR", country: "FR", language: "fr"
};
const now = () => Date.now() / 1000;
const list = (v) => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]);

// Protocole WebSocket (RFC 6455), réduit au texte
function websocket(req, socket, onText) {
  const accept = crypto.createHash("sha1").update(req.headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept + "\r\n\r\n");
  const send = (op, data) => {
    if (socket.destroyed) return;
    const n = data.length;
    const head = Buffer.alloc(n < 126 ? 2 : n < 65536 ? 4 : 10);
    head[0] = 0x80 | op;
    head[1] = n < 126 ? n : n < 65536 ? 126 : 127;
    if (head.length === 4) head.writeUInt16BE(n, 2);
    if (head.length === 10) head.writeBigUInt64BE(BigInt(n), 2);
    socket.write(Buffer.concat([head, data]));
  };
  let buffer = Buffer.alloc(0);
  let parts = [];
  // un message complet au début du tampon : { op, fin, data, size }, ou null
  const frame = () => {
    if (buffer.length < 2) return null;
    let n = buffer[1] & 127;
    let at = 2;
    if (n >= 126) {
      at = n === 126 ? 4 : 10;
      if (buffer.length < at) return null;
      n = at === 4 ? buffer.readUInt16BE(2) : Number(buffer.readBigUInt64BE(2));
    }
    if (buffer.length < at + 4 + n) return null;
    const mask = buffer.subarray(at, at + 4);
    const data = Buffer.from(buffer.subarray(at + 4, at + 4 + n)).map((x, i) => x ^ mask[i & 3]);
    return { op: buffer[0] & 15, fin: !!(buffer[0] & 128), data, size: at + 4 + n };
  };
  socket.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    for (let m = frame(); m; m = frame()) {
      buffer = buffer.subarray(m.size);
      if (m.op === 8) {
        send(8, Buffer.alloc(0));
        socket.end();
        return;
      }
      if (m.op === 9) send(10, m.data);
      if (m.op > 2) continue;
      parts.push(m.data);
      if (!m.fin) continue;
      const text = Buffer.concat(parts).toString("utf8");
      parts = [];
      onText(text);
    }
  });
  socket.on("error", () => {});
  return { json: (o) => send(1, Buffer.from(JSON.stringify(o))), close: () => socket.destroy() };
}

// o : { root : interface officielle, ha : version annoncée, server : données simulées,
//       files : fichiers servis dans /local/, resources : ressources du dashboard }
function start(o) {
  const { server } = o;
  const unknown = new Set(); // commandes auxquelles ce faux serveur ne sait pas répondre
  const sockets = new Set();
  const watchers = [];
  const states = Object.fromEntries(Object.entries(ENTITIES).map(([k, v]) => [k, v.s]));
  let refuse = false;

  // conditions évaluées par le serveur (Home Assistant 2026.10 et plus)
  const met = (c) => {
    if (Array.isArray(c)) return c.every(met);
    if (c.condition === "and") return list(c.conditions).every(met);
    if (c.condition === "or") return list(c.conditions).some(met);
    if (c.condition === "not") return !list(c.conditions).some(met);
    return list(c.entity_id || c.entity).every((e) => list(c.state).map(String).includes(states[e]));
  };

  const index = fs.readFileSync(path.join(o.root, "index.html"), "utf8")
    .replace(/\{%- for (\w+) in \w+ -%\}[\s\S]*?\{%- endfor -%\}/g, "")
    .replace(/\{\{ theme_color \}\}/g, "#18BCF2");
  const app = http.createServer((req, res) => {
    const place = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const reply = (code, type, body, cache) => {
      res.writeHead(code, { "content-type": type, "cache-control": cache || "no-store" });
      res.end(body);
    };
    const none = () => reply(404, "application/json", "{}");
    if (place.startsWith("/local/")) {
      const file = o.files[path.basename(place)];
      return file ? reply(200, TYPES[".js"], fs.readFileSync(file)) : none();
    }
    if (place === "/manifest.json") return reply(200, TYPES[".json"], JSON.stringify({ name: "Test", icons: [] }));
    if (/^\/(static|frontend_latest)\//.test(place)) {
      const file = path.normalize(path.join(o.root, place));
      if (!file.startsWith(o.root) || !fs.existsSync(file)) return none();
      return reply(200, TYPES[path.extname(file)] || "application/octet-stream", fs.readFileSync(file), "max-age=3600");
    }
    if (/^\/(api|auth|frontend_es5)\//.test(place) || /\.(js|json|png|ico|map)$/.test(place)) return none();
    return reply(200, TYPES[".html"], index);
  });

  const panels = () => {
    const panel = (name, extra) => Object.assign({
      component_name: name, icon: null, title: null, default_visible: true, config: null, url_path: name, require_admin: false, config_panel_domain: null, show_in_sidebar: true
    }, extra);
    const all = { config: panel("config", { require_admin: true }), profile: panel("profile"), home: panel("home"), notfound: panel("notfound"), map: panel("map"), lovelace: panel("lovelace", { config: { mode: "storage" } }) };
    server.dash.forEach((d) => {
      if (d.info) all[d.info.url_path] = panel("lovelace", { url_path: d.info.url_path, title: d.info.title, icon: "mdi:view-dashboard", config: { mode: d.mode } });
    });
    return all;
  };

  // réponses fixes ; undefined = commande acceptée, sans résultat
  const FIXED = {
    supported_features: undefined, get_services: {}, get_config: Object.assign({ version: o.ha }, CONFIG), "auth/current_user": USER,
    "frontend/get_themes": { themes: {}, default_theme: "default", default_dark_theme: null },
    "frontend/get_translations": { resources: {} }, "frontend/get_icons": { resources: {} },
    "config/entity_registry/list_for_display": { entity_categories: {}, entities: [] },
    "config/entity_registry/list": [], "config/device_registry/list": [], "config/area_registry/list": [], "config/floor_registry/list": [], "config/label_registry/list": [],
    "config/category_registry/list": [], "config_entries/get": [], "integration/descriptions": [], "config/auth/list": [],
    "brands/access_token": { token: "t" }, "http/config": {}, call_service: { context: { id: "c", parent_id: null, user_id: USER.id }, response: null },
    "recorder/info": { backlog: 0, max_backlog: 65000, migration_in_progress: false, migration_is_live: false, recording: true, thread_running: true },
    "repairs/list_issues": { issues: [] }, "lovelace/info": { resource_mode: "storage" }, "lovelace/resources": o.resources.map((url, i) => ({ id: "r" + i, type: "module", url })),
    subscribe_trigger: undefined, subscribe_system_state: undefined, "config_entries/subscribe": undefined, "config_entries/flow/subscribe": undefined,
    "frontend/subscribe_extra_js": undefined, "labs/subscribe": undefined, "search/related": {}, "sensor/numeric_device_classes": { numeric_device_classes: ["temperature"] }
  };
  const UNKNOWN = { code: "unknown_command", message: "Unknown command." };
  // refusées aussi par un vrai serveur : énergie non configurée, partie serveur de Bubble Card absente
  const REFUSED = { "energy/get_prefs": { code: "not_found", message: "No prefs" }, "bubble_card_tools/list_modules": UNKNOWN };
  const DATA = /^(lovelace\/(config|config\/save|dashboards\/list|dashboards\/delete)|frontend\/(get|set)_(user|system)_data)$/;

  app.on("upgrade", (req, socket) => {
    if (refuse) return socket.destroy();
    const subs = [];
    const watching = new Map(); // dashboards : abonnement -> watcher
    const ws = websocket(req, socket, (text) => list(JSON.parse(text)).forEach(handle));
    const ok = (id, result) => ws.json({ id, type: "result", success: true, result: result === undefined ? null : result });
    const event = (id, e) => ws.json({ id, type: "event", event: e });
    sockets.add(ws);
    socket.on("close", () => {
      sockets.delete(ws);
      server.subs = server.subs.filter((x) => !subs.includes(x));
      watching.forEach((x) => server.watchers.delete(x));
    });

    // abonnements : réponse, puis valeur actuelle, puis chaque changement
    const SUBSCRIBE = {
      // tout enregistrement d'un dashboard est annoncé à toutes les pages, même à celle qui l'a fait
      subscribe_events: (id, msg) => {
        if (msg.event_type !== "lovelace_updated") return;
        const context = { id: "c", parent_id: null, user_id: null };
        watching.set(id, { all: true, updated: (urlPath) => event(id, { event_type: msg.event_type, data: { url_path: urlPath || null }, origin: "LOCAL", time_fired: new Date().toISOString(), context }) });
        server.watchers.add(watching.get(id));
      },
      unsubscribe_events: (_id, msg) => {
        server.watchers.delete(watching.get(msg.subscription));
        watching.delete(msg.subscription);
      },
      subscribe_entities: (id) => {
        event(id, { a: Object.fromEntries(Object.entries(ENTITIES).map(([k, v]) => [k, Object.assign({ c: "c1", lc: now() }, v, { s: states[k] })])) });
        watchers.push((e) => event(id, e));
      },
      subscribe_condition: (id, msg) => {
        let last;
        const tell = () => {
          const result = met(msg.condition || msg.conditions);
          if (result !== last) event(id, { result });
          last = result;
        };
        tell();
        watchers.push(tell);
      },
      render_template: (id, msg) => event(id, { result: String(msg.template), listeners: { all: false, domains: [], entities: [], time: false } }),
      "persistent_notification/subscribe": (id) => event(id, { type: "current", notifications: {} }),
      "frontend/subscribe_user_data": (id, msg) => event(id, { value: ((server.users[USER.id] || {})[msg.key]) || null }),
      "frontend/subscribe_system_data": (id, msg) => {
        const sub = { key: msg.key, cb: (e) => event(id, e) };
        server.subs.push(sub);
        subs.push(sub);
        event(id, { value: server.system[msg.key] === undefined ? null : server.system[msg.key] });
      }
    };

    const handle = async (msg) => {
      const { id, type } = msg;
      if (type === "auth") return ws.json({ type: "auth_ok", ha_version: o.ha });
      if (type === "ping") return ws.json({ id, type: "pong" });
      if (type === "get_panels") return ok(id, panels());
      if (type in FIXED) return ok(id, FIXED[type]);
      if (SUBSCRIBE[type]) {
        ok(id);
        return SUBSCRIBE[type](id, msg);
      }
      let error = REFUSED[type] || UNKNOWN;
      if (DATA.test(type)) {
        const rest = Object.assign({}, msg);
        delete rest.id;
        try {
          return ok(id, await server.handle(rest, USER));
        } catch (e) {
          error = e.error || e;
        }
      } else if (!REFUSED[type]) unknown.add(type);
      return ws.json({ id, type: "result", success: false, error });
    };
    return ws.json({ type: "auth_required", ha_version: o.ha });
  });

  return new Promise((ready) => app.listen(0, "127.0.0.1", () => ready({
    url: "http://127.0.0.1:" + app.address().port,
    unknown,
    // change l'état d'une entité, comme Home Assistant
    setState(entity, state) {
      states[entity] = state;
      watchers.forEach((tell) => tell({ c: { [entity]: { "+": { s: state, lc: now(), c: "c2" } } } }));
    },
    // coupe la connexion pendant ms
    cut(ms) {
      refuse = true;
      sockets.forEach((x) => x.close());
      setTimeout(() => { refuse = false; }, ms);
    },
    stop() {
      sockets.forEach((x) => x.close());
      app.close();
      app.closeAllConnections();
    }
  })));
}

module.exports = { start };
