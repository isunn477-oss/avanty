#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const route = path.join("public", "biblioteca", "index.html");
if (!fs.existsSync(route)) {
  throw new Error("Biblioteca route is missing before the retired-label audit.");
}

const replacement = "AUTORES EM PERSPECTIVA · FORMAÇÃO";
let html = fs.readFileSync(route, "utf8");
const retiredLabel = /CADERNO DE AUTORES(?:\s*·\s*FORMAÇÃO)?/gi;
const matches = [...html.matchAll(retiredLabel)].length;

if (matches > 0) {
  html = html.replace(retiredLabel, replacement);
}

if (/CADERNO DE AUTORES/i.test(html)) {
  throw new Error("Retired Caderno de autores label remains in the generated Biblioteca page.");
}

fs.writeFileSync(route, html);
console.log("AVANTY_CADERNO_VISIBLE_LABEL_AUDIT=OK replaced=" + matches);
