// Exercise the actual offline build with synthetic browser devices.
// Drawing calls are checked for invalid coordinates, not pixel appearance.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const game=readFileSync(new URL('../TurboTide.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
const pads=Array.from({length:4},(_,index)=>({
  index, connected:true, axes:[0,0],buttons:Array.from({length:17},()=>({value:0}))
}))
const events={}
const listen=(name,fn)=>{events[name]=fn}
const gradient={addColorStop(){}}
const context=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{
  get:(obj,key)=>obj[key]??((...args)=>{
    for(const n of args)if(typeof n==='number')assert(Number.isFinite(n),key+' received '+n)
  })
})
const canvas={getContext:()=>context,addEventListener:listen,style:{},
  getBoundingClientRect:()=>({left:0,top:0,width:1600,height:900})}
const sandbox=vm.createContext({
  window:{addEventListener:listen},navigator:{getGamepads:()=>pads},
  document:{querySelector:()=>canvas,createElement:()=>canvas},
  Path2D:class{addPath(){}},DOMMatrix:class{translate(){return this}scale(){return this}},
  Image:class{decode(){return Promise.resolve()}},
  performance,atob,requestAnimationFrame(){}
})
const run=s=>vm.runInContext(s,sandbox)
run(game)
function tap(i,b) {
  pads[i].buttons[b].value=1
  run('poll()')
  pads[i].buttons[b].value=0
  run('poll()')
}
function key(code) {
  events.keydown({code,preventDefault(){}})
  events.keyup({code})
}
const expectMode=value=>assert.equal(run('mode'),value)
run('frame(0)')
tap(0,13);tap(0,0)
expectMode('lobby')
tap(1,0);tap(2,0);tap(3,0)
assert.equal(run('drivers.join()'),'pad0,pad1,pad2,pad3')
tap(3,15)
assert.equal(run('track'),1)
run('menu(1)')
tap(0,9)
expectMode('race')
pads[0].buttons[7].value=1
pads[1].buttons[0].value=1
pads[2].buttons[7].value=.65
pads[0].axes[0]=.5
pads[1].buttons[14].value=1
// Compare the triggers before the faster bikes reach the slower pair.
run('for(let i=0;i<36;i++)update(.1);drawRace(1)')
assert(run('racers[0].steer>0 && racers[1].steer<0'))
assert(run('racers[2].speed>0 && racers[2].speed<racers[1].speed && racers[3].speed===0'))
assert(run('racers[0].angle>0 && racers[1].angle<0'))
run('update(.1);update(.1);update(.1);drawRace(1)')
assert(run('racers.some(k=>k.contact>0 && k.impact>0)'))
pads[2].connected=false
run('poll();drawRace(1)')
expectMode('pause')
tap(0,9)
expectMode('pause')
pads[2].connected=true
tap(2,9)
expectMode('race')
for(const pad of pads){
  pad.axes[0]=0
  pad.buttons[14].value=0
  pad.buttons[0].value=0
  pad.buttons[7].value=1
}
run('for(let i=0;i<4800 && mode==="race";i++){update(.1);if(i%201===0)drawRace(raceTime)}')
expectMode('results')
assert.equal(run('racers.map(k=>k.rank).sort().join()'),'1,2,3,4,5,6,7,8')
assert(run('racers.every(k=>k.finish>0)'))
run('drawRace(raceTime)')
run('poll()')
tap(1,0)
expectMode('race')
assert(run('raceTime===-3 && racers.every(k=>!k.finish)'))
tap(0,9);tap(0,12);tap(0,0)
expectMode('title')
key('ArrowDown');key('Enter');key('Space');key('Enter')
expectMode('race')
assert.equal(run('drivers.join()'),'arrows,wasd')
run('drawRace(0)')
events.blur()
expectMode('pause')
key('ArrowUp');key('Enter')
expectMode('title')
key('ArrowDown');key('Enter');tap(1,0);tap(0,0);key('Enter')
assert.equal(run('drivers.length'),3)
expectMode('race')
run('drawRace(1)')
key('Escape');key('ArrowUp');key('Enter')
key('Enter');key('ArrowRight');key('Enter')
expectMode('race')
assert.equal(run('drivers.join()'),'arrows')
assert.equal(run('track'),2)
run('drawRace(2)')
console.log('Passed single, 2/3/4-player, disconnect, pause, finish and restart checks.')

