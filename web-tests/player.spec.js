import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'block'});
async function openPlayer(page,count=1,names=null){
 await page.goto('/pwa/');await page.waitForFunction(()=>document.documentElement.dataset.appVersion);
 await page.evaluate(async ({count,names})=>{
  const storage=await import('/pwa/storage.js'),blob=await(await fetch('/web-tests/fixtures/clip.mp4')).blob();
  await storage.saveFigure({id:'player-contract',title:'Player',description:'Beschreibung',tags:[],status:'Neu'},Array.from({length:count},(_,i)=>({id:'player-video-'+i,name:names?.[i]??'Video '+(i+1),blob,confirmed:true,duration:6,width:320,height:180})));
  dispatchEvent(new Event('focus'));
 },{count,names});
 await page.locator('[data-figure-id="player-contract"] .card-main').click();
 await page.waitForFunction(()=>{const v=document.querySelector('#learningVideo');return v.readyState>=2&&v.videoWidth>0&&document.querySelector('#videoLoading').hidden;});
}
async function swipe(page,up=true){await page.mouse.move(180,up?480:280);await page.mouse.down();await page.mouse.move(180,up?280:480,{steps:5});await page.mouse.up();}
test('installed Android player synchronises terracotta bars with fullscreen controls', async ({page, browserName}) => {
 test.skip(browserName !== 'chromium', 'Android standalone appearance');
 await page.addInitScript(() => {
  const matchMedia = window.matchMedia.bind(window);
  window.matchMedia = query => query === '(display-mode: standalone)'
   ? {matches:true}
   : matchMedia(query);
  localStorage.setItem('step-by-step:appearance:/pwa/:v1', 'light');
 });

 await openPlayer(page);
 const themeColor = page.locator('meta[name="theme-color"]');
 const player = page.locator('#playerScreen');
 await expect(themeColor).toHaveAttribute('content', '#271e19');
 await expect(player).toHaveCSS('background-color', 'rgb(39, 30, 25)');
 await expect(page.locator('#videoStage')).toHaveCSS('background-color', 'rgb(0, 0, 0)');

 await page.locator('#fullscreen').click();
 await expect(themeColor).toHaveAttribute('content', '#000000');
 await swipe(page);
 await expect(themeColor).toHaveAttribute('content', '#271e19');
 await page.keyboard.press('Escape');
 await expect(themeColor).toHaveAttribute('content', '#000000');
 await page.goBack();
 await expect(themeColor).toHaveAttribute('content', '#271e19');

 await page.locator('#playerBack').click();
 await expect(player).toBeHidden();
 await expect(themeColor).toHaveAttribute('content', '#f1e7dd');
 await expect.poll(() => page.locator('html').evaluate(root => root.style.getPropertyValue('--android-navigation-bar-bg'))).toBe('#f8f2ea');
});
test('first frame remains paused and loading errors can be retried',async({page})=>{
 await openPlayer(page);await expect(page.locator('#learningVideo')).toHaveJSProperty('paused',true);
 await page.screenshot({path:test.info().outputPath('compact-player.png')});
 await expect(page.getByRole('button',{name:'Loop',exact:true})).toHaveCount(0);
 await page.locator('#learningVideo').evaluate(v=>v.dispatchEvent(new Event('error')));
 await page.getByRole('button',{name:'Erneut versuchen',exact:true}).click();
 await expect(page.locator('#videoLoading')).toBeHidden();await expect(page.locator('#playerError')).toBeHidden();
 await expect(page.getByRole('button',{name:'Video starten',exact:true})).toBeVisible();
 await expect(page.locator('#learningVideo')).toHaveJSProperty('paused',true);
});
test('denied browser fullscreen keeps custom controls and Back navigation',async({page})=>{
 await openPlayer(page,2);
 await page.evaluate(()=>{document.querySelector('#playerScreen').requestFullscreen=()=>Promise.reject(Error('denied'));document.querySelector('#learningVideo').webkitEnterFullscreen=()=>{throw Error('native video fallback must not be used');};});
 await page.locator('#speed').selectOption('0.5');await page.locator('#learningVideo').evaluate(v=>v.currentTime=.3);
 await page.locator('#fullscreen').click();await expect(page.locator('#playerScreen')).toHaveClass(/is-immersive/);
 await expect(page.locator('#playerScreen .screen-header')).toHaveJSProperty('inert',true);
 if(!/Android/i.test(await page.evaluate(()=>navigator.userAgent)))await expect(page.getByRole('status').filter({hasText:'Browserleisten'})).toBeVisible();
 const stage=await page.locator('#videoStage').boundingBox();await swipe(page);
 await expect(page.locator('#playerScreen .screen-header')).toHaveJSProperty('inert',false);
 expect(await page.locator('#videoStage').boundingBox()).toEqual(stage);
 await page.screenshot({path:test.info().outputPath('fullscreen-controls.png')});
 await expect(page.locator('#playerVideoChoice')).toBeVisible();await expect(page.locator('#playerDescription')).toBeHidden();
 await page.locator('#playerVideoChoice').click();await page.locator('#playerVideoDialog .player-video-option').nth(1).click();await expect(page.locator('#playerTitle')).toHaveText('Player');await expect(page.locator('#playerVideoChoice')).toContainText('Video 2 von 2');
 await page.keyboard.press('Escape');await expect(page.locator('#playerScreen')).toHaveClass(/is-immersive/);
 await expect(page.locator('#playerScreen .player-bottom')).toHaveJSProperty('inert',true);
 await page.keyboard.press('Escape');await expect(page.locator('#playerScreen')).not.toHaveClass(/is-immersive/);
 await expect(page.locator('#playerScreen')).toBeVisible();await expect(page.locator('#speed')).toHaveValue('0.5');
 await page.locator('#playerBack').click();await expect(page.locator('#playerScreen')).toBeHidden();
});
test('container fullscreen preserves state and hides controls on inactivity but not while scrubbing',async({page})=>{
 await openPlayer(page);
 await page.clock.install();await page.locator('#fullscreen').click();await swipe(page);
 await page.locator('#playPause').click();await expect(page.locator('#learningVideo')).toHaveJSProperty('paused',false);
 const seek=await page.locator('#seek').boundingBox();await page.mouse.move(seek.x+seek.width*.3,seek.y+seek.height/2);await page.mouse.down();
 await page.clock.fastForward(5000);await expect(page.locator('#playerScreen .screen-header')).toHaveJSProperty('inert',false);
 await page.mouse.up();await expect(page.locator('#learningVideo')).toHaveJSProperty('paused',false);await page.clock.fastForward(4100);await expect(page.locator('#playerScreen .screen-header')).toHaveJSProperty('inert',true);
 await page.mouse.click(185,300);await page.clock.fastForward(350);
 await expect(page.locator('#videoStage .timeline')).toBeVisible();
 await expect(page.locator('#learningVideo')).toHaveJSProperty('paused',false);
 await page.getByRole('button',{name:'Video pausieren',exact:true}).click();
 await expect(page.locator('#learningVideo')).toHaveJSProperty('paused',true);
 await page.keyboard.press('ArrowUp');await page.clock.fastForward(6000);await expect(page.locator('#playerScreen .screen-header')).toHaveJSProperty('inert',false);
 await page.locator('#seek').focus();await page.keyboard.press('ArrowDown');await expect(page.locator('#playerScreen .screen-header')).toHaveJSProperty('inert',false);
 await page.locator('#videoStage').focus();await page.keyboard.press('ArrowDown');await expect(page.locator('#playerScreen .screen-header')).toHaveJSProperty('inert',true);
 await page.keyboard.press('Escape');await expect(page.locator('#playerScreen')).toBeVisible();await expect(page.locator('#playerScreen')).not.toHaveClass(/is-immersive/);
});

