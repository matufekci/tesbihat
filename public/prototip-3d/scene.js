import * as THREE from './vendor/three.module.min.js'

const canvas = document.querySelector('#scene')
const stage = document.querySelector('#stage')
const tap = document.querySelector('#tap')
const status = document.querySelector('#status')
const countNode = document.querySelector('#count')
const confirm = document.querySelector('#confirm')
const soundButton = document.querySelector('#sound')
const vibrationButton = document.querySelector('#vibrate')
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
let count = 0, sound = false, vibration = false, audio, renderer, scene, camera, strand, beads = [], materialType = 'amber'
let phase = 0, destination = 0, lastTime = 0, pointerX = 0, pointerY = 0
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
function materialTexture(kind) {
  const image = document.createElement('canvas'); image.width = 256; image.height = 256
  const context = image.getContext('2d'); const data = context.createImageData(256, 256)
  let seed = kind === 'amber' ? 7919 : 9973
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const p = (y * 256 + x) * 4
    const grain = random() - .5
    if (kind === 'amber') {
      const cloud = Math.sin(x * .047 + Math.sin(y * .042) * 1.8) * Math.sin(y * .052 + x * .018)
      const depth = Math.max(0, Math.min(1, .52 + cloud * .23 + grain * .09))
      data.data[p] = 85 + depth * 104; data.data[p + 1] = 38 + depth * 67; data.data[p + 2] = 13 + depth * 29
    } else {
      const wave = Math.sin(y * .24 + Math.sin(x * .028) * 3) * .5 + Math.sin(y * .64 + x * .025) * .17
      const depth = Math.max(0, Math.min(1, .45 + wave * .22 + grain * .12))
      data.data[p] = 34 + depth * 53; data.data[p + 1] = 24 + depth * 33; data.data[p + 2] = 17 + depth * 21
    }
    data.data[p + 3] = 255
  }
  context.putImageData(data, 0, 0)
  const texture = new THREE.CanvasTexture(image); texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
function makeMaterials() {
  return {
    amber: new THREE.MeshPhysicalMaterial({map:materialTexture('amber'),color:0xffffff,metalness:.03,roughness:.24,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.5}),
    wood: new THREE.MeshPhysicalMaterial({map:materialTexture('wood'),color:0xffffff,metalness:.01,roughness:.44,clearcoat:.5,clearcoatRoughness:.3,envMapIntensity:1.15})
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
    const thread = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePoints),100,.04,8,false),new THREE.MeshStandardMaterial({color:0x94734a,roughness:.8}))
    strand.add(thread)
    const geometry = beadGeometry()
    for(let i=-6;i<=6;i++){const mesh=new THREE.Mesh(geometry,materials.amber);strand.add(mesh);beads.push({mesh,index:i})}
    resize();window.addEventListener('resize',resize);render(0)
  } catch { document.querySelector('#fallback').hidden=false; document.querySelector('.stage-label').hidden=true; status.textContent='3D desteklenmiyor; sayaç çalışmaya devam eder.' }
}
function resize(){if(!renderer)return;const width=stage.clientWidth,height=stage.clientHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.z=width/height<1.05?14:12;camera.updateProjectionMatrix()}
function render(time) {
  if(!renderer)return
  const delta=Math.min(.05,(time-lastTime)/1000 || .016);lastTime=time
  phase += (destination-phase)*(reduced.matches?1:1-Math.exp(-delta*9))
  const offset=phase-Math.floor(phase)
  beads.forEach(({mesh,index})=>{const x=(index-offset)*.91;mesh.position.set(x,-.075*x*x+.18,0);mesh.rotation.set(0,phase*.26+index*.19,Math.PI/2+Math.atan(-.15*x))})
  strand.rotation.y+=(pointerX*.08-strand.rotation.y)*.045;strand.rotation.x+=(pointerY*.045-strand.rotation.x)*.045
  renderer.render(scene,camera);if(!document.hidden)window.requestAnimationFrame(render)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&renderer){lastTime=0;window.requestAnimationFrame(render)}})
