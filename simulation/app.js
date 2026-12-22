import {T,OrbitControls,motion} from './libs.js'
const $=id=>document.getElementById(id),V=T.Vector3,M=T.Matrix4,trans=(...v)=>new M().makeTranslation(...v),rx=a=>new M().makeRotationX(a),stage=$('view'),scene=new T.Scene(),cam=new T.OrthographicCamera(-150,150,150,-150,1,4500),ren=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
const D=Math.PI/180,clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x)),fmt=(x,n=1)=>Number(x).toFixed(n)
let PACK=await (await fetch('parts.json')).json()
ren.setPixelRatio(Math.min(2,devicePixelRatio));stage.prepend(ren.domElement);cam.up.set(0,0,1);cam.position.set(-460,710,320);let orbit=new OrbitControls(cam,ren.domElement);orbit.enablePan=false;orbit.minZoom=.35;orbit.maxZoom=5;orbit.target.set(0,-25,90);orbit.update()
scene.add(new T.HemisphereLight(0xffffff,0xc5d4dd,1.77))
for(let [x,y,z,s] of [[4,4,6,1.95],[-4,-3,3,1.32],[-1,4,-2,.54]]){let l=new T.DirectionalLight(0xffffff,s);l.position.set(x,y,z);scene.add(l)}
let decode=(a,C)=>new C(Uint8Array.from(atob(a),c=>c.charCodeAt()).buffer)
const all=PACK.map(([k,g,m,v,t])=>{
 let geo=new T.BufferGeometry(),pos=Float32Array.from(decode(v,Int16Array),x=>x/160);geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setIndex(new T.BufferAttribute(decode(t,Uint16Array),1));geo.computeBoundingBox()
 let c=geo.boundingBox.getCenter(new V()),i=+k.slice(0,2),s=c.x>0?1:-1,off=[[0,0,0],[0,0,0],[0,-63,0],[s*136,0,0],[s*91,0,25],[0,0,103],[0,0,103],[0,96,108],[0,-153,0],[0,0,103]][i]
 if(k.includes('S3'))off=[0,96,108];if(i===8&&c.z>95)off=[0,-153,72];if(k.includes('Tire'))off=[s*178,0,0]
 let col=['','304864','93a8b9','079b99','008b82','5abebb','adbdce','ec8b22','287861','dc422d'][i]
 if(/Motor_1_JGA|Motor_2_TowerPro|Motor_3_JGY|Compression_Spring|Pinion$|Battery|Horn/.test(k))col='ff9018'
 if(/Tire|Piston_Tip/.test(k))col='172d42';if(k.includes('Rack'))col='166393';if(i===8&&!/Battery|Circuit_Board/.test(k))col='35506b'
 if(i===8){col=/Tray|Deck/.test(k)?'afc3cb':/Battery/.test(k)?'ffae32':/UBEC|LM2596/.test(k)?'237fc0':/SW|Fuse/.test(k)?'be5057':/Circuit_Board/.test(k)?'7fa893':/ESP32/.test(k)?'10556c':/MPU/.test(k)?'a87bd2':/DRV|TB6/.test(k)?'039a87':'8095a6'}
 if(i===5)col='008675';if(/Ratchet_Pawl/.test(k))col='ff8512';if(/Ratchet_Wheel/.test(k))col='187b88'
 if(/Screw|_Pin$/.test(k))col='e63225'
 if(k.includes('HF0612'))col='9424c8'
 let mat=new T.MeshStandardMaterial({color:'#'+col,roughness:.62,metalness:.11,flatShading:true}),o=new T.Mesh(geo,mat);o.matrixAutoUpdate=false;scene.add(o)
 return {o,k,g,m,c,off,pos:i===3?pos.slice():null,col:mat.color.clone(),name:k.slice(3).replaceAll('_',' ')}
})
const grid=new T.GridHelper(2600,52,0x578293,0x354f68);grid.rotation.x=Math.PI/2;scene.add(grid);scene.fog=new T.FogExp2(0x0b1725,.00038)
let point=new T.Mesh(new T.SphereGeometry(3.4,20,16),new T.MeshBasicMaterial({color:0xffaa41,depthTest:false,fog:false}));point.renderOrder=4;scene.add(point)
let trace=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffb858,depthTest:false,transparent:true,opacity:.85}));trace.renderOrder=3;scene.add(trace)
const light=new T.DirectionalLight(0xbbfaff,2);light.position.set(-.4,-.5,1);scene.add(light)
let mode=0,selected=null,spread=0,com=true,playing=false,index=0,record=null,model='',camera=0,busy=false,startIntro=0,tIntro=-1,dirty=true
const desc=await (await fetch('desc.json')).json(),main=document.querySelector('main')
function label(a){return desc[a.k][0]}
let live=true,stopped=false,pending=false,snap=null,commands=[],past=[],keys=new Set(),acc=0,lastId=0,session
const liveTrace=new T.Line(new T.BufferGeometry(),trace.material)
liveTrace.renderOrder=3;scene.add(liveTrace)
const devices=[['motor','Motor 1 · Right wheel',-45,45,0,' rpm'],['angle','Motor 2 · Spring tilt',-30,30,20,'°'],['rpm','Motor 3 · Winding speed',1,10,10,' rpm'],['charge','Motor 3 · Target stroke',10,100,100,'%'],['mu','Ground friction · μ',.1,1.2,.75,'']]
function send(v){commands.push(v)}
const strokeText=p=>fmt(p*.32648125,2)+' mm · '+p+'%'
function change(k,v){let el=$('rc'+k);el.value=v;el.previousElementSibling.lastChild.value=k==='charge'?strokeText(+el.value):el.value+devices.find(d=>d[0]===k)[5];send({[k]:+el.value})}
for(let [k,title,min,max,v] of devices){
 $('controls').insertAdjacentHTML('beforeend','<div><label for="rc'+k+'">'+title+'<output></output></label><input type="range" id="rc'+k+'" min="'+min+'" max="'+max+'"></div>')
 if(k==='mu')$('rcmu').step=.05
 $('rc'+k).oninput=e=>change(k,e.target.value);change(k,v)
}
function pad(k,labels,handlers){
 let parent=$('rc'+k).parentElement,row=document.createElement('div');row.className='row'
 labels.forEach((txt,i)=>{let b=document.createElement('button');b.textContent=txt;row.append(b)
 if(k==='motor'&&i!==1){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);handlers[i]()};b.onlostpointercapture=()=>change('motor',0)}
 else b.onclick=handlers[i]})
 parent.append(row)
}
pad('motor',['− A','Brake · X','+ D'],[()=>change('motor',-32),()=>change('motor',0),()=>change('motor',32)])
pad('angle',['− S','0°','+ W'],[()=>change('angle',+$('rcangle').value-1),()=>change('angle',0),()=>change('angle',+$('rcangle').value+1)])
let startPitch=0,attempts=0
function newSession(angle=0){
 sessionId=new Date().toISOString();startPitch=angle;attempts=0;
 session?.terminate();pending=false;acc=0;snap=null;past=[];lastId=0;commands=[]
 session=new Worker('./worker.js',{type:'module'})
 session.onerror=e=>$('help').textContent=e.message||'Could not load the physics engine.'
 session.onmessage=({data:r})=>{
 pending=false;if(r.error){$('help').textContent=r.error;stopped=true;return}
 snap=r
 if(r.recoveries>attempts){
 attempts=r.recoveries;$('repeat').checked=false
 for(let [k,,,,v] of devices)if(k!=='mu'){let el=$('rc'+k);el.value=v;el.previousElementSibling.lastChild.value=k==='charge'?strokeText(v):v+devices.find(d=>d[0]===k)[5]}
 }
 past.push(...r.samples);if(past.length>600)past.splice(0,past.length-600)
 if(r.last?.ended&&r.last.id!==lastId){lastId=r.last.id;archiveShot(r.last)}
 if(live&&tIntro<0)dirty=true
 }
 for(let [k,,,,v]of devices)change(k,v)
 $('repeat').checked=false;send({imu:$('imu').checked,assist:$('assist').checked,rearm:$('rearm').checked});stop(false)
}
function stop(b){stopped=b;$('freeze').textContent=b?'Resume':'Pause'}
function action(op){
 if(!live||tIntro>=0)return
 if(op==='fire'&&(!snap?.latched||snap.x<.0045)){ $('count').textContent='Press E to load the spring first';$('count').dataset.warn=Date.now()+1500;return }
 $('count').dataset.warn=0
 if(spread)exp(false);stop(false)
 if(op!=='jump'){$('repeat').checked=false;send({auto:false})}
 if(op==='hold'&&!snap?.latched){$('rearm').checked=false;send({rearm:false});return}
 if(op==='hold'&&snap?.latched){$('rccharge').value=Math.round((snap.goal+.03150127)/.032648125*100);$('rccharge').previousElementSibling.lastChild.value=strokeText(+$('rccharge').value)}
 if(op==='jump'||op==='load')send({rpm:+$('rcrpm').value,charge:+$('rccharge').value})
 send({op})
}
for(let op of ['load','fire','jump','hold'])$(op).onclick=()=>action(op)
$('rearm').onchange=e=>send({rearm:e.target.checked})
$('repeat').onchange=e=>{if(e.target.checked){send({auto:true});action('jump')}else send({auto:false,op:'cancel'})}
$('assist').onchange=e=>send({assist:e.target.checked})
$('freeze').onclick=()=>stop(!stopped)
$('upright').onclick=()=>{
 if(!live||tIntro>=0)return
 keys.clear();$('repeat').checked=false
 send({op:'upright'});stop(false);exp(false)
 $('count').dataset.warn=Date.now()+1800;$('count').textContent='Motor recovery attempt'
}
$('imu').onchange=e=>send({imu:e.target.checked})
$('flip').onclick=()=>{newSession(180);exp(false);view(2)}
$('origin').onclick=()=>{newSession();exp(false);view(4);selected=null;mode=$('focus').selectedIndex=0;highlight()}
const massKg=1.147981997,storeID='omerhub.boing.en'
let archive=[],savedOK=true,sessionId='',priorPause=false
try{let rows=JSON.parse(localStorage.getItem(storeID)||'[]');if(Array.isArray(rows))archive=rows.slice(-500)}catch{savedOK=false}
function saveHistory(){
 try{localStorage.setItem(storeID,JSON.stringify(archive));savedOK=true}catch{savedOK=false}
}
function archiveShot(r){
 archive.push({...r,sessionId,when:new Date().toISOString()})
 if(archive.length>500)archive.shift()
 saveHistory();$('historyN').textContent=archive.length
 if($('shots').open)fillShots()
}
function energy(r){return .5*1743*((r.stroke/1000+.0025)**2-.0025**2)}
const ideal=r=>energy(r)*1000/(massKg*9.81)
const fields=[
 ['Session',r=>r.sessionId],['Jump',r=>r.id],['Date',r=>r.when],['Simulation (s)',r=>r.t],['First contact',r=>r.first],
 ['Initial X (mm)',r=>r.start[0]*1000],['Initial Y (mm)',r=>r.start[1]*1000],['Initial Z (mm)',r=>r.start[2]*1000],
 ['ΔX (mm)',r=>r.dx],['ΔY (mm)',r=>r.dy],['Forward (mm)',r=>r.forward],['Horizontal (mm)',r=>r.flight?r.xy:null],['Jump height (mm)',r=>r.peak],['Flight (ms)',r=>r.flight],
 ['Friction μ',r=>r.mu],['Stroke (mm)',r=>r.stroke],['Compression (mm)',r=>r.stroke+2.5],['Force (N)',r=>1.743*(r.stroke+2.5)],['Spring energy (J)',energy],['Ideal rise (mm)',ideal],['Mass (kg)',r=>massKg],
 ['Heading (°)',r=>r.heading],['Body (°)',r=>r.bodyPitch],['Motor 1 (rpm)',r=>r.speed],['Motor 2 target (°)',r=>r.angle],['Motor 2 actual (°)',r=>r.actual],['Motor 3 target (%)',r=>r.charge],['Motor 3 setting (rpm)',r=>r.loadRPM],['External assist',r=>+r.assist],['IMU control',r=>+r.imu],['Recovery attempts',r=>r.recoveries]]