test('browser Back leaves fullscreen before leaving the player and keeps position and A–B',async({page})=>{
 await openPlayer(page);await page.locator('#learningVideo').evaluate(v=>v.currentTime=1);await page.locator('#markA').click();
 await page.locator('#learningVideo').evaluate(v=>v.currentTime=3);await page.locator('#markB').click();
 await page.locator('#speed').selectOption('0.5');await page.locator('#fitCrop').click();
 await page.locator('#fullscreen').click();await page.goBack();
 await expect(page.locator('#playerScreen')).toBeVisible();await expect(page.locator('#playerScreen')).not.toHaveClass(/is-immersive/);
 await expect(page.locator('#speed')).toHaveValue('0.5');await expect(page.locator('#fitCrop')).toHaveText('Crop');
 expect(await page.locator('#learningVideo').evaluate(v=>v.currentTime)).toBeGreaterThanOrEqual(2.9);
 await expect(page.locator('#abStatus')).toHaveText('A 0:01 · B 0:03');
 await page.goBack();await expect(page.locator('#playerScreen')).toBeHidden();
});

test('double taps seek within A–B and accumulate feedback while paused play can be hidden',async({page})=>{
 await openPlayer(page);await page.clock.install();
 await expect(page.getByRole('button',{name:'Video starten',exact:true})).toBeVisible({timeout:1500});
 await page.locator('#learningVideo').evaluate(v=>v.currentTime=1);await page.locator('#markA').click();
 await page.locator('#learningVideo').evaluate(v=>v.currentTime=3);await page.locator('#markB').click();
 const b=await page.locator('#videoStage').boundingBox();const y=b.y+b.height*.3;
 await page.mouse.dblclick(b.x+b.width*.85,y,{delay:80});
 await expect(page.locator('#learningVideo')).toHaveJSProperty('currentTime',3);
 await expect(page.locator('#learningVideo')).toHaveJSProperty('paused',true);
 await page.mouse.dblclick(b.x+b.width*.85,y,{delay:80});await expect(page.locator('.player-seek-button[data-side=right]')).toHaveText('+15 s');
 await page.mouse.dblclick(b.x+b.width*.15,y,{delay:80});await expect(page.locator('#learningVideo')).toHaveJSProperty('currentTime',1);
 await expect(page.locator('#learningVideo')).toHaveJSProperty('seeking',false);
 await page.clock.fastForward(350);
 await page.mouse.click(b.x+b.width*.15,y);await page.clock.fastForward(350);await expect(page.locator('#videoStage .timeline')).toBeVisible();
 await page.mouse.click(b.x+b.width*.15,y);await page.clock.fastForward(350);await expect(page.getByRole('button',{name:'Video starten',exact:true})).toBeHidden();
});

