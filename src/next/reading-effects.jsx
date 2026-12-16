import React from 'react'

const SALAVAT_ARABIC_WORDS = ['سَيِّدِنَا', 'حَبِيبِنَا', 'أَسْعَدِنَا', 'شَفِيعِنَا']
const SALAVAT_LATIN_WORDS = ['seyyidinâ', 'habîbinâ', 'es’adinâ', 'şefî’inâ']
export function highlightSalavat(text, arabic) {
  const words = arabic ? SALAVAT_ARABIC_WORDS : SALAVAT_LATIN_WORDS
  const pieces = []
  let cursor = 0
  while (cursor < text.length) {
    const matches = words.map((word) => ({ word, index: text.indexOf(word, cursor) })).filter((match) => match.index !== -1)
    if (!matches.length) { pieces.push(text.slice(cursor)); break }
    matches.sort((a, b) => a.index - b.index)
    const { word, index } = matches[0]
    pieces.push(text.slice(cursor, index), <strong key={index} className="salavat-emphasis">{word}</strong>)
    cursor = index + word.length
  }
  return pieces
}


export function chime(enabled = true) {
  if (!enabled) return
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    const ctx = new Ctx()
    ;[523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = f
      const t0 = ctx.currentTime + i * 0.14
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.03)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9)
      o.connect(g).connect(ctx.destination)
      o.start(t0)
      o.stop(t0 + 1)
      if (i === 2) o.onended = () => { ctx.close().catch(() => {}) }
    })
  } catch { /* ses yoksa sessiz devam */ }
}

