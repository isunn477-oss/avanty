'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const source=path.join(__dirname,'avanty-visual-overlay.js.gz.b64');
const runtime=path.join(__dirname,'.avanty-visual-overlay-runtime.cjs');
let script=zlib.gunzipSync(Buffer.from(fs.readFileSync(source,'utf8').trim(),'base64')).toString('utf8');
const currentResearchDeskOrder=['compare','question','reference','focus','briefing','hypothesis','country-profile','report'];
const tabOrderDeclaration=/(?:const|let|var)\\s+tabOrder\\s*=\\s*\\[[\\s\\S]*?\\]\\s*;/;
if(!tabOrderDeclaration.test(script))throw new Error('AVANTY overlay Research Desk tab order declaration not found.');
script=script.replace(tabOrderDeclaration,'const tabOrder='+JSON.stringify(currentResearchDeskOrder)+';');
script=script.replaceAll('01–10 order','01–08 order');
if(script.includes('Research desk tabs are not in their intended 01–10 order'))throw new Error('AVANTY overlay retains the retired ten-tab order assertion.');

const academyCondition=script.split('\n').find(line=>line.includes("type === 'academy'")&&line.includes('test(relative)'));
if(!academyCondition)throw new Error('AVANTY: regra de identificação da página principal da Academy não encontrada.');
script=script.replace(academyCondition,"  if (type === 'academy' && relative.split(path.sep).join('/') === 'academia/index.html') {");
fs.writeFileSync(runtime,script);
require(runtime);
