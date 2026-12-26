"use strict";
// Règles du projet : un seul fichier sans fuite globale, traductions et documents à jour ensemble
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { Server, client, verdict, run, PLUGIN, pluginScript } = require("../simulated");

const source = fs.readFileSync(PLUGIN, "utf8");
const root = path.join(__dirname, "..", "..");
const doc = (name) => fs.readFileSync(path.join(root, name), "utf8");
const only = (a, b) => a.filter((x) => !b.includes(x));

run("Projet", [
  ["fichier", async () => {
    const dom = new JSDOM("<!DOCTYPE html>", { runScripts: "outside-only" });
    const before = Object.getOwnPropertyNames(dom.window);
    pluginScript().script.runInContext(dom.getInternalVMContext());
    const added = only(Object.getOwnPropertyNames(dom.window), before).filter((x) => x !== "__dp");
    dom.window.close();
    const modules = source.split("\n").filter((l) => /^\s*(import|export)\b/.test(l));
    verdict("fichier", "Un seul fichier, sans import ni export ; window.customCards est la seule variable globale ajoutée", added.join() === "customCards" && !modules.length, { ajoutées: added, modules });
  }],
  ["traductions", async () => {
    const c = await client(new Server());
    const { en, fr } = c.dp.STRINGS;
    const start = source.indexOf("const STRINGS = ");
    const code = source.slice(0, start) + source.slice(source.indexOf("\n  };", start));
    const [a, b] = [Object.keys(en), Object.keys(fr)];
    const subs = (text) => (text.match(/\{\w+\}/g) || []).sort().join();
    const used = [...code.matchAll(/\bt(?:Sub)?\([^,()]*(?:\([^()]*\))?[^,()]*,\s*"(\w+)"/g)].map((m) => m[1]);
    const problems = {
      "absentes en français": only(a, b),
      "absentes en anglais": only(b, a),
      "variables différentes": a.filter((k) => fr[k] && subs(en[k]) !== subs(fr[k])),
      "jamais utilisées": a.filter((k) => !new RegExp("[\"']" + k + "[\"']").test(code)),
      "utilisées mais inconnues": only([...new Set(used)], a)
    };
    verdict("traductions", "Chaque texte existe en français et en anglais, avec les mêmes variables, et sert", a.length > 100 && Object.values(problems).every((x) => !x.length), problems);
  }],
  ["documents", async () => {
    // mêmes titres au même niveau, autant de points et de blocs de code dans les deux langues
    const shape = (text) => text.split("\n").reduce((out, line) => {
      const title = line.match(/^#{1,4} /);
      if (title) out.push(title[0].length - 1 + (/\d+\.\d+\.\d+/.test(line) ? " " + line.match(/\d+\.\d+\.\d+/)[0] : ""));
      else if (/^\s*(- |\d+\. |```\w)/.test(line)) out.push(line.match(/^\s*(- |\d+\. |```\w)/)[1].replace(/\d+/, "1"));
      return out;
    }, []);
    const gaps = [["README.md", "README.fr.md"], ["CHANGELOG.md", "CHANGELOG.fr.md"]].flatMap(([a, b]) => {
      const [x, y] = [shape(doc(a)), shape(doc(b))];
      const i = x.findIndex((v, k) => v !== y[k]);
      return x.length === y.length && i === -1 ? [] : [a + " / " + b + " : " + x.length + " et " + y.length + " éléments, premier écart " + i + " (" + x[i] + " / " + y[i] + ")"];
    });
    verdict("documents", "README et CHANGELOG : même contenu en français et en anglais (titres, points, exemples)", !gaps.length, gaps);
  }],
  ["version", async () => {
    const version = (source.match(/const VERSION = "([^"]+)"/) || [])[1];
    const last = ["CHANGELOG.md", "CHANGELOG.fr.md"].map((f) => (doc(f).match(/^## (\d+\.\d+\.\d+)/m) || [])[1]);
    verdict("version", "La dernière version décrite dans les CHANGELOG est celle du fichier", last.every((x) => x === version), { fichier: version, changelogs: last });
  }]
]);
