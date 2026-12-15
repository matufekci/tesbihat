import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/scheherazade-new/arabic-400.css'
import { getStepsFor } from '../data/vird.js'
import { QURAN, BASMALA } from '../data/quran.js'
import { mealsOf } from '../data/meals.js'
import readings from '../data/quran-transliteration.json'
import { LANGS, translateFor } from '../lib/i18n.js'
import { createBeadScene } from './bead-scene.js'
import { dragFraction, commitsDrag } from './swipe.js'
import './next.css'

const PRAYERS = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi']
const THEMES = ['system', 'dark', 'light', 'amoled', 'rose', 'rose-dark']
const themeKey = { system:'themeSystem',dark:'themeDark',light:'themeLight',amoled:'themeAmoled',rose:'themeRose','rose-dark':'themeRoseDark' }

function Beads({ count, onCount, disabled, label }) {
  const canvasRef=useRef(null), sceneRef=useRef(null), countRef=useRef(count), gesture=useRef(null), suppress=useRef(false)
  useEffect(() => { countRef.current=count;sceneRef.current?.setCount(count) }, [count])
  useEffect(() => {
    let dead=false
    const canvas=canvasRef.current
    const lost=(event) => { event.preventDefault();sceneRef.current?.dispose();sceneRef.current=null;canvas.dataset.scene='unavailable' }
    canvas.addEventListener('webglcontextlost',lost)
    const url=new URL('../prototip-3d/vendor/three.module.min.js',document.baseURI).href
    import(/* @vite-ignore */ url).then(THREE => {
      if (!dead) { sceneRef.current=createBeadScene(THREE,canvas,countRef.current);canvas.dataset.scene='ready' }
    }).catch(() => { if (!dead) canvas.dataset.scene='unavailable' })
    return () => { dead=true;canvas.removeEventListener('webglcontextlost',lost);sceneRef.current?.dispose();sceneRef.current=null }
  }, [])
  return <button type="button" className="nx-beads" disabled={disabled} aria-label={label}
    onClick={event => { if(suppress.current && event.detail!==0){suppress.current=false;return} suppress.current=false;onCount() }}
    onPointerDown={event => { if(event.isPrimary && event.button===0 && !gesture.current) gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY,active:false,fraction:0} }}
    onPointerMove={event => { const g=gesture.current;if(!g || g.id!==event.pointerId)return;const dx=event.clientX-g.x,dy=event.clientY-g.y;if(!g.active && Math.abs(dx)>12 && Math.abs(dx)>Math.abs(dy)*1.3){g.active=true;event.currentTarget.setPointerCapture(event.pointerId)}if(g.active){g.fraction=dragFraction(dx,event.currentTarget.clientWidth);sceneRef.current?.setPreview(g.fraction);event.preventDefault()} }}
    onPointerUp={event => { const g=gesture.current;if(!g || g.id!==event.pointerId)return;gesture.current=null;if(g.active){suppress.current=true;if(commitsDrag(g.fraction))onCount();else sceneRef.current?.cancelPreview();window.setTimeout(()=>{suppress.current=false},400)} }}
    onPointerCancel={() => { gesture.current=null;sceneRef.current?.cancelPreview() }} onLostPointerCapture={() => { if(gesture.current)sceneRef.current?.cancelPreview();gesture.current=null }}>
    <canvas ref={canvasRef} aria-hidden="true"/><span aria-hidden="true">⟵</span>
  </button>
}

