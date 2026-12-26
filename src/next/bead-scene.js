import { resinMaps } from './bead-texture.js'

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
// Color and fine surface maps are shared by all beads of each variant.
function makeResinTextures(THREE, variant) {
  const { color, surface } = resinMaps(256, variant)
  const make = (pixels, colorMap) => {
    const image = document.createElement('canvas'); image.width = 256; image.height = 256
    const context = image.getContext('2d'), data = context.createImageData(256, 256)
    data.data.set(pixels); context.putImageData(data, 0, 0)
    const texture = new THREE.CanvasTexture(image)
    if (colorMap) texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }
  return { color:make(color, true), surface:make(surface, false) }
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
  return Array.from({length:3}, (_, variant) => {
    const maps = makeResinTextures(THREE, variant)
    return new THREE.MeshPhysicalMaterial({
      map:maps.color, roughnessMap:maps.surface, bumpMap:maps.surface, bumpScale:.012,
      color:0xffffff, metalness:.01, roughness:.62,
      clearcoat:.65, clearcoatRoughness:.23, envMapIntensity:1.05
    })
  })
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
  renderer.toneMappingExposure = 1.05
  const scene = new THREE.Scene()
  const environment = studioTexture(THREE)
  scene.environment = environment
  const camera = new THREE.OrthographicCamera(-6, 6, 2, -2, .1, 50)
  camera.position.z = 12
  scene.add(new THREE.AmbientLight(0xffe0b9, 1.05))
  for (const [color, intensity, position] of [[0xffe3c0,2.5,[-3,6,8]],[0xe9ad6a,1.25,[4,-2,4]],[0xffcc85,1.6,[2,3,-5]]]) {
    const light = new THREE.DirectionalLight(color, intensity)
    light.position.set(...position); scene.add(light)
  }
  const strand = new THREE.Group(); scene.add(strand)
  const materials = makeMaterials(THREE)
  const curveHeight = x => -.025*x*x+.24
  const points = []
  for (let x=-7; x<=7; x+=.25) points.push(new THREE.Vector3(x,curveHeight(x),0))
  const threadGeometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),100,.04,8,false)
  const threadMaterial = new THREE.MeshStandardMaterial({color:0x94734a,roughness:.8})
  strand.add(new THREE.Mesh(threadGeometry,threadMaterial))
  const geometry = beadGeometry(THREE)
  const shadowTexture = makeShadowTexture(THREE)
  const shadowMaterial = new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,opacity:.7})
  const shadowGeometry = new THREE.PlaneGeometry(1.28,1.1)
  const beads=[]
  for(let i=-6;i<=6;i++) {
    const mesh=new THREE.Mesh(geometry,materials[((i%3)+3)%3])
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
    else if(destination!==phase) {
      if(startedAt===null)startedAt=time
      const progress=Math.min(1,(time-startedAt)/duration)
      const ease=1-(1-progress)**3
      phase=startPhase+(destination-startPhase)*ease
      if(progress===1){phase=destination;startedAt=null}
    }
    canvas.dataset.motionPhase=phase.toFixed(4)
    const whole=Math.floor(phase), offset=phase-whole
    beads.forEach(({mesh,shadow,index})=>{
      const x=(index-offset)*.91, pull=Math.sin(Math.PI*offset), y=curveHeight(x)-.08*pull*Math.exp(-x*x/9), slope=-.05*x
      mesh.material=materials[(((index+whole)%3)+3)%3]
      mesh.position.set(x,y,0)
      // Rotate about the bead’s own threaded axis, keeping its bore aligned with the cord.
      mesh.rotation.set(0,0,Math.PI/2+Math.atan(slope));mesh.rotateY(phase*.7+index*.19)
      const variation=index+whole, radial=1+.025*Math.sin(variation*1.71), axial=1+.035*Math.cos(variation*1.27)
      mesh.scale.set(radial,axial,radial)
      shadow.position.set(x+.10,y-.13,-.55);shadow.rotation.z=Math.atan(slope)
    })
    renderer.render(scene,camera)
    if(destination!==phase)frame=window.requestAnimationFrame(render)
  }
  function resize(){
    const width=canvas.clientWidth, height=canvas.clientHeight
    if(!width || !height)return
    renderer.setSize(width,height,false)
    const aspect=width/height, viewWidth=Math.max(10.8, aspect*1.85), viewHeight=viewWidth/aspect
    camera.left=-viewWidth/2;camera.right=viewWidth/2;camera.top=viewHeight/2;camera.bottom=-viewHeight/2
    camera.updateProjectionMatrix();invalidate()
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
      for(const material of materials){material.map.dispose();material.roughnessMap.dispose();material.dispose()}
      renderer.dispose()
    }
  }
}
