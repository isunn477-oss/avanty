#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve('public');
const report = { pages: 0, images: 0, missingAlt: [], externalBlankWithoutNoopener: [], scriptableLinks: [], duplicateIds: [], unnamedButtons: [], unlabeledControls: [] };

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { walk(file); continue; }
    if (!entry.name.endsWith('.html')) continue;
    report.pages++;
    const html = fs.readFileSync(file, 'utf8');
    const relative = path.relative(root, file);

    const ids = new Map();
    for (const match of html.matchAll(/\bid=["']([^"']+)["']/gi)) {
      const id = match[1];
      ids.set(id, (ids.get(id) || 0) + 1);
    }
    for (const [id, count] of ids) if (count > 1) report.duplicateIds.push({ page: relative, id, count });

    for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
      report.images++;
      if (!/\balt\s*=\s*(?:"[^"]*"|'[^']*')/i.test(match[0])) {
        report.missingAlt.push(relative + ': ' + match[0].slice(0, 140));
      }
    }
    const labelBlocks = [...html.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/gi)]
      .map(match => ({ start: match.index, end: match.index + match[0].length, html: match[0] }));
    for (const match of html.matchAll(/<(input|select|textarea)\b[^>]*>/gi)) {
      const tag = match[0], name = match[1].toLowerCase();
      const type = (tag.match(/\btype\s*=\s*(?:"([^"]*)"|'([^']*)')/i) || []).slice(1).find(Boolean) || '';
      if (name === 'input' && /^(hidden|submit|reset|button|image)$/i.test(type)) continue;
      const id = (tag.match(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/i) || []).slice(1).find(Boolean) || '';
      const aria = /\baria-label\s*=\s*(?:"[^"]+"|'[^']+')|\baria-labelledby\s*=\s*(?:"[^"]+"|'[^']+')/i.test(tag);
      const byFor = !!id && labelBlocks.some(label => {
        const matchFor = label.html.match(/\bfor\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        return matchFor && (matchFor[1] || matchFor[2]) === id;
      });
      const wrapped = labelBlocks.some(label => match.index >= label.start && match.index < label.end);
      if (!aria && !byFor && !wrapped) report.unlabeledControls.push(relative + ': ' + tag.slice(0, 160));
    }
    for (const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
      const attrs = match[1], body = match[2]
        .replace(/<script\b[\s\S]*?<\/script>/gi, '')
        .replace(/<style\b[\s\S]*?<\/style>/gi, '')
        .replace(/<svg\b[\s\S]*?<\/svg>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;|&#160;/gi, ' ')
        .replace(/\s+/g, ' ').trim();
      const aria = /\baria-label\s*=\s*(?:"[^"]+"|'[^']+')|\baria-labelledby\s*=\s*(?:"[^"]+"|'[^']+')|\btitle\s*=\s*(?:"[^"]+"|'[^']+')/i.test(attrs);
      if (!aria && !body) report.unnamedButtons.push(relative + ': ' + match[0].slice(0, 160));
    }

    for (const match of html.matchAll(/<a\b[^>]*>/gi)) {
      const tag = match[0];
      const href = (tag.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i) || []).slice(1).find(Boolean) || '';
      const target = (tag.match(/\btarget\s*=\s*(?:"([^"]*)"|'([^']*)')/i) || []).slice(1).find(Boolean) || '';
      const rel = (tag.match(/\brel\s*=\s*(?:"([^"]*)"|'([^']*)')/i) || []).slice(1).find(Boolean) || '';
      if (/^\s*javascript:/i.test(href)) report.scriptableLinks.push(relative + ': ' + href.slice(0, 100));
      if (target.toLowerCase() === '_blank' && !/\bnoopener\b/i.test(rel)) {
        report.externalBlankWithoutNoopener.push(relative + ': ' + href.slice(0, 140));
      }
    }
  }
}
walk(root);
if (report.pages < 10) throw new Error('HTML audit found too few generated pages: ' + report.pages);
if (report.missingAlt.length) throw new Error('Images without alt text: ' + JSON.stringify(report.missingAlt.slice(0, 20)));
if (report.externalBlankWithoutNoopener.length) throw new Error('External target=_blank links missing rel=noopener: ' + JSON.stringify(report.externalBlankWithoutNoopener.slice(0, 20)));
if (report.scriptableLinks.length) throw new Error('javascript: links found: ' + JSON.stringify(report.scriptableLinks.slice(0, 20)));
if (report.unlabeledControls.length) throw new Error('Form controls without accessible labels: ' + JSON.stringify(report.unlabeledControls.slice(0, 20)));
if (report.unnamedButtons.length) throw new Error('Buttons without accessible names: ' + JSON.stringify(report.unnamedButtons.slice(0, 20)));
console.log('AVANTY_HTML_ACCESSIBILITY_AUDIT=OK pages=' + report.pages + ' images=' + report.images);
console.log('AVANTY_HTML_DUPLICATE_IDS=' + report.duplicateIds.length);
console.log('AVANTY_HTML_NAMED_CONTROLS=OK');
console.log('AVANTY_HTML_NAMED_BUTTONS=OK');
if (report.duplicateIds.length) console.log('AVANTY_HTML_DUPLICATE_ID_SAMPLE=' + JSON.stringify(report.duplicateIds.slice(0, 12)));