// Drive through all lessons on a simulated PlayStation-layout controller.
key('Escape');key('ArrowUp');key('Enter')
for(const pad of pads) for(const b of pad.buttons)b.value=0
tap(0,13);tap(0,13);tap(0,0)
expectMode('race')
assert.equal(run('lesson'),0)
function practice(buttons,next){
  pads[0].buttons.forEach((b,i)=>b.value=Number(buttons.includes(i)))
  for(let i=0;i<180&&run('lesson')!==next;i++)run('update(1/60)')
  assert.equal(run('lesson'),next)
  run('drawRace(raceTime)')
}
practice([7],1)
practice([7,14],2)
practice([7,15],3)
practice([6],4)
practice([5,15],5)
practice([],6)
practice([3],7)
assert.equal(run('racers[0].rear'),1)
practice([2],8)
assert(run('racers[0].bombLife>0 && !racers[0].rear'))
practice([4],9)
assert(run('racers.length===2 && racers[1].lane>racers[0].lane'))
practice([11],10)
assert(run('racers[0].strikeResult===1 && racers[1].hit>0'))
expectMode('results')
key('Escape')
expectMode('title')
key('ArrowDown');key('Enter');key('Space');key('Enter')
run('update(.1);for(let i=0;i<32;i++)update(.1)')
for(const code of ['KeyQ','KeyL','KeyI'])events.keydown({code,preventDefault(){}})
run('update(.1);drawRace(raceTime)')
assert(run('racers[0].rear && !racers[1].rear && racers[1].shield>0 && racers[0].bombLife>0'))
events.keyup({code:'KeyI'})
run('update(.1)')
assert(!run('racers[0].rear'))
console.log('Passed tutorial, equipment and independent split-screen camera checks.')
key('Escape');key('ArrowUp');key('Enter')
run('source="arrows";choose(2)')
pads[2].buttons[7].value=1
run('update(.1)')
assert.equal(run('drivers[0]'),'pad2')
assert(run('racers[0].speed>0'))
console.log('Passed tutorial device selection check.')

key('Escape');key('ArrowUp');key('Enter')
for(const p of pads){
  p.axes=[0,0]
  for(const b of p.buttons)b.value=0
}
run('frame(0)')
events.pointermove({clientX:240,clientY:480})
// Simultaneous input from mirrored gamepads should only move one place.
pads[0].buttons[13].value=pads[1].buttons[13].value=1
run('poll(1)')
events.pointermove({clientX:242,clientY:479})
assert.equal(run('focus'),1)
pads[0].buttons[13].value=pads[1].buttons[13].value=0
run('poll(2)')
tap(0,12)
assert.equal(run('focus'),0)
// A noisy stick crossing the press threshold twice counts as just one tap.
pads[0].axes[1]=.7
run('poll(10)')
assert.equal(run('focus'),1)
pads[0].axes[1]=.51
run('poll(50)')
pads[0].axes[1]=.79
run('poll(100)')
assert.equal(run('focus'),1)
run('poll(421)')
assert.equal(run('focus'),2)
run('poll(500)')
assert.equal(run('focus'),2)
run('poll(590)')
assert.equal(run('focus'),3)
pads[0].axes[1]=0
run('poll(600)')
tap(0,13)
assert.equal(run('focus'),0)
// Diagonal direction and confirm together select the highlighted option.
pads[0].axes=[.9,.9]
pads[0].buttons[0].pressed=true
run('poll(700);poll(1400)')
expectMode('lobby')
assert.equal(run('drivers.join()'),'pad0')
const selected=run('track')
pads[0].buttons[0].pressed=false
pads[0].axes=[0,0]
run('poll(1500)')
pads[0].axes=[-1,0]
tap(0,0)
expectMode('race')
assert.equal(run('track'),selected)
pads[0].axes=[0,1]
tap(0,9)
expectMode('pause')
assert.equal(run('focus'),0)
pads[0].axes=[0,0]
tap(0,12);tap(0,0)
expectMode('title')

// A second controller joins with confirm. Either joined pad can now start.
tap(1,13);tap(1,0);tap(2,0)
expectMode('lobby')
assert.equal(run('drivers.join()'),'pad1,pad2')
tap(2,0)
expectMode('race')
pads[2].connected=false
run('poll()')
expectMode('pause')
tap(3,0)
expectMode('race')
assert.equal(run('drivers.join()'),'pad1,pad3')
pads[2].connected=true
tap(1,9);tap(1,12);tap(1,0)
expectMode('title')

// Navigate with the mouse, then accelerate on a pad without re-entering the lobby.
run('frame(1600)')
events.pointerdown({clientX:240,clientY:480})
run('frame(1620)')
events.pointerdown({clientX:700,clientY:670})
expectMode('race')
pads[2].buttons[7].value=.78
run('for(let i=0;i<36;i++)update(.1)')
assert.equal(run('drivers.join()'),'pad2')
assert(run('racers[0].speed>0'))
assert.equal(run('racers.map(k=>k.style).join()'),'0,1,2,3,1,2,3,1')
assert.equal(run('racers.map(k=>racerName(k.id)).join()'),'P1,AGGRO 2,CALM 3,ACE 4,AGGRO 5,CALM 6,ACE 7,AGGRO 8')
console.log('Passed menu repeat, confirm priority, controller join, reassignment and solo driving checks.')

