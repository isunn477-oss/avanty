#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const route = path.join("public", "biblioteca", "index.html");
if (!fs.existsSync(route)) {
  throw new Error("Biblioteca route is missing before the retired-label audit.");
}

const previous = "CADERNO DE AUTORES · FORMAÇÃO";
const replacement = "AUTORES EM PERSPECTIVA · FORMAÇÃO";
let html = fs.readFileSync(route, "utf8");

if (!html.includes(previous)) {
  throw new Error("Expected retired Caderno label was not found; verify the canonical source before proceeding.");
}

html = html.replaceAll(previous, replacement);

if (html.includes("CADERNO DE AUTORES") || !html.includes(replacement)) {
  throw new Error("Retired Caderno label remains or replacement was not applied.");
}

fs.writeFileSync(route, html);
console.log("AVANTY_CADERNO_VISIBLE_LABEL_REMOVED=OK");
