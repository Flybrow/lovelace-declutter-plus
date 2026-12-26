"use strict";
// Écriture des tests : run(titre, [[nom, fonction], …]), et dans chaque fonction un ou
// plusieurs verdict(nom, ce qui est promis, rempli ?, détail affiché en cas d'échec).
// Une erreur JavaScript de la page qui n'est pas annoncée par allowError fait échouer le test.
const { test } = require("node:test");
const assert = require("node:assert");
const current = require("./current");

const show = (detail) => (typeof detail === "string" ? detail : JSON.stringify(detail, null, 2));

function verdict(name, promise, ok, detail) {
  current.checks.push({ name, promise, ok: !!ok, detail });
}

// Défaut connu, pas encore corrigé : signalé sans faire échouer. Le jour où il disparaît, le
// test échoue : remplacer alors knownBug par verdict, et le défaut ne pourra plus revenir.
function knownBug(name, promise, ok, detail) {
  current.checks.push({ name, promise, ok: !!ok, detail, bug: true });
}

// Erreur de page attendue par ce test (expression régulière)
function allowError(pattern) {
  current.allowed.push(pattern);
}

const idle = (quiet) => current.server.idle(quiet);

// Promesse rejetée que la page ne rattrape pas : traitée comme ses autres erreurs. Sans cela,
// node:test fait échouer le test sans tenir compte d'allowError.
let watching = false;
function watchRejections() {
  if (watching) return;
  watching = true;
  const others = process.listeners("unhandledRejection");
  process.removeAllListeners("unhandledRejection");
  process.on("unhandledRejection", (reason, promise) => {
    const page = current.pages[current.pages.length - 1];
    if (page) page.errors.push(String((reason && reason.stack) || reason));
    else others.forEach((fn) => fn(reason, promise));
  });
}

function run(title, tests) {
  for (const [name, fn] of tests) {
    test(title + " › " + name, async (t) => {
      watchRejections();
      current.reset();
      try {
        await fn();
        const errors = current.pages.flatMap((c) => c.errors).filter((e) => !current.allowed.some((x) => x.test(e)));
        if (errors.length) verdict(name + "-erreurs", "Aucune erreur JavaScript inattendue dans la page", false, errors);
        for (const check of current.checks) {
          if (check.bug) {
            if (process.env.DETAILS) t.diagnostic(check.name + " : " + JSON.stringify(check.detail));
            await t.test(check.name + " : " + check.promise, check.ok ? {} : { todo: true }, () => {
              assert.ok(!check.ok, "Défaut corrigé : remplacer knownBug par verdict dans ce test");
            });
            continue;
          }
          await t.test(check.name + " : " + check.promise, () => {
            assert.ok(check.ok, "Promesse non tenue : " + check.promise + "\n" + show(check.detail));
          });
        }
      } finally {
        current.pages.forEach((c) => c.close());
      }
    });
  }
}

module.exports = { run, verdict, knownBug, allowError, idle };
