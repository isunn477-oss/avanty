'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const source=path.join(__dirname,'avanty-visual-overlay.js.gz.b64');
const runtime=path.join(__dirname,'.avanty-visual-overlay-runtime.cjs');
fs.writeFileSync(runtime,zlib.gunzipSync(Buffer.from(fs.readFileSync(source,'utf8').trim(),'base64')));
require(runtime);
