'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve('public'),assets=path.join(root,'assets');
const cssSource=path.resolve('experiences/premium-revolution.css');
const jsSource=path.resolve('experiences/premium-revolution.js');
if(!fs.existsSync(cssSource)||!fs.existsSync(jsSource))throw new Error('AVANTY premium design sources are missing.');
fs.mkdirSync(assets,{recursive:true});
const version='avanty-premium-20261221-2';
fs.copyFileSync(cssSource,path.join(assets,'avanty-premium.css'));
fs.copyFileSync(jsSource,path.join(assets,'avanty-premium.js'));
execFileSync(process.execPath,['--check',jsSource],{stdio:'inherit'});
console.log('AVANTY_PREMIUM_JS_SYNTAX=OK');
const experienceJsSource=path.resolve('experiences/av-experiences.js');
if(!fs.existsSync(experienceJsSource))throw new Error('AVANTY interactive graph source is missing.');
execFileSync(process.execPath,['--check',experienceJsSource],{stdio:'inherit'});
const experienceJs=fs.readFileSync(experienceJsSource,'utf8');
const graphRendererMarkers=['av-graph-flow','av-graph-node-glow','av-graph-edge-label','av-graph-edge-group','av-graph-node-image','function initFormationMap','function initFormationSequence'];
for(const marker of graphRendererMarkers)if(!experienceJs.includes(marker))throw new Error('AVANTY thinker graph renderer check missing '+marker);
const systemRendererMarkers=['av-system-grid','av-system-arrow','av-system-edge-group','av-sys¶»§q«^