function App() {
  const [lang,setLang]=useState('tr'),[theme,setTheme]=useState('dark'),[screen,setScreen]=useState('home'),[prayer,setPrayer]=useState('sabah')
  const [index,setIndex]=useState(0),[counts,setCounts]=useState({}),[target,setTarget]=useState(20),[showMeaning,setShowMeaning]=useState(false),[showList,setShowList]=useState(false)
  const [systemDark,setSystemDark]=useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const t=(key)=>translateFor(lang,key)
  const steps=useMemo(()=>getStepsFor(prayer,lang),[prayer,lang])
  const step=steps[Math.min(index,steps.length-1)], count=counts[step.id] ?? 0
  const stepTarget=step.id==='la-ilahe'?target:step.target ?? 1
  const effectiveTheme=theme==='system'?(systemDark?'dark':'light'):theme
  useEffect(()=>{ const m=window.matchMedia('(prefers-color-scheme: dark)');const h=(e)=>setSystemDark(e.matches);m.addEventListener?.('change',h);return ()=>m.removeEventListener?.('change',h) },[])
  useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'},[lang])
  const changeStep=(i)=>{setIndex(Math.max(0,Math.min(steps.length-1,i)));setShowMeaning(false);setShowList(false);window.scrollTo(0,0)}
  const choosePrayer=(id)=>{setPrayer(id);setIndex(0);setCounts({});setTarget(20)}
  const next=()=>{if(index<steps.length-1)changeStep(index+1);else setScreen('complete')}
  const lines=(value,klass,props={})=>Array.isArray(value)?value.map((line,i)=><p className={klass} key={i} {...props}>{line}</p>):value?<p className={klass} {...props}>{value}</p>:null
  const quranMeals=step.quran ? mealsOf(lang,step.quran.sura) ?? {} : {}
  const verses=step.quran ? (QURAN[String(step.quran.sura)]??[]).filter(([n])=>n >= (step.quran.from??1) && n <= (step.quran.to??Infinity)) : []
  return <div className="nx" data-skin={effectiveTheme}>
    <header className="nx-top"><a href="../" className="nx-brand" aria-label={t('appTitle')}><span>☾</span><b>ruhi<small>TESBİHAT</small></b></a><span className="nx-edition">YENİ ARAYÜZ · ÇALIŞMA</span><button onClick={()=>setScreen(screen==='settings'?'home':'settings')} className="nx-link">{screen==='settings'?t('back'):t('settingsHeading')}</button></header>
    <p className="nx-warning" role="note">Bu yeni arayüz geliştirme alanıdır. Sayaçlar kaydedilmez; bildirim, konum ve gerçek vakit hesapları henüz bağlı değildir. Ana uygulamanız etkilenmez.</p>
    {screen==='home' && <main className="nx-hero"><div className="nx-hero-image" aria-hidden="true"/><div className="nx-hero-content"><p className="nx-overline">RUHİ TESBİHAT</p><p lang="ar" dir="rtl" className="nx-basmala">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّح۪يمِ</p><h1>Kendine bir<br/><em>huzur vakti.</em></h1><div className="nx-prayers" role="group" aria-label={t('vakitPick')}>{PRAYERS.map(id=><button key={id} aria-pressed={prayer===id} onClick={()=>choosePrayer(id)}>{t('vakit'+id[0].toUpperCase()+id.slice(1))}</button>)}</div><button className="nx-primary" onClick={()=>setScreen('read')}>{t('startCta')} <span>↗</span></button></div></main>}
    {screen==='settings' && <main className="nx-page"><div className="nx-page-head"><button className="nx-link" onClick={()=>setScreen('home')}>← {t('back')}</button><h1>{t('settingsHeading')}</h1></div><section className="nx-paper nx-settings"><h2>{t('themeLabel')}</h2><div className="nx-options">{THEMES.map(id=><button key={id} aria-pressed={theme===id} onClick={()=>setTheme(id)}>{t(themeKey[id])}</button>)}</div><h2>{t('languageGroup')}</h2><div className="nx-options">{LANGS.map(l=><button key={l.id} lang={l.intl} aria-pressed={lang===l.id} onClick={()=>setLang(l.id)}>{l.name}</button>)}</div><p className="nx-note">Konum, bildirim, ses ve titreşim ayarları bu bağımsız arayüze henüz taşınmadı.</p></section></main>}
    {screen==='read' && <main className="nx-page"><div className="nx-page-head"><button className="nx-link" onClick={()=>setScreen('home')}>← {t('back')}</button><span>{index+1} / {steps.length}</span><button className="nx-link" onClick={()=>setShowList(!showList)}>{t('stepList')}</button></div>
      {showList && <nav className="nx-step-list" aria-label={t('stepList')}>{steps.map((item,i)=><button key={item.id} aria-current={i===index?'step':undefined} onClick={()=>changeStep(i)}><span>{i+1}</span> {item.title}</button>)}</nav>}
      <article className="nx-paper"><div className="nx-meta"><span>{t('vakit'+prayer[0].toUpperCase()+prayer.slice(1))}</span><span>✳</span><span>{index+1} / {steps.length}</span></div><h1>{step.title}</h1><div className="nx-orn" aria-hidden="true">✦</div>{step.note && <p className="nx-note">{step.note}</p>}{lines(step.arabic,'nx-arabic',{lang:'ar',dir:'rtl'})}{verses.length>0 && <p className="nx-arabic" lang="ar" dir="rtl">{!step.quran.from && step.quran.sura !== 1 && <>{BASMALA}<br/></>}{verses.map(([n,ar])=><React.Fragment key={n}>{ar} <span className="nx-verse">۝{n}</span> </React.Fragment>)}</p>}{lines(step.latin,'nx-latin')}{step.quran && readings[String(step.quran.sura)] && <section className="nx-reading"><h2>{t('latinReading')}</h2><p>{t('latinReadingNote')} {t('userReadingSource')}</p><ol>{verses.map(([n])=><li key={n} value={n}>{readings[String(step.quran.sura)][n]}</li>)}</ol></section>}{(step.meaning || verses.length>0) && <div className="nx-meaning"><button aria-expanded={showMeaning} onClick={()=>setShowMeaning(!showMeaning)}>{t('meaningToggle')} <span>{showMeaning?'−':'+'}</span></button>{showMeaning && (step.meaning ? lines(step.meaning,'nx-meaning-text') : verses.map(([n,,text])=><p key={n} className="nx-meaning-text">{n}. {quranMeals[n] ?? text}</p>))}</div>}</article>
      {step.type==='counter' && count<stepTarget ? <section className="nx-counter"><div className="nx-counter-head"><div><small>TESBİH</small><h2>{step.title}</h2></div><div className="nx-number"><b>{count}</b> / {stepTarget}</div></div>{step.id==='la-ilahe' && <div className="nx-options">{[20,100,200].map(n=><button key={n} aria-pressed={target===n} onClick={()=>{setTarget(n);setCounts(c=>({...c,[step.id]:0}))}}>{n}×</button>)}</div>}<Beads count={count} label={`${t('count')}, ${count} / ${stepTarget}`} onCount={()=>setCounts(c=>({...c,[step.id]:Math.min(stepTarget,(c[step.id]??0)+1)}))}/></section> : <button className="nx-primary nx-continue" onClick={next}>{index===steps.length-1?t('doneLastAria'):t('readDoneAria')} <span>→</span></button>}
      <div className="nx-nav"><button disabled={index===0} onClick={()=>changeStep(index-1)}>← {t('back')}</button><button onClick={next}>{t('nextStep')} →</button></div>
    </main>}
    {screen==='complete' && <main className="nx-page nx-complete"><div className="nx-paper"><h1>{t('doneTitle')}</h1><p>{t('doneSub')}</p><button className="nx-primary" onClick={()=>{setCounts({});setIndex(0);setScreen('home')}}>{t('restart')} →</button></div></main>}
    <footer className="nx-footer"><span>RUHİ TESBİHAT</span><span>YENİ ARAYÜZ · ÇALIŞMA</span></footer>
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