test('fullscreen menu keeps browser safe area clear through rotation without moving video',async({page,browserName})=>{
 test.skip(browserName!=='chromium','Native browser safe-area emulation requires Chromium CDP');
 await openPlayer(page);await page.evaluate(()=>{document.querySelector('#playerScreen').requestFullscreen=()=>Promise.reject(Error('test viewport fallback'));});const cdp=await page.context().newCDPSession(page);
 await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:48}});
 await page.locator('#fullscreen').click();await page.keyboard.press('ArrowUp');
 const video=await page.locator('#videoStage').boundingBox();const button=await page.locator('#fullscreen').boundingBox();
 expect(button.y+button.height).toBeLessThanOrEqual(video.y+video.height-48-8);
 await page.keyboard.press('ArrowDown');expect(await page.locator('#videoStage').boundingBox()).toEqual(video);
 await page.setViewportSize({width:844,height:390});await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:0,right:48}});await page.keyboard.press('ArrowUp');
 const rotated=await page.locator('#fullscreen').boundingBox();expect(rotated.x+rotated.width).toBeLessThanOrEqual(844-48);
});

 test('changing video cancels delayed taps and loading errors hide the play affordance',async({page})=>{
 await openPlayer(page,2);await page.clock.install();
 const b=await page.locator('#videoStage').boundingBox();await page.mouse.click(b.x+b.width*.15,b.y+b.height*.3);
 await page.locator('#playerVideoChoice').click();await page.locator('#playerVideoDialog .player-video-option').nth(1).click();await page.clock.fastForward(400);
 await expect(page.getByRole('button',{name:'Video starten',exact:true})).toBeVisible();
 await page.mouse.dblclick(b.x+b.width*.15,b.y+b.height*.3,{delay:80});await expect(page.locator('.player-seek-button[data-side=left]')).toBeVisible();
 await page.locator('#fullscreen').click();await expect(page.locator('.player-seek-button[data-side=left]')).toBeHidden({timeout:100});
 await page.locator('#learningVideo').evaluate(v=>v.dispatchEvent(new Event('error')));
 await expect(page.getByRole('button',{name:'Video starten',exact:true})).toBeHidden();
 await expect(page.getByRole('button',{name:'Erneut versuchen',exact:true})).toBeVisible();
});

 test('Android PWA Back hides menu, exits fullscreen, then closes figure without showing the footer early',async({page,browserName})=>{
 test.skip(browserName!=='chromium','Android PWA fullscreen strategy');
 await openPlayer(page);
 await expect(page.locator('#playerScreen .bottom-nav')).toBeHidden();
 await page.locator('#fullscreen').click();
 expect(await page.evaluate(()=>document.fullscreenElement)).toBeNull();
 await expect(page.locator('#playerScreen .player-bottom')).toHaveJSProperty('inert',true);
 await page.keyboard.press('ArrowUp');await page.goBack();
 await expect(page.locator('#playerScreen')).toHaveClass(/is-immersive/);
 await expect(page.locator('#playerScreen .player-bottom')).toHaveJSProperty('inert',true);
 await page.goBack();await expect(page.locator('#playerScreen')).not.toHaveClass(/is-immersive/);
 await expect(page.locator('#playerScreen .bottom-nav')).toBeHidden();
 await page.goBack();await expect(page.locator('#playerScreen')).toBeHidden();
 await expect(page.locator('body > .bottom-nav')).toBeVisible();
});

