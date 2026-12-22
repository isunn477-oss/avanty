'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const source=path.join(__dirname,'avanty-visual-overlay.js.gz.b64');
const runtime=path.join(__dirname,'.avanty-visual-overlay-runtime.cjs');
let script=zlib.gunzipSync(Buffer.from(fs.readFileSync(source,'utf8').trim(),'base64')).toString('utf8');
const currentResearchDeskOrder=['compare','question','reference','focus','briefing','hypothesis','country-profile','report'];
const oldOrderAssertion="if (tabOrder.some((id,index)=>scopedTabs[index]!==id)) throw new Error('Research desk tabs are not in their intended 01–10 order')";
const orderAssertionCount=script.split(oldOrderAssertion).length-1;
if(!orderAssertionCount)throw new Error('AVANTY overlay legacy Research Desk order assertion not found.');
const newOrderAssertion="if (scopedTabs.length!==8 || "+JSON.stringify(currentResearchDeskOrder)+".some((id,index)=>scopedTabs[index]!==id)) throw new Error('Research desk tabs are not in their intended 01–08 order')";
script=script.replaceAll(oldOrderAssertion,newOrderAssertion);
if(script.includes(oldOrderAssertion))throw new Error('AVANTY overlay legacy ten-tab assertion remains.');
console.log('AVANTY_OVERLAY_RESEARCH_DESK_ORDER_PATCH=OK occurrences='+orderAssertionCount);

const academyCondition=script.split('\n').find(line=>line.includes("type === 'academy'")&&line.includes('test(relative)'));
if(!academyCondition)throw new Error('AVANTY: regra de identificação da página principal da Academy não encontrada.');
script=script.replace(academyCondition,"  if (type === 'academy' && relative.split(path.sep).join('/') === 'academia/index.html') {");
fs.writeFileSync(runtime,script);
require(runtime);
