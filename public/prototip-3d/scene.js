import * as THREE from './vendor/three.module.min.js'
import { cordDeflection, cordSlope, beadVariant } from './motion.js'

const canvas = document.querySelector('#scene')
const stage = document.querySelector('#stage')
const tap = document.querySelector('#tap')
const status = document.querySelector('#status')
const countNode = document.querySelector('#count')
const confirm = document.querySelector('#confirm')
const soundButton = document.querySelector('#sound')
const vibrationButton = document.querySelector('#vibrate')
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
let count = 0, sound = false, vibration = false, renderer, scene, camera, strand, beads = [], materialType = 'amber'
let phase = 0, destination = 0, velocity = 0, lastTime = 0, pointerX = 0, pointerY = 0
let frame = 0, shadowTexture, threadGeometry, threadBase
let gesture = null, suppressClick = false

// A local, procedural studio environment supplies realistic soft reflections.
function studioTexture() {
  const image = document.createElement('canvas'); image.width = 1024; image.height = 512
  const c = image.getContext('2d')
  const bg = c.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#655b4f'); bg.addColorStop(.45, '#181815'); bg.addColorStop(1, '#080907')
  c.fillStyle = bg; c.fillRect(0, 0, 1024, 512)
  for (const [x,y,rx,ry,alpha] of [[250,145,135,70,.85],[735,180,90,130,.40],[530,95,170,25,.38]]) {
    c.save(); c.translate(x,y); c.scale(rx,ry); const g=c.createRadialGradient(0,0,0,0,0,1); g.addColorStop(0,`rgba(255,239,212,${alpha})`); g.addColorStop(1,'rgba(255,218,170,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();c.restore()
  }
  const texture = new THREE.CanvasTexture(image); texture.mapping = THREE.EquirectangularReflectionMapping; texture.colorSpace = THREE.SRGBColorSpace; return texture
}
// Seeded procedural maps keep both materials distinct without external images.
function materialTexture(kind, variant) {
  const image = document.createElement('canvas'); image.width = 256; image.height = 256
  const context = image.getContext('2d'); const data = context.createImageData(256, 256)
  let seed = (kind === 'amber' ? 7919 : 9973) + variant * 917
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const p = (y * 256 + x) * 4
    const grain = random() - .5
    if (kind === 'amber') {
      const cloud = Math.sin(x * .047 + Math.sin(y * .042 + variant) * 1.8 + variant * 1.7) * Math.sin(y * .052 + x * .018 + variant)
      const depth = Math.max(0, Math.min(1, .52 + cloud * .23 + grain * .09))
      data.data[p] = 85 + depth * 104; data.data[p + 1] = 38 + depth * 67; data.data[p + 2] = 13 + depth * 29
    } else {
      const wave = Math.sin(y * .24 + Math.sin(x * .028 + variant) * 3 + variant) * .5 + Math.sin(y * .64 + x * .025 + variant) * .17
      const depth = Math.max(0, Math.min(1, .45 + wave * .22 + grain * .12))
      data.data[p] = 34 + depth * 53; data.data[p + 1] = 24 + depth * 33; data.data[p + 2] = 17 + depth * 21
    }
    data.data[p + 3] = 255
  }
  context.putImageData(data, 0, 0)
  const texture = new THREE.CanvasTexture(image); texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
// A soft contact shadow behind each bead gives separation from the background.
function makeShadowTexture() {
  const image=document.createElement('canvas');image.width=128;image.height=128
  const ctx=image.getContext('2d');const g=ctx.createRadialGradient(64,64,4,64,64,64)
  g.addColorStop(0,'rgba(0,0,0,.62)');g.addColorStop(.45,'rgba(0,0,0,.30)');g.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  return new THREE.CanvasTexture(image)
}
function makeMaterials() {
  const make = (kind, variant) => new THREE.MeshPhysicalMaterial({
    map:materialTexture(kind,variant), color:0xffffff, metalness:kind==='amber'?.03:.01,
    roughness:kind==='amber'?.24:.44, clearcoat:kind==='amber'?1:.5,
    clearcoatRoughness:kind==='amber'?.12:.3, envMapIntensity:kind==='amber'?1.5:1.15
  })
  return {
    amber:Array.from({length:3},(_,i)=>make('amber',i)),
    wood:Array.from({length:3},(_,i)=>make('wood',i))
  }
}

// A revolved profile leaves a real passage for the thread rather than hiding it in a sphere.
function beadGeometry() {
  const points = [[.065,-.36],[.09,-.39],[.18,-.37],[.30,-.29],[.40,-.15],[.43,0],
    [.40,.15],[.30,.29],[.18,.37],[.09,.39],[.065,.36],[.065,-.36]]
  return new THREE.LatheGeometry(points.map(([radius, height]) => new THREE.Vector2(radius,height)), 48)
}
let materials
function initScene() {
  try {
    renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2
    scene = new THREE.Scene(); scene.environment = studioTexture()
    camera = new THREE.PerspectiveCamera(33,1,.1,50); camera.position.set(0,0,12)
    scene.add(new THREE.AmbientLight(0xffe0b9,1.35))
    const key = new THREE.DirectionalLight(0xffe3c0,3.1); key.position.set(-3,6,8);scene.add(key)
    const fill = new THREE.DirectionalLight(0xdf9450,1.8); fill.position.set(4,-2,4);scene.add(fill)
    const rim = new THREE.DirectionalLight(0xffcc85,2.3); rim.position.set(2,3,-5);scene.add(rim)
    strand = new THREE.Group();scene.add(strand);materials = makeMaterials()
    const curvePoints=[];for(let x=-6;x<=6;x+=.25)curvePoints.push(new THREE.Vector3(x,-.075*x*x+.18,0))
    threadGeometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePoints),100,.04,8,false)
    threadBase = threadGeometry.attributes.position.array.slice()
    const thread = new THREE.Mesh(threadGeometry,new THREE.MeshStandardMaterial({color:0x94734a,roughness:.8}))
    strand.add(thread)
    const geometry = beadGeometry()
    shadowTexture=makeShadowTexture()
    const shadowMaterial=new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,opacity:.7})
    const shadowGeometry=new THREE.PlaneGeometry(1.28,1.1)
    for(let i=-6;i<=6;i++){
      const mesh=new THREE.Mesh(geometry,materials.amber[((i%3)+3)%3])
      const shadow=new THREE.Mesh(shadowGeometry,shadowMaterial)
      strand.add(shadow,mesh);beads.push({mesh,shadow,index:i})
    }
    resize();window.addEventListener('resize',resize);invalidate()
  } catch { document.querySelector('#fallback').hidden=false; document.querySelector('.stage-label').hidden=true; status.textContent='3D desteklenmiyor; sayaç çalışmaya devam eder.' }
}
function invalidate(){
  if(renderer && !document.hidden && !frame){lastTime=0;frame=window.requestAnimationFrame(render)}
}
function resize(){if(!renderer)return;const width=stage.clientWidth,height=stage.clientHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.z=width/height<1.05?14:12;camera.updateProjectionMatrix();invalidate()}
function render(time) {
  frame=0
  if(!renderer || document.hidden)return
  const delta=Math.min(.035,(time-lastTime)/1000 || .016);lastTime=time
  if(reduced.matches){phase=destination;velocity=0}
  else {
    velocity += (destination-phase)*80*delta
    velocity *= Math.exp(-15*delta)
    phase += velocity*delta
    if(Math.abs(destination-phase)<.0001 && Math.abs(velocity)<.001){phase=destination;velocity=0}
  }
  const whole=Math.floor(phase), offset=phase-whole
  // Pull the centre of the cord slightly as the strand moves. This is an
  // illustrative deformation, not a physical rope simulation.
  const tension=gesture?.active ? gesture.fraction : Math.min(1,Math.abs(destination-phase)*1.2)
  const bend=(x)=>cordDeflection(x,tension)
  const bendSlope=(x)=>cordSlope(x,tension)
  if(threadGeometry && threadBase){
    const positions=threadGeometry.attributes.position
    for(let i=0;i<positions.count;i++) positions.array[i*3+1]=threadBase[i*3+1]+bend(threadBase[i*3])
    positions.needsUpdate=true
  }
  beads.forEach(({mesh,shadow,index})=>{
    const x=(index-offset)*.91, y=-.075*x*x+.18+bend(x)
    const slope=-.15*x+bendSlope(x)
    const variant=beadVariant(index,whole)
    const chosen=materials[materialType][variant]
    if(mesh.material!==chosen)mesh.material=chosen
    mesh.position.set(x,y,0);mesh.rotation.set(0,phase*.26+index*.19,Math.PI/2+Math.atan(slope))
    shadow.position.set(x+.10,y-.13,-.55);shadow.rotation.z=Math.atan(slope)
  })
  strand.rotation.y+=(pointerX*.08-strand.rotation.y)*.12;strand.rotation.x+=(pointerY*.045-strand.rotation.x)*.12
  renderer.render(scene,camera)
  const moving=velocity!==0 || Math.abs(destination-phase)>.0001 || Math.abs(pointerX*.08-strand.rotation.y)>.0001 || Math.abs(pointerY*.045-strand.rotation.x)>.0001
  if(moving)frame=window.requestAnimationFrame(render)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)invalidate()})