function exportShots(){
 if(!archive.length)return
 download('boing_jumps.csv',[fields.map(f=>f[0]),...archive.map(r=>fields.map(([,get])=>{let x=get(r);return typeof x==='number'?+x.toFixed(6):x??''}))])
}
function fillShots(){
 let panel=$('entries');panel.replaceChildren()
 $('summary').textContent=archive.length+' records  ·  '+(savedOK?'Latest 500 jumps in this browser':'Current session only')
 $('saveCSV').disabled=$('clearShots').disabled=!archive.length
 if(!archive.length){panel.textContent='Complete a jump to see your measurements here.';return}
 let prev=''
 for(let r of [...archive].reverse()){
 if(prev!==r.sessionId){
 prev=r.sessionId;let h=document.createElement('h4');h.textContent='Session · '+new Date(prev).toLocaleString('en-US');panel.append(h)}
 let el=document.createElement('details'),bar=document.createElement('summary')
 bar.innerHTML='<strong>Jump '+String(+r.id).padStart(2,'0')+'</strong>'+[['Jump height',fmt(r.peak)+' mm'],['Horizontal',r.flight?fmt(r.xy)+' mm':'—'],['Flight',fmt(r.flight,0)+' ms'],['Energy',fmt(energy(r),3)+' J'],['Friction',fmt(r.mu,2)]].map(([a,b])=>'<span>'+a+'<b>'+b+'</b></span>').join('')+'<i>⌄</i>'
 el.append(bar)
 el.ontoggle=()=>{if(!el.open||el.children.length>1)return
 let cells=document.createElement('div');cells.className='shotgrid'
 for(let [key,get] of fields.slice(3)){let x=get(r),cell=document.createElement('div'),v=document.createElement('b')
 cell.textContent=key;v.textContent=x==null?'—':key==='External assist'||key==='IMU control'?x?'On':'Off':typeof x==='number'?+x.toFixed(3):x
 cell.append(v);cells.append(cell)}
 el.append(cells)}
 panel.append(el);if(r===archive.at(-1))el.open=true
 }
}
$('historyN').textContent=archive.length
$('historyBtn').onclick=()=>{priorPause=stopped;stop(true);fillShots();$('shots').showModal()}
$('shots').onclose=()=>stop(priorPause)
$('closeShots').onclick=()=>$('shots').close()
$('logcsv').onclick=$('saveCSV').onclick=exportShots
$('clearShots').onclick=()=>{if(confirm('Clear all jump records in this browser?')){archive=[];saveHistory();$('historyN').textContent='0';fillShots()}}
let keyTime=0
function pump(seconds){
 if(stopped||spread||document.hidden)return
 keyTime+=seconds
 if(keyTime>.046){keyTime=0;let way=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));if(way)change('angle',+$('rcangle').value+way)}
 acc=Math.min(.08,acc+seconds*+$('rate').value)
 if(!pending&&acc>.001){pending=true;session.postMessage({live:{startPitch,cmd:commands,seconds:acc}});commands=[];acc=0}
}
function renderLive(a){
 let {t,q,x,F,c,last:r}=a
 const state=a.seek?'Recovering':a.waiting?'Preparing jump':!a.latched?(r&&!r.ended?(r.air?'Flight':'Release'):'Spring extended'):Math.abs(a.goal-q[10])>.0005||Math.abs(a.goal+.03150127-.032648125*+$('rccharge').value/100)>.0002?'Loading':'Idle'
 $('hud').innerHTML=state+' · '+fmt(t,1)+' s · Body '+fmt(a.pitch/D,0)+'°<br>Heading '+fmt((yaw(q)+360)%360)+'° · Motor 2 '+fmt(q[9]/D)+'°<br>Motor 1 '+fmt(Math.round(a.rpm),0)+' rpm · '+fmt(F)+' N'
 $('stamp').textContent='X '+fmt(c[0]*1000,0)+'   Y '+fmt(c[1]*1000,0)+' mm'
 $('help').textContent=(a.status||(t<2.6?'Chassis settling…':'Press R for motor recovery.'))+(stopped?' Paused.':!a.latched&&r?.ended&&!$('rearm').checked?' Press E to retract the piston.':'')
 if(!(Date.now()<+$('count').dataset.warn))$('count').textContent=r?'Jump '+String(r.id).padStart(2,'0')+' · '+(r.first||state):a.recoveries?'Recovery attempt × '+a.recoveries:'Jump results'
 $('tele').innerHTML=[['Live compression',fmt(x*1000)+' mm'],['First contact',r?.first||'—'],['Jump height',r?fmt(r.peak)+' mm':'—'],['Horizontal distance',r?.flight?fmt(r.xy)+' mm':'—'],['Flight',r?.flight?fmt(r.flight,0)+' ms':'—'],['Spring energy',r?fmt(energy(r),3)+' J':'—'],['Ideal rise',r?fmt(ideal(r))+' mm':'—'],['Total mass',fmt(massKg,3)+' kg'],['Release heading',r?fmt(r.heading)+'°':'—']].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')
 $('mm').textContent=fmt(c[2]*1000)+' mm'
 let cv=$('strip'),w=cv.width=cv.clientWidth*2,h=cv.height=124,ctx=cv.getContext('2d')
 ctx.lineWidth=2;ctx.strokeStyle='#283c51'
 for(let y of [20,60,100]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
 ctx.strokeStyle='#ce83ff';ctx.lineWidth=3;ctx.beginPath()
 past.forEach(p=>ctx.lineTo(w*(1+(p[0]-t)/5.5),h-5-p[3]*500));ctx.stroke()
 if(trace.visible)trace.visible=false
 liveTrace.visible=point.visible
 if(liveTrace.visible){
 liveTrace.geometry.dispose();liveTrace.geometry=new T.BufferGeometry().setFromPoints(past.slice(-120).map(p=>new V(p[1]*1000,p[2]*1000,p[3]*1000)))}
}
function brake(){keys.clear();change('motor',0)}
window.addEventListener('blur',brake)
window.addEventListener('keyup',e=>{keys.delete(e.code);if(live&&['KeyA','KeyD'].includes(e.code))change('motor',0)})
function key(e){
 if(tIntro>=0)return finishIntro()
 if($('shots').open||$('notes').open)return
 if(!live){if(e.code==='Space'){e.preventDefault();toggle()}return}
 if(!['KeyA','KeyD','KeyW','KeyS','KeyX','Space','KeyE','KeyQ','KeyF','KeyC','KeyP','KeyR'].includes(e.code))return
 e.preventDefault();if(e.repeat)return
 keys.add(e.code)
 if(e.code==='KeyR')return $('upright').click()
 if(e.code==='KeyP')return stop(!stopped)
 if(e.code==='KeyC')return view((camera+1)%5)
 if(e.code==='KeyX')return brake()
 if(e.code==='KeyA'||e.code==='KeyD')return change('motor',e.code==='KeyA'?-32:32)
 if(e.code==='KeyW'||e.code==='KeyS'){keyTime=0;return change('angle',+$('rcangle').value+(e.code==='KeyW'?1:-1))}
 action(({KeyE:'load',KeyQ:'hold',KeyF:'fire',Space:'jump'})[e.code])
}
function partInfo(){
 let set=[new Option('Select part · 96',''),...all.map(a=>new Option(label(a),a.k))]
 $('component').replaceChildren(...set)
 $('component').onchange=e=>{selected=all.find(a=>a.k===e.target.value);highlight()}
}
partInfo()

const opts=[['heading','Initial heading',0,359,1,0,'°'],['angle','Motor 2 · Spring tilt',-30,30,1,0,'°'],['k','Spring stiffness',0,2300,1,1743,' N/m'],['payload','Payload',0,500,10,0,' g'],['mu','Ground friction',.1,1.2,.05,.75,'']]
for(let [id,title,min,max,step,value,unit] of opts){
 $('params').insertAdjacentHTML('beforeend','<div><label for="'+id+'"><span>'+title+'</span><output></output></label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></div>')
 $(id).oninput=()=>{refresh();invalidate()}
}
function refresh(){
 $('heading').max=$('drive').checked?90:359
 $('heading').previousElementSibling.firstChild.textContent=$('drive').checked?'Motor 1 · Turn target':'Initial heading'
 for(let [id,,,,,,unit]of opts)$(id).previousElementSibling.lastChild.value=$(id).value+unit
}
const params=()=>Object.fromEntries([...opts.map(([k])=>[k,+$(k).value]),...['drive','full','land'].map(k=>[k,$(k).checked])])
for(let k of ['drive','full','land'])$(k).onchange=()=>{refresh();invalidate()}
refresh()
function pause(){playing=false;$('play').textContent='Play'}
function invalidate(){
 pause();record=null;model='';index=0;dirty=true;$('time').value=0;$('stats').textContent='Run the test with the new settings.';$('msg').textContent='';plot()
}
function preview(){
 let p=params(),h=p.drive?0:-p.heading*D
 return {q:[-.031*Math.sin(h),.031*Math.cos(h),.099,Math.cos(h/2),0,0,Math.sin(h/2),0,0,p.angle*D,.001146855],F:p.k*.035148,x:.035148,t:0}
}
function yaw(q){return -Math.atan2(2*(q[3]*q[6]+q[4]*q[5]),1-2*(q[5]**2+q[6]**2))/D}
function draw(){
 let realtime=live&&tIntro<0&&snap,a=realtime||record?.frames[Math.floor(index)]||preview(),{q,c,t}=a,rot=new M().makeRotationFromQuaternion(new T.Quaternion(q[4],q[5],q[6],q[3])),base=trans(...q.slice(0,3).map(x=>1000*x)).multiply(rot).multiply(trans(0,0,-90)),tilt=trans(0,0,90).multiply(rx(q[9])).multiply(trans(0,0,-90)),d=q[10]*1000
 let pin=t<0?-.199+(1.147-d)/11:-.199-Math.min(t,.15)
 if(realtime)pin=a.gear
 for(let {o,k,g,off} of all){
 let mat=base.clone()
 if(['tilt','pinion','slide'].includes(g))mat.multiply(tilt)
 if(g==='left'||g==='right')mat.multiply(trans(0,-31,90)).multiply(rx(q[g==='left'?7:8])).multiply(trans(0,31,-90))
 if(g==='slide')mat.multiply(trans(0,0,d))
 if(g==='pinion')mat.multiply(trans(0,34,108)).multiply(rx(pin)).multiply(trans(0,-34,-108))
 if(k.includes('Compression_Spring'))mat.multiply(trans(0,0,139.5)).multiply(new M().makeScale(1,1,(36-d)/36)).multiply(trans(0,0,-139.5))
 mat.multiply(trans(...off.map(x=>x*spread)))
 o.matrix.copy(mat);o.matrixWorldNeedsUpdate=true
 }
 point.visible=!!c&&com&&!spread&&tIntro<0;trace.visible=point.visible
 liveTrace.visible=false;
 if(c&&tIntro<0){
 point.position.set(...c.map(u=>u*1000));trace.geometry.setDrawRange(0,Math.floor(index)+1)
 {let target=new V(0,-31,90).applyMatrix4(base);if(camera!==4)target.z-=Math.max(-35,Math.min(35,.6*(target.z-99)))/Math.max(1,cam.zoom);cam.position.add(target.clone().sub(orbit.target));orbit.target.copy(target)
 if(alignOnce && (camera===1||camera===2)){alignOnce=false;
 let axle=new V(1,0,0).transformDirection(rot)
 let dir=camera===2?axle:new V(-axle.y,axle.x,0).normalize()
 if(dir.lengthSq()<.00001)dir.set(0,1,0)
 cam.position.copy(target).addScaledVector(dir,900)
 }
 orbit.update()}
 $('time').value=Math.floor(index)
 }
 grid.position.set(Math.round(orbit.target.x/50)*50,Math.round(orbit.target.y/50)*50,0)
 if(realtime)renderLive(a)
 else{
 $('clock').value=Math.round(t*1000)+' ms'
 $('hud').innerHTML=(c?t<0?'Setup':t<record.air?'Release':record.air!==null&&(!record.end||t<record.end)?'Flight':record.end?'Landing':'Contact':'boing · Preview')+'<br>Heading '+fmt((yaw(q)+360)%360)+'° · Motor 2 '+fmt(q[9]/D)+'°<br>'+fmt(a.x*1000)+' mm · '+fmt(a.F)+' N'
 if(c&&tIntro<0){$('height').textContent=fmt((c[2]-record.z)*1000);plot()}
 }
 ren.render(scene,cam);dirty=false
 let l=$('cmLabel');l.hidden=!point.visible
 if(point.visible){let v=point.position.clone().project(cam);l.style.left=((v.x+1)*stage.clientWidth/2+8)+'px';l.style.top=((1-v.y)*stage.clientHeight/2-12)+'px'}
}
function resize(){
 let w=stage.clientWidth,h=stage.clientHeight,s=Math.max(174,186*h/w)
 cam.left=-(cam.right=s*w/h);cam.top=-(cam.bottom=-s);cam.updateProjectionMatrix();ren.setSize(w,h);dirty=true;plot()
}
let alignOnce=false;function view(j){
 camera=j;alignOnce=j===1||j===2;orbit.enableRotate=true;cam.position.set(...[[-490,730,350],[0,900,0],[900,0,0],[0,.01,900],[-450,690,310]][j]);orbit.target.set(0,-5,100);if(live&&snap){let dx=new V(snap.c[0]*1000,snap.c[1]*1000+5,0);cam.position.add(dx);orbit.target.add(dx)}cam.zoom=spread?.58:1;cam.updateProjectionMatrix();orbit.update()
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',i===j));dirty=true
}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>view(i))
$('fit').onclick=()=>view(0);orbit.addEventListener('change',()=>dirty=true)
new ResizeObserver(resize).observe(stage)
function highlight(){
 let filter=[/./,/^0[23]/,/^0[45]/,/^0[567]|S[123]/,/^06|Rack|Guide_Rod/,/^08/,/^09|MPU/][mode]
 for(let a of all){
 let ok=selected?selected===a:filter.test(a.k),m=a.o.material
 m.opacity=ok?1:.075;m.transparent=!ok;m.depthWrite=ok;m.color.copy(ok?a.col:new T.Color(0xa0ccdc));m.needsUpdate=true
 }
 $('component').value=selected?.k||''
 $('tag').innerHTML=selected?'<button id="dismiss">×</button><b>'+label(selected)+'</b>'+desc[selected.k][1]+'<small>'+selected.k+' · '+fmt(selected.m,2)+' g</small>':''
 if(selected)$('dismiss').onclick=()=>{selected=null;highlight()}
 dirty=true
}
$('focus').onchange=()=>{selected=null;mode=$('focus').selectedIndex;highlight()}
let down
ren.domElement.onpointerdown=e=>down=[e.clientX,e.clientY]
ren.domElement.onpointerup=e=>{
 if(tIntro>=0){finishIntro();return}
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return
 let rect=stage.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),cam)
 let hits=ray.intersectObjects(all.map(a=>a.o)),hit=hits.find(h=>h.object.material.opacity===1)||hits[0],p=all.find(a=>a.o===hit?.object)
 selected=p===selected?null:p;highlight()
}
function exp(b){spread=+b;$('explode').classList.toggle('on',b);cam.zoom=b?.56:1;cam.updateProjectionMatrix();dirty=true}
$('explode').onclick=()=>{pause();exp(!spread)}
$('com').onclick=()=>{com=!com;$('com').classList.toggle('on',com);dirty=true}
function plot(){
 let canvas=$('plot'),w=canvas.clientWidth*2,h=canvas.clientHeight*2;if(!w)return
 canvas.width=w;canvas.height=h
 let ctx=canvas.getContext('2d');ctx.strokeStyle='#294158';ctx.lineWidth=2
 for(let y of [10,h/2,h-8]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
 if(!record){$('height').textContent='—';return}
 let {frames,z,max,min}=record,X=i=>w*i/(frames.length-1),Y=c=>8+(max-c)/(max-min)*(h-16)
 ctx.strokeStyle='#ce83ff';ctx.lineWidth=3;ctx.beginPath();frames.forEach((f,i)=>ctx.lineTo(X(i),Y(f.c[2])));ctx.stroke()
 for(let [u,color]of [[record.zero,'#a4b7d9'],[index,'#ffb35c']]){ctx.beginPath();ctx.strokeStyle=color;ctx.moveTo(X(u),0);ctx.lineTo(X(u),h);ctx.stroke()}
}
function show(r){
 record=r;index=0;let fs=r.frames,zs=fs.map(f=>f.c[2]);r.zero=fs.findIndex(f=>f.t>=-1e-7);r.z=zs[r.zero];r.max=Math.max(...zs)+.001;r.min=Math.min(...zs)-.001
 trace.geometry.dispose();trace.geometry=new T.BufferGeometry().setFromPoints(fs.map(f=>new V(...f.c.map(x=>x*1000))))
 $('time').max=fs.length-1;let p=params(),x=fs[r.zero].x,E=.5*p.k*(x*x-.0025**2),m=1.147981997+p.payload/1000
 $('stats').innerHTML=[['Jump height',fmt(r.peak)+' mm'],['Horizontal distance',r.end?fmt(r.range)+' mm':'—'],['Flight time',r.end?fmt((r.end-r.air)*1000,0)+' ms':'—'],['First contact',r.first||'No flight'],['Spring energy',fmt(E,3)+' J'],['Ideal rise',fmt(E/(m*9.81)*1000)+' mm'],['Total mass',fmt(m,3)+' kg'],['Release heading',fmt((yaw(fs[r.zero].q)+360)%360)+'°']].map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('')
 $('msg').textContent='Results through first landing. The line marks release.';dirty=true
}
let worker=new Worker('./worker.js',{type:'module'}),rows=[]
function lock(b){busy=b;for(let el of document.querySelectorAll('#lab input,#lab button'))el.disabled=b}
function fail(e){lock(false);$('msg').textContent='Calculation error '+e}
worker.onerror=e=>fail(e.message)
worker.onmessage=({data:a})=>{
 if(a.error)return fail(a.error)
 if(a.result){model=a.model;lock(false);show(a.result);toggle();return}
 let s=a.stats;rows.push([a.angle,s.peak,s.range,s.end?(s.end-s.air)*1000:0,s.first||'no flight']);$('msg').textContent=rows.length+' / 61 tests'
 if(a.angle===30){lock(false);let best=rows.slice().sort((a,b)=>b[2]-a[2])[0];$('msg').textContent='Longest horizontal distance '+fmt(best[2])+' mm ('+best[0]+'°).';download('acilar.csv',[['Motor_2_deg','COM_mm','XY_mm','flight_ms','first'],...rows])}
}
function go(sweep=false){if(busy)return;pause();if(spread)exp(false);lock(true);rows=[];$('msg').textContent='Running MuJoCo…';worker.postMessage({params:params(),sweep})}
$('go').onclick=()=>go();$('sweep').onclick=()=>go(true)
function toggle(){
 if(!record)return go();if(spread)exp(false)
 if(playing)pause();else{if(index>=record.frames.length-1)index=0;playing=true;$('play').textContent='Stop'}
}
$('play').onclick=toggle;$('time').oninput=()=>{pause();index=+$('time').value;dirty=true}
$('reset').onclick=()=>{pause();index=0;exp(false);view(0);selected=null;mode=$('focus').selectedIndex=0;highlight()}
$('info').onclick=()=>$('notes').showModal()
function download(name,data){
 let a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([typeof data==='string'?data:'\ufeff'+data.map(row=>row.join(';')).join('\n')],{type:name.endsWith('.csv')?'text/csv;charset=utf-8':'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('csv').onclick=()=>record?download('deney.csv',[['ms','cx_mm','cy_mm','cz_mm','height_mm','heading_deg','Motor_2_deg','spring_mm','spring_N','contacts'],...record.frames.map(a=>[a.t*1000,...a.c.map(u=>u*1000),(a.c[2]-record.z)*1000,yaw(a.q),a.q[9]/D,a.x*1000,a.F,a.n].map(x=>fmt(x,5)))]):$('msg').textContent='Run a test first.'
$('mjcf').onclick=()=>model?download('boing.xml',model):alert('Run a test first.')
let demo=null,saved=null
function beginIntro(){
 if(!demo||busy)return
 brake()
 pause();saved=[record,index];record=demo;selected=null;mode=$('focus').selectedIndex=0;highlight();tIntro=0;startIntro=performance.now();document.body.classList.add('intro');resize()
}
function introAt(t){
 if(tIntro<0)beginIntro()
 tIntro=t
 let step=(a,b)=>motion(clamp((t-a)/(b-a))),rot=-1.12+step(0,5.9)*2.06+.23*step(6,9)
 spread=1-step(.2,3.7);cam.zoom=.46+.56*step(.2,4)+.11*step(4,5.6)-.16*step(5.6,6.9)+.1*step(6.9,9.6)
 let dist=cam.right*(.29+.06*step(2,5)-.11*step(6.1,8.7))/cam.zoom
 orbit.target.set(dist*Math.cos(rot),dist*Math.sin(rot),104)
 cam.position.copy(orbit.target).add(new V(-800*Math.sin(rot),800*Math.cos(rot),430-215*step(1,6)));cam.updateProjectionMatrix();orbit.update()
 let n=t<3.25?0:t<5.95?1:2
 $('ct').textContent=['boing','jumping robot','lift-off'][n]
 $('cs').textContent=['omerhub','96 parts · 3 motors','MuJoCo · slow motion'][n]
 $('caption').style.opacity=Math.min(step(0,.45),1-step(9.4,10),...([3.25,5.95].map(k=>clamp(Math.abs(t-k)*4))))
 let phase=clamp((t-6.15)/3.34)
 index=clamp(demo.zero-2+phase*93,0,demo.frames.length-1)
 draw()
}
function finishIntro(){
 if(tIntro<0)return
 tIntro=-1;[record,index]=saved;document.body.classList.remove('intro');resize();exp(false);view(live?4:0);dirty=true
}
$('intro').onclick=beginIntro
window.onkeydown=key
let last=0
function tick(now){
 let seconds=Math.min(.075,(now-last)/1000);last=now
 if(tIntro>=0){if(!window.manual){let t=(now-startIntro)/1000;if(t>10)finishIntro();else introAt(t)}}
 else{
 if(live)pump(seconds)
 if(playing&&record&&!live){index+=seconds*500*(record.frames[Math.floor(index)].t<-.18?1:+$('speed').value);if(index>=record.frames.length-1){index=record.frames.length-1;pause()}dirty=true}
 if(dirty)draw()
 }
 requestAnimationFrame(tick)
}
window.introAt=introAt
newSession();resize();view(4);requestAnimationFrame(tick)
let warm=new Worker('./worker.js',{type:'module'})
warm.onmessage=({data:a})=>{if(a.error)return fail(a.error);model=a.model;demo=a.result;demo.zero=demo.frames.findIndex(f=>f.t>=-1e-7);demo.z=demo.frames[demo.zero].c[2];warm.terminate();$('ready').textContent='●  MuJoCo 4.2';$('go').disabled=false}
warm.onerror=e=>fail(e.message)
warm.postMessage({params:{angle:-14}})
