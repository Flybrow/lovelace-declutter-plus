"use strict";
// Interfaces officielles de Home Assistant (paquet home-assistant-frontend de PyPI) : chaque
// version est téléchargée une fois, son empreinte est vérifiée, et ses fichiers sont rangés
// dans .cache/. Rien n'en est exécuté ici : ils sont seulement servis au navigateur de test.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");
const VERSIONS = require("./versions.json");

const CACHE = path.join(__dirname, "..", ".cache", "frontend");
const KEPT = /^hass_frontend\/(index\.html|frontend_latest\/|static\/)/; // utiles à un navigateur récent
const USELESS = /\.(gz|br|map|LICENSE\.txt)$|\/translations\/(.*\/)?(?!en-|fr-)[^/]*\.json$/;

async function download({ frontend: number, sha256 }) {
  const found = await fetch("https://pypi.org/pypi/home-assistant-frontend/" + number + "/json");
  if (!found.ok) throw new Error("PyPI répond " + found.status + " pour la version " + number);
  const file = (await found.json()).urls.find((x) => x.digests.sha256 === sha256);
  if (!file) throw new Error("paquet " + number + " : l'empreinte attendue n'est pas proposée par PyPI");
  console.log("Téléchargement de l'interface " + number + " (" + Math.round(file.size / 1e6) + " Mo)…");
  const data = Buffer.from(await (await fetch(file.url)).arrayBuffer());
  const hash = crypto.createHash("sha256").update(data).digest("hex");
  if (hash !== sha256) throw new Error("paquet " + number + " : empreinte inattendue (" + hash + ")");
  return data;
}

// Archive zip : appelle save(nom, contenu) pour chaque fichier retenu
function unzip(data, keep, save) {
  let end = data.length - 22;
  while (end >= 0 && data.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("archive illisible");
  let at = data.readUInt32LE(end + 16);
  for (let i = data.readUInt16LE(end + 10); i > 0; i--) {
    const [method, size] = [data.readUInt16LE(at + 10), data.readUInt32LE(at + 20)];
    const [nameSize, extra, comment] = [28, 30, 32].map((k) => data.readUInt16LE(at + k));
    const header = data.readUInt32LE(at + 42);
    const name = data.toString("utf8", at + 46, at + 46 + nameSize);
    at += 46 + nameSize + extra + comment;
    if (name.endsWith("/") || !keep(name)) continue;
    const from = header + 30 + data.readUInt16LE(header + 26) + data.readUInt16LE(header + 28);
    const packed = data.subarray(from, from + size);
    save(name, method ? zlib.inflateRawSync(packed) : packed);
  }
}

// Dossier de l'interface d'une version ("2026.12"), téléchargée si besoin
async function frontend(version) {
  const wanted = VERSIONS[version];
  if (!wanted) throw new Error("version inconnue : " + version + " (connues : " + Object.keys(VERSIONS).join(", ") + ")");
  const folder = path.join(CACHE, wanted.frontend);
  const root = path.join(folder, "hass_frontend");
  if (fs.existsSync(path.join(folder, "complet"))) return root;
  const data = await download(wanted);
  fs.rmSync(folder, { recursive: true, force: true });
  unzip(data, (name) => KEPT.test(name) && !USELESS.test(name), (name, content) => {
    const file = path.normalize(path.join(folder, name));
    if (!file.startsWith(root + path.sep)) throw new Error("nom de fichier suspect : " + name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  });
  fs.writeFileSync(path.join(folder, "complet"), "");
  return root;
}

// Extension installée à côté de Declutter Plus dans certains scénarios : fichier publié, gardé
// lui aussi dans .cache/ après vérification de son empreinte
const EXTENSIONS = {
  "bubble-card.js": { url: "https://raw.githubusercontent.com/Clooos/Bubble-Card/v3.4.3/dist/bubble-card.js", sha256: "51b54894e51624d8a4596a576ad82b084df69cc7c9473aeaa167f255e01fb396" }
};
async function extension(name) {
  const { url, sha256 } = EXTENSIONS[name];
  const file = path.join(CACHE, name);
  const hash = (data) => crypto.createHash("sha256").update(data).digest("hex");
  if (fs.existsSync(file) && hash(fs.readFileSync(file)) === sha256) return file;
  const found = await fetch(url);
  const data = Buffer.from(await found.arrayBuffer());
  if (hash(data) !== sha256) throw new Error(name + " : empreinte inattendue (réponse " + found.status + ")");
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(file, data);
  return file;
}

module.exports = { VERSIONS, frontend, extension };
