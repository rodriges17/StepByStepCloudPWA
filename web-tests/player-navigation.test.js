import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {createPlayerView} from '../pwa/player-view.js';

async function fixture({android=false,native=false}={}) {
 const win=new Window({url:'https://example.test/pwa/'});
 win.document.body.innerHTML=await readFile(new URL('../pwa/index.html',import.meta.url),'utf8');
 const style=win.document.createElement('style');style.textContent=await readFile(new URL('../pwa/styles.css',import.meta.url),'utf8');win.document.head.append(style);
 if(android)Object.defineProperty(win.navigator,'userAgent',{value:'Mozilla/5.0 (Linux; Android 15) Chrome/130'});
 const screen=win.document.querySelector('#playerScreen');screen.hidden=false;win.document.body.classList.add('playing-screen');
 const video=win.document.querySelector('#learningVideo');
 const platform=native?{setFullscreen(value){win.nativeFullscreen=value;}}:null;
 const view=createPlayerView({screen,video,native:()=>platform, seekBy: seconds => {
  video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + seconds));
 }});
 return {win,screen,view,close:()=>win.happyDOM.abort()};
}

test('an open figure hides all main navigation in normal mode and restores the overview navigation on close',async()=>{
 const {win,screen,close}=await fixture();try{
  for(const nav of win.document.querySelectorAll('.bottom-nav'))assert.equal(win.getComputedStyle(nav).display,'none');
  screen.hidden=true;win.document.body.classList.remove('playing-screen');
  assert.notEqual(win.getComputedStyle(win.document.querySelector('body > .bottom-nav')).display,'none');
 }finally{await close();}
});

test('Android PWA keeps browser system navigation by using app fullscreen without requesting immersive browser fullscreen',async()=>{
 const {win,screen,view,close}=await fixture({android:true});try{
  let requested=false;screen.requestFullscreen=async()=>{requested=true;};
  await view.enter();
  assert.equal(view.full,true);
  assert.equal(requested,false,'browser fullscreen would hide the Android navigation bar');
  assert.equal(screen.querySelector('.player-bottom').inert,true);
  await view.exit({history:false});
  assert.equal(view.full,false);
 }finally{await close();}
});

for(const native of [false,true])test(`${native?'native Android':'PWA'} Back hides the revealed menu before leaving fullscreen and preserves media state`,async()=>{
 const {win,screen,view,close}=await fixture({android:true,native});try{
  const video=screen.querySelector('video');video.currentTime=3;video.playbackRate=.5;
  await view.enter();
  assert.equal(screen.querySelector('.player-bottom').inert,true);
  win.document.dispatchEvent(new win.KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));
  assert.equal(screen.querySelector('.player-bottom').inert,false);
  assert.equal(view.back(),true);
  assert.equal(view.full,true,'first Back should only hide the menu');
  assert.equal(screen.querySelector('.player-bottom').inert,true);
  assert.equal(view.back(),true);
  assert.equal(view.full,false);
  assert.equal(video.currentTime,3);assert.equal(video.playbackRate,.5);
  assert.equal(view.back(),false,'normal player delegates closing the figure to its owner');
 }finally{await close();}
});


test('tapping a running video reveals just the timeline and playback buttons', async t => {
 t.mock.timers.enable({apis:['setTimeout']});
 const {win,screen,close}=await fixture();
 try {
  const video=screen.querySelector('video');
  Object.defineProperties(video,{readyState:{value:4},paused:{value:false}});
  const stage=screen.querySelector('.video-stage');
  stage.getBoundingClientRect=()=>({left:0,width:360});
  function tap(){
   for(const type of ['pointerdown','pointerup']) stage.dispatchEvent(new win.PointerEvent(type,{pointerId:1,isPrimary:true,clientX:180,clientY:100,bubbles:true}));
   t.mock.timers.tick(310);
  }
  tap();
  assert.equal(screen.querySelector('.player-bottom').inert,true);
  assert.equal(screen.querySelector('.video-stage #seek')?.closest('.timeline').hidden,false);
  assert.equal(screen.querySelector('button[aria-label="Video pausieren"]')?.hidden,false);
  assert.equal(screen.querySelector('button[aria-label="5 Sekunden vor"]')?.hidden,false);
  assert.equal(video.paused,false);
  tap();
  assert.equal(screen.querySelector('#seek').closest('.timeline').hidden,true);
 } finally {await close();}
});


test('double tap seeks five seconds and each further tap adds five', async t => {
 t.mock.timers.enable({apis:['setTimeout']});
 const {win,screen,close}=await fixture();
 try {
  const video=screen.querySelector('video');
  Object.defineProperties(video,{readyState:{value:4},duration:{value:60}});
  video.currentTime=20;
  const stage=screen.querySelector('.video-stage');
  stage.getBoundingClientRect=()=>({left:0,width:360});
  function tap(x){
   for(const type of ['pointerdown','pointerup']) stage.dispatchEvent(new win.PointerEvent(type,{pointerId:1,isPrimary:true,clientX:x,clientY:100,bubbles:true}));
   t.mock.timers.tick(80);
  }
  tap(300); tap(300);
  assert.equal(video.currentTime,25);
  tap(300);
  assert.equal(video.currentTime,30);
  const right=screen.querySelector(".player-seek-button[data-side=right]");
  assert.equal(right.hidden,false);
  assert.equal(right.textContent,"+10 s");
  tap(300);
  assert.equal(video.currentTime,35);
  assert.equal(right.textContent,"+15 s");
  t.mock.timers.tick(310);
  assert.equal(screen.querySelector('.player-bottom').inert,false);
  tap(60); tap(60); tap(60);
  assert.equal(right.textContent,"+5 s");
  assert.equal(screen.querySelector(".player-seek-button[data-side=left]").textContent,"−10 s");
  assert.equal(video.currentTime,25);
 } finally {await close();}
});

test('direct seek presses accumulate through 300 ms and reset after 700 ms or a reversal', async t => {
  t.mock.timers.enable({apis:['setTimeout','Date']});
  const {win,screen,close}=await fixture();
  try {
    const video=screen.querySelector('video');
    Object.defineProperties(video,{readyState:{value:4},duration:{value:60}});
    video.currentTime=20;
    const stage=screen.querySelector('.video-stage');
    stage.getBoundingClientRect=()=>({left:0,width:360});
    for (const type of ['pointerdown','pointerup']) {
      stage.dispatchEvent(new win.PointerEvent(type,{pointerId:1,isPrimary:true,clientX:300,clientY:100,bubbles:true}));
    }
    t.mock.timers.tick(301);
    const right=screen.querySelector('[aria-label="5 Sekunden vor"]');
    const left=screen.querySelector('[aria-label="Im Video 5 Sekunden zurück"]');
    assert.equal(right.hidden,false);
    right.click();
    assert.equal(video.currentTime,25);
    t.mock.timers.tick(300);
    right.click();
    assert.equal(right.textContent,'+10 s');
    assert.equal(video.currentTime,30);
    t.mock.timers.tick(301);
    right.click();
    assert.equal(right.textContent,'+5 s');
    right.click();
    left.click();
    assert.equal(right.textContent,'+5 s');
    assert.equal(left.textContent,'−5 s');
    left.click();
    t.mock.timers.tick(699);
    assert.equal(left.textContent,'−10 s');
    t.mock.timers.tick(1);
    assert.equal(left.textContent,'−5 s');
  } finally { await close(); }
});