// Each map closes at the finish and samples exactly the same lap as physics.
assert.equal(run('lapLength'),2400)
assert.equal(run('roadEdge'),10)
assert(run('wall>roadEdge'))
assert.equal(run('new Set(tracks.map((_,id)=>courseData(id).path[600].x)).size'),3)
run(`
  for(track=0;track<tracks.length;track++){
    begin()
    const {path,obstacles,pads}=art
    if(path.length!==lapLength+1 || pads.length!==10 || obstacles.length!==19)
      throw Error('Incomplete course '+track)
    if(Math.hypot(path[0].x-path.at(-1).x,path[0].y-path.at(-1).y)>.001)
      throw Error('Open map '+track)
    for(let i=1;i<path.length;i++){
      const {x,y}=path[i], prev=path[i-1]
      const step=Math.hypot(x-prev.x,y-prev.y)
      if(!(x>=20 && x<=280 && y>=19 && y<=181 && step>.1 && step<.5))
        throw Error('Invalid map sample '+track+' / '+i)
    }
    // Exercise every hazard, the warning and both camera directions, as well
    // as wrapping between laps with the drivers spread around the course.
    racers.forEach((k,i)=>k.distance=lapLength*i/racers.length)
    const k=racers[0]
    for(const o of obstacles){
      if(pads.some(([at])=>Math.abs(at-o.at)<40))throw Error('Obstructed pad')
      k.lane=o.lane
      k.rear=0
      k.distance=lapLength+o.at-30
      drawRace(20)
      k.rear=1
      k.distance=lapLength+o.at+10
      drawRace(21)
    }
    k.rear=0
    for(const d of [-.1,0,lapLength-.1,lapLength,laps*lapLength]){
      k.distance=d
      drawRace(22)
    }
  }
`)
console.log('Passed minimap continuity, obstacle rendering, rear view and lap wrap on all three circuits.')

// Start two humans side by side. A tap entirely between frames should
// still be delivered once, with the appropriate side for each rider.
for(const pad of pads) for(const b of pad.buttons)b.value=0
run('held.clear();multi=true;drivers=["arrows","wasd"];track=0;begin()')
function launch(){
  run('for(let i=0;i<31;i++)update(.1)')
  assert(run('racers[0].targetSide===1 && racers[1].targetSide===-1'))
}
launch()
key('KeyC')
run('update(1/60);drawRace(raceTime)')
assert(run('racers[1].strikeResult===1 && racers[1].swingSide===-1 && racers[0].lateral<0'))
run('begin()')
launch()
key('KeyJ')
run('update(1/60);drawRace(raceTime)')
assert(run('racers[0].strikeResult===1 && racers[0].swingSide===1 && racers[1].hit>0'))
run('drivers=["pad0","pad1"];begin()')
launch()
pads[0].buttons[13].value=1
pads[1].buttons[4].value=1
run('update(1/60);drawRace(raceTime)')
assert(run('racers[0].strikeResult===2 && racers[1].shield>0 && racers[1].hit===0'))
pads[0].buttons[13].value=0
pads[1].buttons[4].value=0
run('multi=false;drivers=["arrows"];begin()')
events.keydown({code:'ArrowUp',preventDefault(){}})
run('for(let i=0;i<90&&racers[0].baton===0;i++)update(.1)')
assert(run('racers[0].baton===3 && racers[0].lastPickup===0'))
key('KeyJ')
run('update(1/60);drawRace(raceTime)')
assert(run('racers[0].armedSwing && racers[0].swing>0'))
events.keyup({code:'ArrowUp'})
run(`
  for(track=0;track<tracks.length;track++){
    begin()
    if(art.pickups.length!==10||engine.tide_traffic_count()!==4)throw Error('Missing road objects')
    const me=racers[0]
    for(let i=0;i<engine.tide_traffic_count();i++){
      const d=engine.tide_car_distance(i,0)
      if(engine.tide_car_distance(i,1)<=d)throw Error('Stationary traffic')
      for(const rear of [0,1]){
        me.distance=d+(rear?12:-12)
        me.rear=rear
        drawRace(0)
      }
    }
  }
`)
console.log('Passed both keyboard strikes, D-pad attack, shield block, baton collection and traffic checks.')
