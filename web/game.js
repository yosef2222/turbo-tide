let racers=[],raceTime=0,art,training=false,lesson=-1
// Field order matches engine/race.blood read().
const bikeFields=['distance','lane','speed','lateral','steer','boost','charge','hit','finish','rank',
  'shield','shieldWait','bombWait','bombLife','bombAt','bombLane','blast','rear','style','contact',
  'slip','angle','yaw','drift','draft','impact','impactSide','load','lean','baton','lastPickup',
  'swing','swingSide','armedSwing','strikeResult','targetSide','attackWait']
function syncRace(){
  raceTime=engine.tide_time(ptr)
  lesson=engine.tide_lesson(ptr)
  racers=Array.from({length:training?(lesson>=9?2:1):gridSize},(_,id)=>{
    const k={id}
    bikeFields.forEach((name,field)=>k[name]=engine.tide_read(ptr,id,field))
    return k
  })
}

let accumulator=0,last=0,source='arrows',audio,voice,motor,volume,tyres,noiseFilter
const held=new Set(), previous=new Map()
const isController=d=>d.startsWith('pad')
const deviceName=d=>isController(d)?'GAMEPAD '+(Number(d.slice(3))+1):d==='arrows'?'ARROWS':'WASD'
const controller=d=>gamepads.find(p=>'pad'+p.index===d)
const disconnected=()=>drivers.some(d=>isController(d)&&!controller(d))

