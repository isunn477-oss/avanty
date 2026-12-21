'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = process.env.AVANTY_ROOT || process.cwd();
const htmlFile = path.join(root, 'public/pensadores/perfis.html');
const jsFile = path.join(root, 'public/assets/thinkers.js');
if (!fs.existsSync(htmlFile)) throw new Error('AVANTY: página de perfis não encontrada: ' + htmlFile);
let html = fs.readFileSync(htmlFile, 'utf8');
const indexOpen = '<div class="thinker-index" id="thinkerIndex">';
const indexStart = html.indexOf(indexOpen);
if (indexStart < 0) throw new Error('AVANTY: índice de pensadores não encontrado.');
const indexBodyStart = indexStart + indexOpen.length;
const indexEnd = html.indexOf('</div>', indexBodyStart);
if (indexEnd < 0) throw new Error('AVANTY: fechamento do índice não encontrado.');
function decodeEntities(value) {
  return value.replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>');
}
function plainText(value) {
  return decodeEntities(value.replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ').trim()).replace(/\s+/g, ' ').trim();
}
function escapeAttribute(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
const profiles = [];
const articlePattern = /<article\b([^>]*)>([\s\S]*?)<\/article>/gi;
for (const match of html.matchAll(articlePattern)) {
  const attrs = match[1];
  if (!/\bclass\s*=\s*["'][^"']*\barticle\b[^"']*["']/i.test(attrs)) continue;
  const id = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1];
  const content = match[2];
  const name = plainText(content.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/i)?.[1] || '');
  if (id && name) profiles.push({ id, name, content });
}
if (!profiles.length) throw new Error('AVANTY: nenhum perfil foi encontrado.');
const profileIds = new Set(profiles.map(profile => profile.id));
if (profileIds.size !== profiles.length) throw new Error('AVANTY: IDs duplicados entre perfis.');
const currentIndex = html.slice(indexBodyStart, indexEnd);
const currentLinks = [...currentIndex.matchAll(/<a\b([^>]*)>[\s\S]*?<\/a>/gi)].map(match => ({
  id: match[1].match(/\bhref\s*=\s*["']#([^"']+)["']/i)?.[1] || ''
}));
const seen = new Set();
for (const link of currentLinks) {
  if (!link.id) throw new Error('AVANTY: item do índice sem âncora interna.');
  if (!profileIds.has(link.id)) throw new Error('AVANTY: perfil inexistente: #' + link.id);
  if (seen.has(link.id)) throw new Error('AVANTY: perfil duplicado no índice: #' + link.id);
  seen.add(link.id);
}
const missing = profiles.filter(profile => !seen.has(profile.id));
const newLinks = missing.map(profile => {
  const searchable = plainText(profile.content);
  const data = escapeAttribute((profile.name + ' ' + profile.id.replace(/-/g, ' ') + ' ' + searchable)
    .toLocaleLowerCase('pt-BR'));
  return '<a href="#' + profile.id + '" data-thinker="' + data + '"><span>' +
    escapeAttribute(profile.name) + '</span><i></i></a>';
}).join('');
if (newLinks) html = html.slice(0, indexEnd) + newLinks + html.slice(indexEnd);
const finalIndexStart = html.indexOf(indexOpen) + indexOpen.length;
const finalIndexEnd = html.indexOf('</div>', finalIndexStart);
const finalIndex = html.slice(finalIndexStart, finalIndexEnd);
const finalIds = [...finalIndex.matchAll(/<a\b([^>]*)>/gi)].map(match =>
  match[1].match(/\bhref\s*=\s*["']#([^"']+)["']/i)?.[1] || '');
if (finalIds.length !== profiles.length || new Set(finalIds).size !== profiles.length) {
  throw new Error('AVANTY: índice incompleto (' + finalIds.length + ' links para ' + profiles.length + ' perfis).');
}
for (const id of profileIds) if (!finalIds.includes(id)) throw new Error('AVANTY: perfil sem entrada: ' + id);
fs.writeFileSync(htmlFile, html);
if (fs.existsSync(jsFile)) {
  let js = fs.readFileSync(jsFile, 'utf8');
  const original = "const v=q.value.toLocaleLowerCase('pt-BR').trim();items.forEach(a=>a.hidden=!a.dataset.thinker.includes(v))";
  const replacement = [
    "const normalize=s=>String(s||'').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');",
    "const v=normalize(q.value);",
    "items.forEach(a=>a.hidden=!normalize((a.dataset.thinker||'')+' '+a.textContent).includes(v))"
  ].join('');
  if (js.includes(original)) {
    js = js.replace(original, replacement);
    fs.writeFileSync(jsFile, js);
  } else if (!js.includes("normalize('NFD')")) {
    throw new Error('AVANTY: implementação de busca não reconhecida.');
  }
}
console.log('AVANTY_THINKER_INDEX=OK profiles=' + profiles.length + ' indexed=' + finalIds.length +
  ' added=' + missing.length + ' accent_insensitive=true');
