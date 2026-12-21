import React, { useEffect, useRef, useState } from 'react'
import { QURAN } from '../data/quran.js'

function Lines({ value, className, ...props }) {
  return (Array.isArray(value) ? value : value ? [value] : []).map((line,i)=><p key={i} className={className} {...props}>{line}</p>)
}

export default function ExtraReading({ reading, scale, setScale, t, onClose }) {
  const ref=useRef(null), [showMeaning,setShowMeaning]=useState(false)
  useEffect(()=>{
    const dialog=ref.current
    const previous=document.activeElement
    dialog.showModal()
    return ()=>{dialog.close();previous?.focus?.()}
  },[])
  return <dialog ref={ref} className="nx-dialog" aria-labelledby="nx-extra-title" onCancel={event=>{event.preventDefault();onClose()}}>
    <div className="nx-extra-head nx-extra-reading-controls"><button type="button" className="nx-extra-font" dir="ltr" aria-label={t('fontSmall')} onClick={()=>setScale(s=>Math.max(.75,Math.round((s-.15)*20)/20))}>A−</button><button type="button" className="nx-extra-font" dir="ltr" aria-label={t('fontLarge')} onClick={()=>setScale(s=>Math.min(1.6,Math.round((s+.15)*20)/20))}>A+</button><button className="nx-extra-close" type="button" onClick={onClose} aria-label={t('close')}>×</button></div>
    <article className="nx-paper" style={{'--read-scale':scale}}><h1 id="nx-extra-title">{reading.title}</h1>
      <Lines value={reading.arabic} className="nx-arabic" lang="ar" dir="rtl"/>
      <Lines value={reading.latin} className="nx-latin"/>
      {reading.meaning && <div className="nx-meaning"><button aria-expanded={showMeaning} onClick={()=>setShowMeaning(v=>!v)}>{t('meaningToggle')} <span>{showMeaning?'−':'+'}</span></button>{showMeaning && <Lines value={reading.meaning} className="nx-meaning-text"/>}</div>}
      {reading.endNote && <div className="nx-endnote" role="note"><p>{reading.endNote.text}</p>{reading.endNote.ayahs?.map(n=><p className="nx-arabic" lang="ar" dir="rtl" key={n}>{QURAN['56']?.find(verse=>verse[0]===n)?.[1]} <span className="nx-verse">۝{n}</span></p>)}<p>{reading.endNote.tail}</p></div>}
    </article><button className="nx-primary nx-continue" onClick={onClose}>{t('rizikContinueAria')} <span>→</span></button>
  </dialog>
}