test('header video picker keeps the figure title, a text-adjacent chevron and full names in the sheet',async({page})=>{
 const long='Rückansicht mit einer sehr ausführlichen Erklärung aller Schritte und Übergänge';
 await openPlayer(page,2,['Vorne',long]);
 const trigger=page.locator('#playerVideoChoice');
 await expect(page.locator('#playerTitle')).toHaveText('Player');
 await expect(trigger).toContainText('Video 1 von 2');
 expect((await trigger.boundingBox()).height).toBeGreaterThanOrEqual(44);
 const text=await page.locator('.player-video-label').boundingBox(),arrow=await page.locator('.player-video-chevron').boundingBox();
 expect(arrow.x-text.x-text.width).toBeCloseTo(8,0);
 await trigger.click();
 await expect(page.getByRole('button',{name:new RegExp(long)})).toBeVisible();
 await page.locator('#playerVideoDialog .player-video-option').nth(1).click();
 await expect(page.locator('#playerVideoDialog')).not.toBeVisible();
 await expect(trigger).toContainText(long);
 await expect(trigger).toBeFocused();
 await expect(page.locator('#playerTitle')).toHaveText('Player');
 const rotate=await page.locator('#rotatePlayer').boundingBox(),chevron=await page.locator('.player-video-chevron').boundingBox();
 expect(chevron.x+chevron.width).toBeLessThanOrEqual(rotate.x);
 await trigger.click();await page.goBack();
 await expect(page.locator('#playerVideoDialog')).not.toBeVisible();
 await expect(page.locator('#playerScreen')).toBeVisible();
 await page.locator('#playerBack').click();await expect(page.locator('#playerScreen')).toBeHidden();
});
test('a single-video figure has no video selection row',async({page})=>{
 await openPlayer(page);
 await expect(page.locator('#playerVideoChoice')).toBeHidden();
 await expect(page.locator('#playerTitle')).toHaveText('Player');
});
test('video selection remains operable while fullscreen controls would normally hide',async({page})=>{
 await openPlayer(page,2);await page.clock.install();
 await page.locator('#fullscreen').click();await page.keyboard.press('ArrowUp');
 await page.locator('#playPause').click();
 await page.locator('#playerVideoChoice').click();
 await page.clock.fastForward(5000);
 await expect(page.locator('#playerVideoDialog')).toBeVisible();
 await expect(page.locator('#playerScreen .screen-header')).toHaveJSProperty('inert',false);
 await page.getByRole('button',{name:'Videoauswahl schließen'}).click();
 await page.locator('#learningVideo').evaluate(v=>{v.pause();});
 await page.locator('#playPause').click();await page.clock.fastForward(4100);
 await expect(page.locator('#playerScreen .screen-header')).toHaveJSProperty('inert',true);
 await expect(page.locator('#playerVideoChoice')).toBeHidden();
 await expect(page.locator('#playerScreen .player-bottom')).toHaveJSProperty('inert',true);
 await page.keyboard.press('ArrowUp');
 await expect(page.locator('#playerVideoChoice')).toBeVisible();
});


