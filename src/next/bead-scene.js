// A local, procedural studio environment supplies realistic soft reflections.
function studioTexture(THREE) {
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
function materialTexture(THREE, kind, variant) {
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
function makeShadowTexture(THREE) {
  const image=document.createElement('canvas');image.width=128;image.height=128
  const ctx=image.getContext('2d');const g=ctx.createRadialGradient(64,64,4,64,64,64)
  g.addColorStop(0,'rgba(0,0,0,.62)');g.addColorStop(.45,'rgba(0,0,0,.30)');g.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  return new THREE.CanvasTexture(image)
}
function makeMaterials(THREE) {
  const make = (kind, variant) => new THREE.MeshPhysicalMaterial({
    map:materialTexture(THREE,kind,variant), color:0xffffff, metalness:kind==='amber'?.03:.01,
    roughness:kind==='amber'?.24:.44, clearcoat:kind==='amber'?1:.5,
    clearcoatRoughness:kind==='amber'?.12:.3, envMapIntensity:kind==='amber'?1.5:1.15
  })
  return {
    amber:Array.from({length:3},(_,i)=>make('amber',i)),
    wood:Array.from({length:3},(_,i)=>make('wood',i))
  }
}

// A revolved profile leaves a real passage for the thread rather than hiding it in a sphere.
function beadGeometry(THREE) {
  const points = [[.065,-.36],[.09,-.39],[.18,-.37],[.30,-.29],[.40,-.15],[.43,0],
    [.40,.15],[.30,.29],[.18,.37],[.09,.39],[.065,.36],[.065,-.36]]
  return new THREE.LatheGeometry(points.map(([radius, height]) => new THREE.Vector2(radius,height)), 48)
}
// Visual only: the parent remains the sole owner of the real counter.
export function createBeadScene(THREE, canvas, initialCount) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.2
  const scene = new THREE.Scene()
  const environment = studioTexture(THREE)
  scene.environment = environment
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 50)
  camera.position.z = 12
  scene.add(new THREE.AmbientLight(0xffe0b9, 1.35))
  for (const [color, intensity, position] of [[0xffe3c0,3.1,[-3,6,8]],[0xdf9450,1.8,[4,-2,4]],[0xffcc85,2.3,[2,3,-5]]]) {
    const light = new THREE.DirectionalLight(color, intensity)
    light.position.set(...position); scene.add(light)
  }
  const strand = new THREE.Group(); scene.add(strand)
  const materials = makeMaterials(THREE)
  const points = []
  for (let x=-6; x<=6; x+=.25) points.push(new THREE.Vector3(x,-.075*x*x+.18,0))
  const threadGeometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),100,.04,8,false)
  const threadMaterial = new THREE.MeshStandardMaterial({color:0x94734a,roughness:.8})
  strand.add(new THREE.Mesh(threadGeometry,threadMaterial))
  const geometry = beadGeometry(THREE)
  const shadowTexture = makeShadowTexture(THREE)
  const shadowMaterial = new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,opacity:.7})
  const shadowGeometry = new THREE.PlaneGeometry(1.28,1.1)
  const beads=[]
  for(let i=-6;i<=6;i++) {
    const mesh=new THREE.Mesh(geometry,materials.amber[((i%3)+3)%3])
    const shadow=new THREE.Mesh(shadowGeometry,shadowMaterial)
    strand.add(shadow,mesh);beads.push({mesh,shadow,index:i})
  }
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  let phase=initialCount, destination=initialCount, committed=initialCount, startPhase=initialCount, startedAt=null, frame=0, disposed=false
  const duration=650
  function invalidate(){if(!disposed && !document.hidden && !frame)frame=window.requestAnimationFrame(render)}
  function animateTo(value){startPhase=phase;destination=value;startedAt=null;invalidate()}
  function render(time) {
    frame=0
    if(disposed || document.hidden)return
    if(reduced.matches){phase=destination;startedAt=null}
    else if(Math.abs(destination-phase)>.0001) {
      if(startedAt===null)startedAt=time
      const progress=Math.min(1,(time-startedAt)/duration)
      const ease=1-(1-progress)**3
      phase=startPhase+(destination-startPhase)*ease
      if(progress===1){phase=destination;startedAt=null}
    }
    canvas.dataset.motionPhase=phase.toFixed(4)
    const whole=Math.floor(phase), offset=phase-whole
    beads.forEach(({mesh,shadow,index})=>{
      const x=(index-offset)*.91, pull=Math.sin(Math.PI*offset), y=-.075*x*x+.18-.16*pull*Math.exp(-x*x/9), slope=-.15*x
      mesh.material=materials.amber[(((index+whole)%3)+3)%3]
      mesh.position.set(x,y,0);mesh.rotation.set(0,phase*.7+index*.19,Math.PI/2+Math.atan(slope))
      shadow.position.set(x+.10,y-.13,-.55);shadow.rotation.z=Math.atan(slope)
    })
    renderer.render(scene,camera)
    if(Math.abs(destination-phase)>.0001)frame=window.requestAnimationFrame(render)
  }
  function resize(){
    const width=canvas.clientWidth, height=canvas.clientHeight
    if(!width || !height)return
    renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();invalidate()
  }
  const observer=typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
  observer?.observe(canvas)
  window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',invalidate)
  reduced.addEventListener?.('change',invalidate)
  resize()
  return {
    setCount(count){
      if(count < committed || count-committed>1){phase=count;startPhase=count;destination=count;startedAt=null;committed=count;invalidate();return}
      committed=count;animateTo(count)
    },
    // Follow the finger immediately without changing the committed count.
    setPreview(fraction){
      phase=committed+Math.max(0,Math.min(1,fraction))
      startPhase=phase;destination=phase;startedAt=null;invalidate()
    },
    cancelPreview(){animateTo(committed)},
    dispose(){
      disposed=true;if(frame)window.cancelAnimationFrame(frame)
      observer?.disconnect();window.removeEventListener('resize',resize)
      document.removeEventListener('visibilitychange',invalidate);reduced.removeEventListener?.('change',invalidate)
      geometry.dispose();threadGeometry.dispose();threadMaterial.dispose();shadowGeometry.dispose();shadowMaterial.dispose();shadowTexture.dispose();environment.dispose()
      for(const variants of Object.values(materials)) for(const material of variants){material.map.dispose();material.dispose()}
      renderer.dispose()
    }
  }
}
