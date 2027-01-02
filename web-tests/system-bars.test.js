import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// The browser is the external boundary; execute the actual appearance script.
function browser({standalone=true}={}) {
  const meta={content:'#17121f',setAttribute(name,value){this[name]=value;}};
  const safeAreas=new Map();
  const root={dataset:{theme:'dark'},style:{setProperty:(k,v)=>safeAreas.set(k,v),removeProperty:k=>safeAreas.delete(k)}};
  const classes=new Set();
  const player={hidden:true,classList:{contains:name=>classes.has(name)}};
  const header={backgroundColor:'rgb(241, 231, 221)'};
  const footer={backgroundColor:'rgb(248, 242, 234)'};
  const handlers={}, observers=[];
  const document={currentScript:{src:'https://example.test/pwa/appearance.js'},documentElement:root,
    querySelector(selector){if(selector.includes('theme-color')) return meta;if(selector.includes('heading')) return header;if(selector.includes('bottom-nav')) return footer;return null;},
    querySelectorAll(){return [];},getElementById:()=>player,addEventListener(name,fn){handlers[name]=fn;}};
  const window={};
  vm.runInNewContext(readFileSync(new URL('../pwa/appearance.js',import.meta.url),'utf8'),{
    URL,document,window,navigator:{userAgent:'Android'},matchMedia:()=>({matches:standalone}),
    localStorage:{getItem:()=>null,setItem(){}},getComputedStyle:e=>({backgroundColor:e?.backgroundColor||'rgb(248, 242, 234)',getPropertyValue:()=>classes.has('is-immersive')?'#000':'#271e19'}),
    MutationObserver:class {constructor(fn){observers.push(fn);}observe(){}},
    addEventListener(name,fn){handlers[name]=fn;}
  });
  handlers.DOMContentLoaded?.();
  const refresh=()=>observers.forEach(fn=>fn());
  return {meta,theme:window.stepAppearance,player,classes,refresh,document,safeAreas};
}

test('installed Android Terrakotta requests the matching header and player colours, then restores Dark',()=>{
  const {meta,theme,player,classes,refresh,safeAreas}=browser();
  theme.set('light');
  assert.equal(meta.content,'#f1e7dd');
  assert.equal(safeAreas.get('--android-navigation-bar-bg'),'#f8f2ea');
  player.hidden=false;refresh();
  assert.equal(meta.content,'#271e19');
  classes.add('is-immersive');refresh();
  assert.equal(meta.content,'#000000');
  classes.add('controls-visible');refresh();
  assert.equal(meta.content,'#271e19');
  classes.delete('controls-visible');refresh();
  assert.equal(meta.content,'#000000');
  player.hidden=true;refresh();
  assert.equal(meta.content,'#f1e7dd');
  theme.set('dark');
  assert.equal(meta.content,'#17121f');
});

test('browser mode keeps its previous single theme colour without PWA safe-area overrides',()=>{
  const {meta,theme,player,refresh,safeAreas}=browser({standalone:false});
  theme.set('light');player.hidden=false;refresh();
  assert.equal(meta.content,'#f8f2ea');
  assert.equal(safeAreas.size,0);
});