// The engine drone, clicks and countdown are synthesized sound effects.
function unlock(){
  if(!window.AudioContext||muted)return
  if(!audio){
    audio=new AudioContext()
    volume=audio.createGain(); volume.connect(audio.destination)
    voice=audio.createOscillator(); voice.type='sawtooth'
    const filter=audio.createBiquadFilter();filter.frequency.value=310
    motor=audio.createGain();motor.gain.value=0
    voice.connect(filter);filter.connect(motor);motor.connect(volume);voice.start()
    // Filtered noise follows tyre slip and fades as grip returns.
    const noise=audio.createBufferSource()
    noise.buffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
    const samples=noise.buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    noiseFilter=audio.createBiquadFilter();noiseFilter.type='bandpass';noiseFilter.Q.value=2
    tyres=audio.createGain();tyres.gain.value=0
    noise.connect(noiseFilter);noiseFilter.connect(tyres);tyres.connect(volume)
    noise.loop=true;noise.start()
  }
  if(audio.state==='suspended')audio.resume().catch(()=>{})
}
function beep(hz=520,seconds=.06,until=hz){
  if(!audio||muted)return
  const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
  osc.type='triangle';osc.frequency.setValueAtTime(hz,now)
  osc.frequency.exponentialRampToValueAtTime(until,now+seconds)
  gain.gain.setValueAtTime(.14,now);gain.gain.exponentialRampToValueAtTime(.0001,now+seconds)
  osc.connect(gain);gain.connect(volume);osc.start();osc.stop(now+seconds)
}
function change(next){
  mode=next;focus=0;targets=[]
  if(audio){
    motor.gain.setTargetAtTime(0,audio.currentTime,.025)
    tyres.gain.setTargetAtTime(0,audio.currentTime,.025)
  }
}
function changeTrack(delta){track=mod(track+delta,tracks.length);beep()}
function begin(){
  if(disconnected()||!drivers.length||(multi&&drivers.length<2))return
  if(training)engine.tide_tutorial(ptr)
  else engine.tide_reset(ptr,drivers.length,track)
  art=makeAssets();syncRace()
  accumulator=0;last=performance.now()
  change('race'); beep(410,.24)
}
function choose(index){
  if(mode==='title'){
    if(index===3){change('help');return}
    training=index===2
    multi=index===1
    drivers=[source]
    if(training){track=0;begin()}else change('lobby')
  }else if(mode==='pause'){
    if(index===2)change('title')
    else if(!disconnected()){
      if(index===0)change('race')
      else begin()
    }
  }else if(mode==='results'){
    if(index===0&&!disconnected())begin()
    else change('title')
  }
}
function toggleDriver(i) {
  const available=['arrows','wasd',...gamepads.map(p=>'pad'+p.index)]
  if(!multi){
    if(i===0)drivers[0]=available[(available.indexOf(drivers[0])+1)%available.length]
  }else if(i<drivers.length){
    if(drivers.length>1)drivers.splice(i,1)
  }else {
    const next=available.find(d=>!drivers.includes(d))
    if(next)drivers.push(next)
  }
}
function action(cmd,device=source){
  if(cmd==='full'){
    if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(()=>{})
    return
  }
  if(cmd==='mute'){
    muted=!muted
    if(!muted)unlock()
    if(volume)volume.gain.value=muted?0:1
    return
  }
  if(mode==='race'){
    if(cmd==='pause'||cmd==='start'||cmd==='escape')change('pause')
    return
  }
  if(cmd==='escape'||cmd==='back'){
    if(mode==='pause'){if(!disconnected())change('race')}
    else if(mode==='lobby'&&multi&&cmd==='back'&&drivers.length>1&&drivers.includes(device)){
      drivers.splice(drivers.indexOf(device),1)
    }else change('title')
    beep(340); return
  }
  if(mode==='lobby'){
    if(cmd==='left'||cmd==='right'){changeTrack(cmd==='right'?1:-1);return}
    if(cmd!=='select'&&cmd!=='start')return
    if(!multi){
      if(isController(device)||device==='wasd')drivers=[device]
    }else if(!drivers.includes(device)){
      if(drivers.length<4){drivers.push(device);beep()}
      return
    }else if(drivers.length<2){
      if(cmd==='select')toggleDriver(drivers.length)
      beep();return
    }
    begin();return
  }
  if(cmd==='up'||cmd==='down'){
    focus=mod(focus+(cmd==='down'?1:-1),mode==='results'?2:mode==='title'?4:3);beep()
  }else if(cmd==='select'||cmd==='start'){
    source=device
    if(mode==='help')change('title')
    else choose(focus)
    beep(740)
  }
}
const commands={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
  KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',Enter:'select',Space:'select',
  Escape:'escape',KeyP:'pause',KeyF:'full',KeyM:'mute',Backspace:'back'}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  const code=e.code
  if(!commands[code]&&!code.startsWith('Shift')&&!['KeyJ','KeyK','KeyL','KeyI','KeyC','KeyQ','KeyE','KeyR'].includes(code))return
  e.preventDefault()
  if(e.repeat)return
  unlock(); held.add(code); isPad=false
  if(!multi&&mode==='race'){
    if(code.startsWith('Arrow')||code.startsWith('Shift')||['KeyJ','KeyK','KeyL','KeyI'].includes(code))drivers[0]='arrows'
    if(['KeyW','KeyS','KeyA','KeyD','Space','KeyC','KeyQ','KeyE','KeyR'].includes(code))drivers[0]='wasd'
  }
  // A tap may start and finish between consecutive animation frames.
  if(mode==='race'&&(code==='KeyC'||code==='KeyJ')){
    const i=drivers.indexOf(code==='KeyC'?'wasd':'arrows')
    if(i!==-1)engine.tide_attack(ptr,i,1)
  }
  if(commands[code])action(commands[code],code==='Space'?'wasd':'arrows')
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',()=>{
  held.clear()
  if(mode==='race')change('pause')
})
function target(e){
  const box=canvas.getBoundingClientRect()
  const x=(e.clientX-box.left)*1600/box.width,y=(e.clientY-box.top)*900/box.height
  return targets.find(a=>x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h)
}
let pointerX, pointerY
canvas.addEventListener('pointermove',e=>{
  // A resting mouse (or a controller emulating one) shouldn't pull focus
  // back from the highlighted button on tiny pointer movements.
  if(isPad&&pointerX!==undefined&&Math.hypot(e.clientX-pointerX,e.clientY-pointerY)<8)return
  pointerX=e.clientX; pointerY=e.clientY
  isPad=false
  const a=target(e); canvas.style.cursor=a?'pointer':'default'
  if(a&&a.index>=0)focus=a.index
})
canvas.addEventListener('pointerdown',e=>{
  unlock(); isPad=false;source='arrows';target(e)?.action()
})
function buttonValue(p,i){
  const b=p.buttons[i]
  if(typeof b==='number')return b
  return b?.value || Number(!!b?.pressed)
}
// Require the stick to return near centre before another tap. Holding it
// deliberately repeats after a delay, independent of the frame rate.
function menuAxis(value,old){
  if(value>.58 || (old===1 && value>.32))return 1
  if(value<-.58 || (old===-1 && value<-.32))return -1
  return 0
}
function poll(now=performance.now()){
  try {
    gamepads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected)
  } catch {
    // Embedded previews may deny gamepad access. Keyboard racing still works.
    gamepads=[]
  }
  for(const key of previous.keys())if(!controller(key))previous.delete(key)
  if(mode==='race'&&disconnected())change('pause')
  if(mode==='lobby'){
    drivers=drivers.filter(d=>!isController(d)||controller(d))
    if(!drivers.length)drivers.push('arrows')
  }
  const screen=mode
  let navigation, pressed=false
  for(const p of gamepads){
    const d='pad'+p.index, old=previous.get(d)||{}
    const b=i=>buttonValue(p,i)>.5
    const keys={select:b(0),back:b(1),start:b(9),
      x:Number(b(15))-Number(b(14))||menuAxis(p.axes[0],old.x),
      y:Number(b(13))-Number(b(12))||menuAxis(p.axes[1],old.y)}
    const axis=screen==='lobby'?'x':'y', dir=keys[axis]
    const moved=dir && dir!==old[axis]
    // Keep held controls from navigating the next screen after a transition.
    keys.repeat=moved?now+410:old.screen===screen?old.repeat:Infinity
    keys.screen=screen
    previous.set(d,keys)
    if(mode!==screen)continue
    // A simultaneous direction must never consume a confirm or pause press.
    const cmd=(screen==='race'?['start']:['select','start','back']).find(k=>keys[k]&&!old[k])
    if(!cmd&&screen!=='race'&&dir&&(moved||now>=keys.repeat)){
      const direction=axis==='x'?(dir>0?'right':'left'):(dir>0?'down':'up')
      if(screen!=='pause'||drivers.includes(d))navigation??={direction,d}
      if(!moved)keys.repeat=now+165
    }
    if(!cmd)continue
    if(screen==='pause'&&!drivers.includes(d)&&disconnected()&&(cmd==='start'||cmd==='select')){
      // Some browsers assign a different slot when a gamepad reconnects.
      drivers[drivers.findIndex(id=>isController(id)&&!controller(id))]=d
    }
    if((screen==='race'||screen==='pause')&&!drivers.includes(d))continue
    pressed=true; isPad=true; unlock()
    action(cmd,d)
  }
  // Some devices expose both a physical and a virtual gamepad. Move the
  // highlight only once and let a button press on any pad take priority.
  if(navigation&&!pressed){
    isPad=true; unlock()
    action(navigation.direction,navigation.d)
  }
}
function sample(d) {
  if(isController(d)){
    const p=controller(d)
    if(!p)return [0,0,0,0,0,0,0,0]
    const b=i=>buttonValue(p,i), x=p.axes[0]||0
    const stick=Math.sign(x)*clamp((Math.abs(x)-.14)/.86,0,1)
    return [Math.max(b(0),b(7)),Math.max(b(1),b(6)),b(15)-b(14)||stick,b(5),b(4)>.5,b(2)>.5,b(3)>.5,b(11)>.5||b(13)>.5]
  }
  const key=k=>Number(held.has(k))
  return d==='arrows'?[key('ArrowUp'),key('ArrowDown'),key('ArrowRight')-key('ArrowLeft'),key('ShiftRight')||key('ShiftLeft'),key('KeyK'),key('KeyL'),key('KeyI'),key('KeyJ')]:
    [key('KeyW'),key('KeyS'),key('KeyD')-key('KeyA'),key('Space'),key('KeyQ'),key('KeyE'),key('KeyR'),key('KeyC')]
}
function update(dt){
  // A solo race launched with the mouse or keyboard can be driven by a pad.
  if(!multi&&!isController(drivers[0])){
    const pad=gamepads.find(p=>buttonValue(p,7)>.2||buttonValue(p,0)>.5)
    if(pad)drivers[0]='pad'+pad.index
  }
  const previousLesson=lesson
  drivers.forEach((d,i)=>{
    const [gas,brake,turn,drift,shield,bomb,rear,strike]=sample(d)
    engine.tide_input(ptr,i,gas,brake,turn,drift)
    engine.tide_gadgets(ptr,i,shield,bomb,rear)
    engine.tide_attack(ptr,i,strike)
  })
  const before=racers, countdown=Math.ceil(-raceTime)
  accumulator+=dt
  while(accumulator>=1/120){
    accumulator-=1/120
    if(engine.tide_step(ptr)===drivers.length){change('results');break}
  }
  syncRace()
  if(lesson>previousLesson)beep(680,.18,1030)
  if(countdown>0&&Math.ceil(-raceTime)<countdown)beep(raceTime>=0?890:410,.31)
  if(audio&&mode==='race'){
    const local=racers.slice(0,drivers.length)
    const speed=Math.max(...local.map(k=>k.speed))
    const sliding=Math.max(...local.map(tyreSlip))
    noiseFilter.frequency.setTargetAtTime(480+speed*14,audio.currentTime,.07)
    tyres.gain.setTargetAtTime(.14*sliding,audio.currentTime,.04)
    voice.frequency.setTargetAtTime(70+speed*3.1+Math.min(speed,14)*3-(Math.floor(speed/16)*24),audio.currentTime,.055)
    motor.gain.setTargetAtTime(.028+speed*.0006,audio.currentTime,.05)
  }
  for(const k of racers.slice(0,drivers.length)){
    const prev=before[k.id]
    if(k.lastPickup!==prev.lastPickup&&k.lastPickup>=0)beep(640,.21,1490)
    if(k.swing>prev.swing)beep(k.armedSwing?780:285,.13,k.strikeResult===1?52:145)
    if(k.shield>prev.shield)beep(350,.33,1060)
    if(k.bombWait>prev.bombWait)beep(470,.18,115)
    if(k.blast>prev.blast)beep(175,.32,30)
    if(k.hit>prev.hit)beep(135,.2,35)
    if(k.contact>prev.contact)beep(230-95*k.impact,.09+.14*k.impact,45)
    if(k.boost>prev.boost)beep(180,.4,1320)
    if(k.finish&&!prev.finish)beep(945,.39,1660)
  }
}
function frame(now){
  const dt=clamp((now-last)/1000,0,.1)
  last=now;targets=[];poll(now)
  if(mode==='race')update(dt)
  if(['race','pause','results'].includes(mode))drawRace(raceTime)
  else menu(now/1000)
  requestAnimationFrame(frame)
}
Promise.all([cover,landscape,riderSheet,roadSheet].map(image=>image.decode()))
  .then(()=>requestAnimationFrame(frame))
