"use strict";
// Résultat court des tests : échecs, défauts connus, informations, puis le total
module.exports = async function* reporter(source) {
  const start = Date.now();
  const bugs = [];
  const notes = [];
  const parents = new Set(); // fichiers dont le test en cours a des contrôles, déjà comptés
  let passed = 0;
  let failed = 0;
  for await (const { type, data } of source) {
    if (type === "test:stderr") notes.push(data.message.trim().slice(0, 400));
    if (type === "test:diagnostic" && data.file) notes.push(data.message);
    if (type !== "test:pass" && type !== "test:fail") continue;
    if (data.nesting) parents.add(data.file);
    const error = data.details && data.details.error;
    const parent = !data.nesting && parents.delete(data.file);
    if (parent && (type === "test:pass" || (error && error.failureType === "subtestsFailed"))) continue;
    if (data.todo !== undefined) bugs.push(data.name);
    else if (type === "test:pass") passed++;
    else {
      failed++;
      const cause = (error && error.cause) || error || {};
      yield "\n✖ " + data.name + (/suite\.js$/.test(data.file) ? "" : "\n  " + data.file) + "\n  " + String(cause.message || cause).slice(0, 3000).replace(/\n/g, "\n  ") + "\n";
    }
  }
  if (notes.length) yield "\n" + notes.map((x) => "  " + x).join("\n") + "\n";
  if (bugs.length) yield "\n" + bugs.length + " défaut(s) connu(s), pas encore corrigé(s) :\n" + bugs.map((x) => "  - " + x).join("\n") + "\n";
  yield "\n" + (failed ? "✖ " + failed + " échec(s), " : "✔ ") + passed + " contrôles réussis en " + Math.round((Date.now() - start) / 1000) + " s\n";
};