reduced.addEventListener?.('change',invalidate)

// A short recording of a real wooden block, used as an approximation rather
// than claiming that a specific bead material was recorded.
const soundPlayers = Array.from({length:4}, () => {
  const player = new window.Audio(new URL('./audio/woodblock.wav', import.meta.url).href)
  player.preload = 'auto'
  player.volume = .45
  return player
})
let soundIndex = 0
function playBeadSound() {
  const player = soundPlayers[soundIndex++ % soundPlayers.length]
  try {
    player.currentTime = 0
    const playback = player.play()
    playback?.catch(() => { if (sound) status.textContent='Ses çalınamadı; cihazın ses ve tarayıcı ayarlarını kontrol edin.' })
  } catch {
    status.textContent='Bu cihazda ses kullanılamıyor.'
  }
}
function update(){countNode.textContent=count;tap.disabled=count>=33;tap.setAttribute('aria-label',`Tesbih tanesini çek, ${count} / 33`);confirm.hidden=count<33;document.querySelector('#hint').textContent=count>=33?'TEKRAR TAMAMLANDI':'DOKUNUN VEYA TANEYİ SOLA ÇEKİN'}
function advance() {
  if(count>=33)return
  count++;destination=count;invalidate()
  if(sound)playBeadSound()
  if(vibration&&navigator.vibrate)navigator.vibrate(Math.round(10+80*(count-1)/32))
  update()
  if(count===33){status.textContent='33 tekrar tamamlandı; onaylayabilirsiniz.';confirm.focus()}
}
tap.addEventListener('click', event => {
  if(suppressClick && event.detail !== 0){suppressClick=false;return}
  suppressClick=false;advance()
})
tap.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary || tap.disabled || gesture) return
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY,active:false,fraction:0}
})
tap.addEventListener('pointermove', event => {
  if(gesture && gesture.id===event.pointerId){
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y
    if(!gesture.active && Math.abs(dx)>12 && Math.abs(dx)>Math.abs(dy)*1.3){gesture.active=true;tap.setPointerCapture(event.pointerId)}
    if(gesture.active){
      gesture.fraction=Math.min(1,Math.max(0,-dx/Math.max(90,stage.clientWidth*.4)))
      destination=count+gesture.fraction;invalidate()
      event.preventDefault();return
    }
  }
  if(reduced.matches||event.pointerType==='touch')return
  const r=stage.getBoundingClientRect();pointerX=(event.clientX-r.left)/r.width-.5;pointerY=(event.clientY-r.top)/r.height-.5;invalidate()
})
tap.addEventListener('pointerup', event => {
  if(!gesture || gesture.id!==event.pointerId)return
  const finished=gesture;gesture=null
  if(finished.active){
    suppressClick=true
    if(finished.fraction>=.3)advance();else {destination=count;invalidate()}
    window.setTimeout(()=>{suppressClick=false},400)
  }
})
function cancelGesture(event){
  if(!gesture || gesture.id!==event.pointerId)return
  gesture=null;destination=count;invalidate()
}
tap.addEventListener('pointercancel',cancelGesture)
tap.addEventListener('lostpointercapture',cancelGesture)
tap.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0;invalidate()})
document.querySelectorAll('.material').forEach(button=>button.addEventListener('click',()=>{materialType=button.dataset.material;document.querySelectorAll('.material').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));invalidate();status.textContent=materialType==='amber'?'Kehribar malzeme seçildi.':'Abanoz malzeme seçildi.'}))
soundButton.addEventListener('click',()=>{sound=!sound;soundButton.setAttribute('aria-pressed',String(sound));soundButton.textContent=sound?'♪  Ses açık':'♪  Ses kapalı';if(sound)playBeadSound()})
vibrationButton.addEventListener('click',()=>{if(typeof navigator.vibrate!=='function'){status.textContent='Bu tarayıcı titreşimi desteklemiyor; Android uygulamasında ayrıca denenmeli.';return}vibration=!vibration;vibrationButton.setAttribute('aria-pressed',String(vibration));vibrationButton.textContent=vibration?'◌  Titreşim açık':'◌  Titreşim kapalı';if(vibration)navigator.vibrate(20)})
document.querySelector('#reset').addEventListener('click',()=>{count=0;destination=0;confirm.disabled=false;invalidate();update();status.textContent='Demo sayacı sıfırlandı.';tap.focus()})
confirm.addEventListener('click',()=>{confirm.disabled=true;status.textContent='Tamamlandı. Bu ön izleme başka bir zikre geçmez. Yeniden başlamak için Sıfırla düğmesini kullanın.'})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(frame)window.cancelAnimationFrame(frame);frame=0;renderer=null;document.querySelector('#fallback').hidden=false;status.textContent='3D görüntü durdu; sayaç kullanılabilir.'})
update();initScene()