function tone(){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;audio ||= new Audio();if(audio.state==='suspended')audio.resume();const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.setValueAtTime(materialType==='wood'?490:730,t);osc.frequency.exponentialRampToValueAtTime(materialType==='wood'?260:340,t+.065);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.065,t+.004);gain.gain.exponentialRampToValueAtTime(.0001,t+.095);osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.1)}catch{status.textContent='Bu cihazda ses kullanılamıyor.'}}
function update(){countNode.textContent=count;tap.disabled=count>=33;tap.setAttribute('aria-label',`Tesbih tanesini çek, ${count} / 33`);confirm.hidden=count<33;document.querySelector('#hint').textContent=count>=33?'TEKRAR TAMAMLANDI':'DOKUNUN VEYA TANEYİ SOLA ÇEKİN'}
function advance() {
  if(count>=33)return
  count++;destination=count
  if(sound)tone()
  if(vibration&&navigator.vibrate)navigator.vibrate(Math.round(10+80*(count-1)/32))
  update()
  if(count===33){status.textContent='33 tekrar tamamlandı; onaylayabilirsiniz.';confirm.focus()}
}
tap.addEventListener('click', event => {
  if(suppressClick && event.detail !== 0){suppressClick=false;return}
  suppressClick=false;advance()
})
tap.addEventListener('pointerdown', event => {
  if (event.button !== 0 || tap.disabled) return
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY,active:false,fraction:0}
})
tap.addEventListener('pointermove', event => {
  if(gesture && gesture.id===event.pointerId){
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y
    if(!gesture.active && dx < -12 && Math.abs(dx)>Math.abs(dy)*1.3){gesture.active=true;tap.setPointerCapture(event.pointerId)}
    if(gesture.active){
      gesture.fraction=Math.min(1,Math.max(0,-dx/Math.max(90,stage.clientWidth*.4)))
      destination=count+gesture.fraction
      event.preventDefault();return
    }
  }
  if(reduced.matches||event.pointerType==='touch')return
  const r=stage.getBoundingClientRect();pointerX=(event.clientX-r.left)/r.width-.5;pointerY=(event.clientY-r.top)/r.height-.5
})
tap.addEventListener('pointerup', event => {
  if(!gesture || gesture.id!==event.pointerId)return
  const finished=gesture;gesture=null
  if(finished.active){
    suppressClick=true
    if(finished.fraction>=.3)advance();else destination=count
    window.setTimeout(()=>{suppressClick=false},400)
  }
})
tap.addEventListener('pointercancel',()=>{gesture=null;destination=count})
tap.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0})
document.querySelectorAll('.material').forEach(button=>button.addEventListener('click',()=>{materialType=button.dataset.material;document.querySelectorAll('.material').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));if(materials)beads.forEach(({mesh})=>{mesh.material=materials[materialType]});status.textContent=materialType==='amber'?'Kehribar malzeme seçildi.':'Abanoz malzeme seçildi.'}))
soundButton.addEventListener('click',()=>{sound=!sound;soundButton.setAttribute('aria-pressed',String(sound));soundButton.textContent=sound?'♪  Ses açık':'♪  Ses kapalı';if(sound)tone()})
vibrationButton.addEventListener('click',()=>{if(typeof navigator.vibrate!=='function'){status.textContent='Bu tarayıcı titreşimi desteklemiyor; Android uygulamasında ayrıca denenmeli.';return}vibration=!vibration;vibrationButton.setAttribute('aria-pressed',String(vibration));vibrationButton.textContent=vibration?'◌  Titreşim açık':'◌  Titreşim kapalı';if(vibration)navigator.vibrate(20)})
document.querySelector('#reset').addEventListener('click',()=>{count=0;destination=0;update();status.textContent='Demo sayacı sıfırlandı.';tap.focus()})
confirm.addEventListener('click',()=>{status.textContent='Tamamlandı. Bu ön izleme başka bir zikre geçmez.'})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null;document.querySelector('#fallback').hidden=false;status.textContent='3D görüntü durdu; sayaç kullanılabilir.'})
update();initScene()
