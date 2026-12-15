#!/usr/bin/env bash
set -euo pipefail
rm -rf public
mkdir -p public
cat .avanty-payload/part-* | base64 -d > /tmp/avanty-site.tar.xz
tar -xJf /tmp/avanty-site.tar.xz -C public
node - <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public');
const manifestPath = path.join(root, 'assets/avanty-image-credits.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const replacements = [];
let mapped = 0;
for (const item of manifest.items || []) {
  const source = new URL(item.source);
  const marker = '/wiki/File:';
  const idx = source.pathname.indexOf(marker);
  if (idx < 0) continue;
  const title = decodeURIComponent(source.pathname.slice(idx + marker.length));
  const endpoint = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(title);
  const original = endpoint;
  const thumbnail = endpoint + '?width=360';
  if (item.local_file) replacements.push([item.local_file, original]);
  if (item.thumbnail_file) replacements.push([item.thumbnail_file, thumbnail]);
  item.local_file = original;
  item.thumbnail_file = thumbnail;
  item.format = 'Wikimedia Commons · imagem remota';
  mapped++;
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
function walk(dir) {
  for (const ent of fs.readdirSync(dir, {withFileTypes:true})) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\.(html|js|css|json|xml)$/i.test(ent.name)) {
      let s = fs.readFileSync(p, 'utf8');
      for (const [a,b] of replacements) s = s.split(a).join(b);
      fs.writeFileSync(p, s);
    }
  }
}
walk(root);
console.log('IMAGES_MAPPED=' + mapped + '/' + (manifest.items || []).length);
NODE
test -f public/index.html
test -f public/assets/site.css
echo 'AVANTY_BUILD_OK'
