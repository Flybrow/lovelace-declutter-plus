"use strict";
// Charge le plugin en ouvrant ses fonctions internes aux tests (window.__dp). Rien n'est
// changé dans son code : une seule ligne est ajoutée à la fin de la copie en mémoire.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { pathToFileURL } = require("url");

const PLUGIN = path.resolve(process.env.PLUGIN_FILE || path.join(__dirname, "..", "..", "declutter-plus.js"));

const INTERNALS = [
  // stockage
  "saveShared", "loadLibrary", "libraryEntry", "libraries", "readTrash", "addToTrash", "copyLegacyToSystem", "versionSeen", "connectionBack",
  // utilisations et renommage
  "renameTemplateRefs", "renameCardsEverywhere", "countAllTemplateUsages", "nestedUses", "usageOf",
  // templates et variables
  "normalizeTemplate", "renderTemplate", "resolveVariables", "substitute", "asGrid",
  // brouillon
  "draftFromTemplate", "draftFromCard", "draftToRaw", "draftCards", "replaceDraftCard", "removeDraftCard", "insertDraftCard",
  "duplicateDraftCard", "moveDraftCard", "updateVarValues", "cardToEdit", "changeDraft", "rebaseDraft", "locateCard", "withChanges",
  // boîtes de dialogue et cartes
  "STRINGS", "previewBus", "openNativeCardDialog", "copyToHaClipboard", "findLovelace", "liveCards", "loadHelpers"
];

const compiled = new Map();

// Script prêt à être exécuté dans une page. file : autre version du plugin (comparaisons).
function pluginScript(file) {
  const from = path.resolve(file || PLUGIN);
  if (!compiled.has(from)) {
    const source = fs.readFileSync(from, "utf8");
    const end = source.lastIndexOf("})();");
    const missing = INTERNALS.filter((name) => !new RegExp("\\b(function|const|let) " + name + "\\b").test(source));
    const known = INTERNALS.filter((name) => !missing.includes(name));
    const code = source.slice(0, end) + "\n  window.__dp = {" + known.join(", ") + "};\n" + source.slice(end);
    compiled.set(from, { script: new vm.Script(code, { filename: pathToFileURL(from).href }), missing });
  }
  return compiled.get(from);
}

module.exports = { PLUGIN, INTERNALS, pluginScript };