test('the standalone timeline scrubs and stays visible while dragging a running video', async ({page,browserName}) => {
 await openPlayer(page);
 await page.clock.install();
 await page.locator('#speed').selectOption('0.25');
 await page.locator('#playPause').click();
 const stage=page.locator('#videoStage');
 const tapImage=async()=>{
  const box=await stage.boundingBox();
  await page.touchscreen.tap(box.x+box.width*.5, box.y+box.height*.25);
  await page.clock.fastForward(350);
 };
 await tapImage();
 await expect(page.locator('#learningVideo')).toHaveJSProperty('paused',false);
 await expect(page.locator('.player-bottom')).toBeHidden();
 const slider=stage.getByRole('slider',{name:'Videoposition'});
 const seek=await slider.boundingBox();
 const y=seek.y+seek.height/2;
 const start=seek.x+seek.width*.25, target=seek.x+seek.width*.65;
 const touch=browserName==='chromium' ? await page.context().newCDPSession(page) : null;
 if (touch) {
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:start,y}]});
  await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:target,y}]});
 } else {
  await page.mouse.move(start,y);
  await page.mouse.down();
  await page.mouse.move(target,y,{steps:5});
 }
 await page.clock.fastForward(3200);
 await expect(slider).toBeVisible();
 await expect(page.locator('#position')).toHaveText('0:03');
 await expect.poll(()=>page.locator('#learningVideo').evaluate(v=>v.currentTime)).toBeCloseTo(3.9,0);
 if (touch) await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 else await page.mouse.up();
 await expect(page.locator('#learningVideo')).toHaveJSProperty('paused',false);
 await page.clock.fastForward(3100);
 await expect(slider).toBeHidden();
 await tapImage();
 await expect(slider).toBeVisible();
 await tapImage();
 await expect(slider).toBeHidden();
 await expect(page.locator('#learningVideo')).toHaveJSProperty('paused',false);
});

test('a manually rotated player follows the timeline and seek gestures along the video', async ({page}) => {
 await openPlayer(page);
 await page.clock.install();
 await page.locator('#rotatePlayer').click();
 const slider=page.getByRole('slider',{name:'Videoposition'});
 const track=await slider.boundingBox();
 await page.mouse.click(track.x+track.width/2,track.y+track.height*.35);
 await expect(page.locator('#position')).toHaveText('0:02');
 const stage=await page.locator('#videoStage').boundingBox();
 await page.mouse.dblclick(stage.x+stage.width*.35,stage.y+stage.height*.75,{delay:80});
 await expect(page.locator('.player-seek-button[data-side=right]')).toHaveText('+5 s');
});

test('fullscreen seek circles keep their position and reset after a series', async ({page}) => {
  await openPlayer(page);
  const stage = page.locator('#videoStage');
  const right = stage.getByRole('button', {name:'5 Sekunden vor'});
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 2000));
  await page.locator('#fullscreen').click();
  const area = await stage.boundingBox();
  const left = stage.getByRole('button', {name:'Im Video 5 Sekunden zurück'});
  const tapLeft = () => page.mouse.click(area.x + area.width * .15, area.y + area.height * .25);
  await tapLeft();
  await page.clock.runFor(300);
  await tapLeft();
  await expect(left).toBeVisible();
  await expect(left).toHaveText('−5 s');
  await tapLeft();
  await expect(left).toHaveText('−10 s');
  await page.clock.runFor(700);
  await expect(left).toBeHidden();
  await tapLeft();
  await page.clock.runFor(301);
  await expect(right).toBeVisible();
  await right.click();
  await page.clock.runFor(300);
  await right.click();
  await expect(right).toHaveText('+10 s');
  await page.clock.runFor(301);
  await right.click();
  await expect(right).toHaveText('+5 s');
  await right.click();
  await left.click();
  await expect(right).toHaveText('+5 s');
  await expect(left).toHaveText('−5 s');
  const size = await left.boundingBox();
  for (let i = 0; i < 19; i++) await left.click();
  await expect(left).toHaveText('−100 s');
  expect(await left.boundingBox()).toEqual(size);
  expect(await left.evaluate(b => b.scrollWidth <= b.clientWidth)).toBe(true);
  await page.clock.runFor(699);
  await expect(left).toHaveText('−100 s');
  await page.clock.runFor(1);
  await expect(left).toHaveText('−5 s');
});

