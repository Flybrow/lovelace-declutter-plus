"use strict";
// Connexion au faux serveur : directe, ou par la vraie bibliothèque WebSocket de Home Assistant
// (home-assistant-js-websocket) pour les essais de coupure.
const { clone, wait } = require("./tools");

const valueOf = (server, key) => ({ value: key in server.system ? clone(server.system[key]) : null });

const updateEvent = (urlPath) => ({ event_type: "lovelace_updated", data: { url_path: urlPath }, origin: "LOCAL" });

function directConnection(server, user) {
  return {
    sendMessagePromise: (msg) => server.handle(clone(msg), user),
    // seul lovelace_updated est simulé
    subscribeEvents: async (cb) => {
      await wait(server.latency({ type: "subscribe_events" }, user));
      const failure = server._failure({ type: "subscribe_events" });
      if (failure) throw failure;
      return server.onUpdated(user, (urlPath) => cb(updateEvent(urlPath)));
    },
    subscribeMessage: async (cb, msg) => {
      await wait(server.latency(msg, user));
      const failure = server._failure(msg);
      if (failure) throw failure;
      const sub = { key: msg.key, user: user.id, cb: (event) => setTimeout(() => cb(event), server.back(user)) };
      server.subs.push(sub);
      cb(valueOf(server, msg.key));
      return () => server.subs.splice(server.subs.indexOf(sub), 1);
    }
  };
}

// link.cut(ms) coupe la connexion pendant ms ; link.when(test, ms) la coupe à l'envoi d'un
// message précis, qui est perdu ; avec received, le serveur l'a reçu : seule la réponse est perdue.
async function realConnection(server, user) {
  const lib = await import("home-assistant-js-websocket");
  const link = { up: true, socket: null, rule: null };
  link.cut = (ms) => {
    link.up = false;
    if (link.socket) link.socket.close();
    if (ms) setTimeout(() => { link.up = true; }, ms);
  };
  link.when = (test, ms, received) => { link.rule = { test, ms, received }; };
  const createSocket = async () => {
    if (!link.up) throw 1; // ERR_CANNOT_CONNECT
    const listeners = { message: new Set(), close: new Set() };
    const subs = [];
    const ends = []; // arrêt des abonnements aux événements
    const socket = {
      OPEN: 1,
      readyState: 1,
      haVersion: "2026.12.3",
      addEventListener: (type, f) => listeners[type] && listeners[type].add(f),
      removeEventListener: (type, f) => listeners[type] && listeners[type].delete(f),
      close: () => {
        if (socket.readyState !== 1) return;
        socket.readyState = 3;
        subs.forEach((x) => server.subs.splice(server.subs.indexOf(x), 1));
        ends.forEach((end) => end());
        [...listeners.close].forEach((f) => f());
      },
      send: async (text) => {
        const msg = JSON.parse(text);
        const reply = (data) => {
          if (socket.readyState === 1) [...listeners.message].forEach((f) => f({ data: JSON.stringify(data) }));
        };
        if (link.rule && link.rule.test(msg)) {
          const { ms, received } = link.rule;
          link.rule = null;
          if (received) await server.handle(Object.assign({}, msg, { id: undefined }), user);
          setTimeout(() => link.cut(ms), 0);
          return;
        }
        if (msg.type === "subscribe_events") {
          await wait(server.latency(msg, user));
          ends.push(server.onUpdated(user, (urlPath) => reply({ id: msg.id, type: "event", event: updateEvent(urlPath) })));
          reply({ id: msg.id, type: "result", success: true, result: null });
          return;
        }
        if (msg.type === "frontend/subscribe_system_data") {
          await wait(server.latency(msg, user));
          const sub = { key: msg.key, cb: (event) => reply({ id: msg.id, type: "event", event }) };
          server.subs.push(sub);
          subs.push(sub);
          sub.cb(valueOf(server, msg.key));
          reply({ id: msg.id, type: "result", success: true, result: null });
          return;
        }
        const { id, ...rest } = msg;
        try {
          reply({ id, type: "result", success: true, result: await server.handle(rest, user) });
        } catch (error) {
          reply({ id, type: "result", success: false, error });
        }
      }
    };
    link.socket = socket;
    return socket;
  };
  return { conn: await lib.createConnection({ createSocket }), link };
}

module.exports = { directConnection, realConnection };
