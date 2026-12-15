import { samples } from './sample-data.js'
import { dragFraction, commitsDrag } from './swipe.js'

const $ = (selector) => document.querySelector(selector)
const home = $('#home'), reading = $('#reading'), beadButton = $('#bead-button')
let count = 0, scene = null, sceneLoading = null, gesture = null, suppressClick = false

async function loadScene() {
  if (scene || sceneLoading) return
  sceneLoading = Promise.all([import('../prototip-3d/vendor/three.module.min.js'), import('./bead-scene.js')])
  try {
    const [THREE, { createBeadScene }] = await sceneLoading
    scene = createBeadScene(THREE, $('#bead-canvas'), count)
    $('#bead-canvas').dataset.scene = 'ready'
  } catch {
    $('#bead-canvas').dataset.scene = 'unavailable'
    $('#bead-fallback').hidden = false
  } finally { sceneLoading = null }
}
$('#bead-canvas').addEventListener('webglcontextlost', (event) => {
  event.preventDefault(); scene?.dispose(); scene = null
  $('#bead-canvas').dataset.scene = 'unavailable'; $('#bead-fallback').hidden = false
})
function chooseStep(kind) {
  const entry = samples[kind], isLong = kind === 'long'
  document.querySelectorAll('[data-step]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.step === kind)))
  $('#step-kind').textContent = isLong ? 'OKUMA · ÖRNEK' : 'ZİKİR · ÖRNEK'
  $('#step-number').textContent = isLong ? '02 / 02' : '01 / 02'
  $('#step-title').textContent = entry.title
  $('#arabic').textContent = Array.isArray(entry.arabic) ? entry.arabic.join(' ') : entry.arabic
  $('#latin').textContent = entry.latin
  $('#meaning').textContent = entry.meaning
  $('.meaning').open = false
  $('.reading-card').classList.toggle('long', isLong)
  $('#counter-panel').hidden = isLong
  $('#read-note').hidden = !isLong
  if (!isLong) { loadScene(); window.requestAnimationFrame(() => scene?.setCount(count)) }
}
$('#start').addEventListener('click', () => {
  home.hidden = true; reading.hidden = false
  window.scrollTo(0,0); $('#reading-title').setAttribute('tabindex','-1'); $('#reading-title').focus({preventScroll:true})
  chooseStep('short')
})
$('#back').addEventListener('click', () => { reading.hidden = true; home.hidden = false; window.scrollTo(0,0); $('#start').focus({preventScroll:true}) })
document.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => chooseStep(button.dataset.step)))
function update() {
  $('#count').textContent = count
  beadButton.setAttribute('aria-label', `Örnek sayacı artır, ${count} / 33`)
  beadButton.disabled = count >= 33
  $('#confirm').hidden = count < 33
  scene?.setCount(count)
}
function advance() {
  if (count >= 33) return
  count++; update()
  if (count === 33) { $('#counter-status').textContent = '33 tekrar tamamlandı; onaylayabilirsiniz.'; $('#confirm').focus() }
}
beadButton.addEventListener('click', event => {
  if (suppressClick && event.detail !== 0) { suppressClick = false; return }
  suppressClick = false; advance()
})
beadButton.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || gesture) return
  gesture = {id:event.pointerId,x:event.clientX,y:event.clientY,dragged:false,fraction:0}
})
beadButton.addEventListener('pointermove', event => {
  if (!gesture || gesture.id !== event.pointerId) return
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y
  if (!gesture.dragged && Math.abs(dx)>12 && Math.abs(dx)>Math.abs(dy)*1.3) { gesture.dragged=true;beadButton.setPointerCapture(event.pointerId) }
  if (gesture.dragged) {
    gesture.fraction=dragFraction(dx, beadButton.clientWidth)
    beadButton.dataset.dragProgress=String(gesture.fraction)
    scene?.setPreview(gesture.fraction)
    event.preventDefault()
  }
})
beadButton.addEventListener('pointerup', event => {
  if (!gesture || gesture.id !== event.pointerId) return
  const finished=gesture;gesture=null
  if (!finished.dragged) return
  delete beadButton.dataset.dragProgress
  suppressClick=true
  if (commitsDrag(finished.fraction)) advance()
  else scene?.cancelPreview()
  window.setTimeout(() => { suppressClick=false },400)
})
function cancel(event) {
  if (gesture?.id!==event.pointerId) return
  gesture=null; delete beadButton.dataset.dragProgress; scene?.cancelPreview()
}
beadButton.addEventListener('pointercancel',cancel)
beadButton.addEventListener('lostpointercapture',cancel)
$('#reset').addEventListener('click', () => { count=0;$('#confirm').disabled=false;$('#counter-status').textContent='Deneme sayacı kaydedilmez.';update();beadButton.focus() })
$('#confirm').addEventListener('click', () => { $('#confirm').disabled=true;$('#counter-status').textContent='Tamamlandı. Yeniden denemek için sıfırlayabilirsiniz.' })
update()
