import React, { useEffect, useRef } from 'react'
import { createBeadScene } from '../lib/bead-scene.js'

// The ordinary counter stays usable if WebGL or the module cannot load.
export default function BeadScene({ count }) {
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const countRef = useRef(count)
  useEffect(() => { countRef.current = count; sceneRef.current?.setCount(count) }, [count])
  useEffect(() => {
    let cancelled = false
    const canvas = canvasRef.current
    const lose = (event) => { event.preventDefault(); sceneRef.current?.dispose(); sceneRef.current = null; canvas.dataset.scene = 'unavailable' }
    canvas.addEventListener('webglcontextlost', lose)
    const url = new URL(`${import.meta.env.BASE_URL}prototip-3d/vendor/three.module.min.js`, document.baseURI).href
    import(/* @vite-ignore */ url).then((THREE) => {
      if (!cancelled) { sceneRef.current = createBeadScene(THREE, canvas, countRef.current); canvas.dataset.scene = 'ready' }
    }).catch(() => { if (!cancelled) canvas.dataset.scene = 'unavailable' })
    return () => {
      cancelled = true
      canvas.removeEventListener('webglcontextlost', lose)
      sceneRef.current?.dispose(); sceneRef.current = null
    }
  }, [])
  return <canvas ref={canvasRef} className="bead-scene" aria-hidden="true" />
}
