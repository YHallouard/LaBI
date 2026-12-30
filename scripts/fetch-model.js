#!/usr/bin/env node
/**
 * Remplit `modules/reading-model/ios/model/` avec le modèle décrit par
 * `model.lock.json` : dépôt Hugging Face, commit exact, sha256 de chaque fichier.
 *
 *   npm run model                        # d'après model.lock.json
 *   MODEL_DIR=/chemin/export npm run model   # un export local, pour essayer
 *   npm run model -- --update <commit>   # réécrit les sha256 pour ce commit
 */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const lockPath = path.join(root, "model.lock.json");
const target = path.join(root, "modules", "reading-model", "ios", "model");
const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));

const sha256 = (data) => crypto.createHash("sha256").update(data).digest("hex");

async function download(revision, name) {
  const url = `https://huggingface.co/${lock.repo}/resolve/${revision}/${name}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} : ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

function write(name, data) {
  fs.mkdirSync(target, { recursive: true });
  fs.writeFileSync(path.join(target, name), data);
}

async function main() {
  const names = Object.keys(lock.files);
  const [flag, revision] = process.argv.slice(2);

  if (process.env.MODEL_DIR) {
    for (const name of names) {
      write(name, fs.readFileSync(path.join(process.env.MODEL_DIR, name)));
    }
    console.warn(`Local model from ${process.env.MODEL_DIR} (not pinned)`);
    return true;
  }
  if (!lock.repo) {
    fs.rmSync(target, { recursive: true, force: true });
    console.warn("No model published yet (model.lock.json: repo is null)");
    return false;
  }
  if (flag === "--update") lock.revision = revision;
  if (!/^[0-9a-f]{40}$/.test(lock.revision ?? "")) {
    throw new Error("model.lock.json: revision must be a 40-character commit");
  }

  for (const name of names) {
    const file = path.join(target, name);
    let data = fs.existsSync(file) ? fs.readFileSync(file) : null;
    if (flag === "--update" || !data || sha256(data) !== lock.files[name]) {
      data = await download(lock.revision, name);
    }
    if (flag === "--update") lock.files[name] = sha256(data);
    if (sha256(data) !== lock.files[name]) {
      throw new Error(`${name}: sha256 differs from model.lock.json`);
    }
    write(name, data);
    console.log(`${name} ok`);
  }
  if (flag === "--update") {
    fs.writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
  }
  return true;
}

// Un export local (MODEL_DIR) n'est pas épinglé : jamais dans une release.
module.exports = {
  isPinned: () => Boolean(lock.repo) && !process.env.MODEL_DIR,
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
