import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/scheherazade-new/arabic-400.css'
import { getStepsFor, getRizikDuasi } from '../data/vird.js'
import { QURAN, BASMALA } from '../data/quran.js'
import { mealsOf } from '../data/meals.js'
import readings from '../data/quran-transliteration.json'
import { LANGS, translateFor } from '../lib/i18n.js'
import { createBeadScene } from './bead-scene.js'
import { dragFraction, commitsDrag } from './swipe.js'
import { PRAYERS, THEMES, loadSession, saveSession, localDay, progressForDay } from './session.js'
import { message } from './messages.js'
import PrayerTimes from './PrayerTimes.jsx'
import ExtraReading from './ExtraReading.jsx'
import Reminders from './Reminders.jsx'
import CompletionCelebration from '../components/CompletionCelebration.jsx'
import { hijriFromIntl } from '../lib/prayer.js'
import { chime, highlightSalavat } from './reading-effects.jsx'
import { counterVibration, counterAmplitude } from '../lib/counter-vibration.js'
import { vibrate } from '../lib/vibration.js'
import './next.css'

if ('serviceWorker' in navigator && import.meta.env.PROD && !window.Capacitor?.isNativePlatform?.()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* Preview remains usable online. */ })
  })
}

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
  const [initial] = useState(loadSession)
  const readingScroll=useRef(null)
  const [lang,setLang]=useState(initial.lang),[theme,setTheme]=useState(initial.theme),[screen,setScreen]=useState(initial.screen),[prayer,setPrayer]=useState(initial.prayer)
  const [index,setIndex]=useState(initial.progress[initial.prayer].index),[counts,setCounts]=useState(initial.progress[initial.prayer].counts),[target,setTarget]=useState(initial.progress[initial.prayer].target),[progressDay,setProgressDay]=useState(initial.progress[initial.prayer].day),[done,setDone]=useState(initial.progress[initial.prayer].done),[day,setDay]=useState(localDay)
  const [savedProgress,setSavedProgress]=useState(initial.progress),[vibration,setVibration]=useState(initial.vibration),[sound,setSound]=useState(initial.sound),[fontScale,setFontScale]=useState(initial.fontScale),[cityId,setCityId]=useState(initial.cityId),[gps,setGps]=useState(initial.gps),[onlineTimes,setOnlineTimes]=useState(initial.onlineTimes),[autoPrayer,setAutoPrayer]=useState(initial.autoPrayer),[remindersEnabled,setRemindersEnabled]=useState(initial.remindersEnabled),[reminders,setReminders]=useState(initial.reminders)
  const [showMeaning,setShowMeaning]=useState(false),[showList,setShowList]=useState(false),[storageOk,setStorageOk]=useState(true),[returnScreen,setReturnScreen]=useState('home'),[extraReading,setExtraReading]=useState(null)
  const [celebrating,setCelebrating]=useState(false),[installPrompt,setInstallPrompt]=useState(null)
  useEffect(()=>{const h=e=>{e.preventDefault();setInstallPrompt(e)};window.addEventListener('beforeinstallprompt',h);return ()=>window.removeEventListener('beforeinstallprompt',h)},[])
  useEffect(()=>{if(!celebrating)return;const timer=window.setTimeout(()=>setCelebrating(false),2000);return ()=>window.clearTimeout(timer)},[celebrating])
  const [systemDark,setSystemDark]=useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const t=(key,values)=>translateFor(lang,key,values)
  const m=(key)=>message(lang,key)
  const steps=useMemo(()=>getStepsFor(prayer,lang),[prayer,lang])
  const step=steps[Math.min(index,steps.length-1)], count=counts[step.id] ?? 0
  const stepTarget=step.id==='la-ilahe'?target:step.target ?? 1
  const effectiveTheme=theme==='system'?(systemDark?'dark':'light'):theme
  useEffect(()=>{ const m=window.matchMedia('(prefers-color-scheme: dark)');const h=(e)=>setSystemDark(e.matches);m.addEventListener?.('change',h);return ()=>m.removeEventListener?.('change',h) },[])
  useEffect(()=>{const refresh=()=>setDay(localDay());const timer=window.setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}},[])
  useEffect(()=>{
    const active=screen==='read'||screen==='complete'||(screen==='settings'&&returnScreen!=='home')
    if(active){if(progressDay!==day)setProgressDay(day);return}
    if(progressDay!==day){const fresh=progressForDay(prayer,{index,counts,target,day:progressDay,done},day);setIndex(fresh.index);setCounts(fresh.counts);setTarget(fresh.target);setDone(fresh.done);setProgressDay(day)}
  },[day,screen,returnScreen,progressDay,prayer,index,counts,target,done])
  useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'},[lang])
  useEffect(()=>{
    const saved=saveSession({lang,theme,prayer,vibration,sound,fontScale,cityId,gps,onlineTimes,autoPrayer,remindersEnabled,reminders,screen:screen==='settings'?returnScreen:screen,progress:{...savedProgress,[prayer]:{index,counts,target,day:progressDay,done}}})
    setStorageOk(saved)
  },[lang,theme,prayer,vibration,sound,fontScale,cityId,gps,onlineTimes,autoPrayer,remindersEnabled,reminders,screen,returnScreen,savedProgress,index,counts,target,progressDay,done])
  const changeStep=(i)=>{setIndex(Math.max(0,Math.min(steps.length-1,i)));setShowMeaning(false);setShowList(false);readingScroll.current?.scrollTo(0,0);window.scrollTo(0,0)}
  const choosePrayer=(id)=>{if(id===prayer)return;setSavedProgress(p=>({...p,[prayer]:{index,counts,target,day:progressDay,done}}));const next=progressForDay(id,savedProgress[id],localDay());setPrayer(id);setIndex(next.index);setCounts(next.counts);setTarget(next.target);setProgressDay(next.day);setDone(next.done)}
  const openSettings=()=>{if(screen==='settings')setScreen(returnScreen);else{setReturnScreen(screen);setScreen('settings')}}
  const countBead=()=>{if(count>=stepTarget)return;if(count+1>=stepTarget)chime(sound);vibrate(counterVibration(count,stepTarget),vibration,counterAmplitude(count,stepTarget));setCounts(c=>({...c,[step.id]:Math.min(stepTarget,(c[step.id]??0)+1)}))}
  const next=()=>{if(index<steps.length-1)changeStep(index+1);else{chime(sound);vibrate([40,80,40,80,160],vibration);setCelebrating(true);setDone(true);setScreen('complete')}}
  const lines=(value,klass,props={})=>Array.isArray(value)?value.map((line,i)=><p className={klass} key={i} {...props}>{step.id==='salavat'?highlightSalavat(line,klass==='nx-arabic'):line}</p>):value?<p className={klass} {...props}>{step.id==='salavat'?highlightSalavat(value,klass==='nx-arabic'):value}</p>:null
  const isFullSurah=step.quran && (step.quran.from??1)===1 && (step.quran.to??Infinity)>=(QURAN[String(step.quran.sura)]?.at(-1)?.[0]??Infinity) && step.quran.sura!==1
  const quranMeals=step.quran ? mealsOf(lang,step.quran.sura) ?? {} : {}
  const verses=step.quran ? (QURAN[String(step.quran.sura)]??[]).filter(([n])=>n >= (step.quran.from??1) && n <= (step.quran.to??Infinity)) : []
  return <div className="nx" data-skin={effectiveTheme} data-screen={screen}>
    <header className="nx-top"><a href={window.Capacitor?.isNativePlatform?.()?'./index.html':'../'} className="nx-brand" aria-label={t('appTitle')}><span>☾</span><b>ruhi<small>TESBİHAT</small></b></a><span className="nx-edition">{m('edition')}</span><button onClick={openSettings} className="nx-link">{screen==='settings'?t('back'):t('settingsHeading')}</button></header>
    {screen!=='read' && <p className="nx-warning" role="note">{m('warning')}</p>}{!storageOk && <p className="nx-warning" role="alert">{m('storageError')}</p>}
    {screen==='home' && <main className="nx-hero"><div className="nx-hero-image" aria-hidden="true"/><div className="nx-hero-content"><p className="nx-overline">RUHİ TESBİHAT</p><p className="nx-date">{hijriFromIntl(new Date(),lang)}</p><p lang="ar" dir="rtl" className="nx-basmala">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّح۪يمِ</p><h1>{m('headline')}<br/><em>{m('headlineEm')}</em></h1><div className="nx-prayers" role="group" aria-label={t('vakitPick')}><button aria-pressed={autoPrayer} onClick={()=>setAutoPrayer(true)}>{t('autoChip')}</button>{PRAYERS.map(id=><button key={id} aria-pressed={!autoPrayer&&prayer===id} onClick={()=>{setAutoPrayer(false);choosePrayer(id)}}>{t('vakit'+id[0].toUpperCase()+id.slice(1))}</button>)}</div><button className="nx-primary" onClick={()=>{const today=localDay();const current=progressForDay(prayer,{index,counts,target,day:progressDay,done},today);setIndex(current.index);setCounts(current.counts);setTarget(current.target);setProgressDay(current.day);setDone(current.done);setScreen(current.done?'complete':'read')}}>{t('startCta')} <span>↗</span></button></div></main>}
    {screen==='home' && installPrompt && <button className="nx-times-action nx-install" onClick={async()=>{await installPrompt.prompt();setInstallPrompt(null)}}>{t('installBanner')}</button>}
    {screen==='home' && <PrayerTimes m={m} t={t} lang={lang} cityId={cityId} setCityId={setCityId} gps={gps} setGps={setGps} online={onlineTimes} setOnline={setOnlineTimes} auto={autoPrayer} choosePrayer={choosePrayer} chooseManual={id=>{setAutoPrayer(false);choosePrayer(id)}}/>}
    <Reminders cityId={cityId} gps={gps} enabled={remindersEnabled} setEnabled={setRemindersEnabled} reminders={reminders} setReminders={setReminders} lang={lang} m={m} t={t} showSettings={screen==='settings'}/>
    {screen==='settings' && <main className="nx-page"><div className="nx-page-head"><button className="nx-link" onClick={()=>setScreen(returnScreen)}>← {t('back')}</button><h1>{t('settingsHeading')}</h1></div><section className="nx-paper nx-settings"><h2>{t('themeLabel')}</h2><div className="nx-options">{THEMES.map(id=><button key={id} aria-pressed={theme===id} onClick={()=>setTheme(id)}>{t(themeKey[id])}</button>)}</div><h2>{t('languageGroup')}</h2><div className="nx-options">{LANGS.map(l=><button key={l.id} lang={l.intl} aria-pressed={lang===l.id} onClick={()=>setLang(l.id)}>{l.name}</button>)}</div><h2>{t('soundLabel')}</h2><p className="nx-note">{m('completionSoundHint')}</p><button type="button" className="nx-vibration" role="switch" aria-label={t('soundLabel')} aria-checked={sound} onClick={()=>setSound(v=>!v)}>{sound?m('on'):m('off')}</button><h2>{m('vibration')}</h2><p className="nx-note">{m('vibrationHint')}</p><button type="button" className="nx-vibration" role="switch" aria-label={m('vibration')} aria-checked={vibration} onClick={()=>setVibration(v=>!v)}>{vibration?m('on'):m('off')}</button><p className="nx-note">{m('hint')}</p></section></main>}
    {screen==='read' && <main className="nx-page nx-read-page"><div className="nx-page-head"><button className="nx-link" onClick={()=>{setProgressDay(localDay());setScreen('home')}}>← {t('back')}</button><span>{index+1} / {steps.length}</span><button className="nx-link" onClick={()=>setShowList(!showList)} aria-expanded={showList}>{t('stepList')}</button><button className="nx-link nx-read-settings" onClick={openSettings}>{t('settingsHeading')}</button></div>
      <div ref={readingScroll} className="nx-read-scroll" tabIndex="0">
      {showList && <nav className="nx-step-list" aria-label={t('stepList')}>{steps.map((item,i)=><button key={item.id} aria-current={i===index?'step':undefined} onClick={()=>changeStep(i)}><span>{i+1}</span> {item.title} {i===index ? t('stepCurrent') : item.type==='counter' ? `${counts[item.id]??0}/${item.id==='la-ilahe'?target:item.target??1}` : ''}</button>)}</nav>}
      <div className="nx-reading-controls"><button type="button" aria-label={t('fontSmall')} title={t('fontSmall')} onClick={()=>setFontScale(s=>Math.max(.75,Math.round((s-.15)*20)/20))}>A−</button><button type="button" aria-label={t('fontLarge')} title={t('fontLarge')} onClick={()=>setFontScale(s=>Math.min(1.6,Math.round((s+.15)*20)/20))}>A+</button></div>
      <article className="nx-paper" style={{'--read-scale':fontScale}}><div className="nx-meta"><span>{t('vakit'+prayer[0].toUpperCase()+prayer.slice(1))}</span><span>✳</span><span>{index+1} / {steps.length}</span></div><h1>{step.title}</h1><div className="nx-orn" aria-hidden="true">✦</div>{step.optional && <p className="nx-note">{t('optionalBadge')}</p>}{step.note && <p className="nx-note">{step.note}</p>}{lines(step.arabic,'nx-arabic',{lang:'ar',dir:'rtl'})}{verses.length>0 && <p className="nx-arabic" lang="ar" dir="rtl">{isFullSurah && <>{BASMALA}<br/></>}{verses.map(([n,ar])=><React.Fragment key={n}>{n===step.hotAyat && step.hotStep ? <button type="button" className="nx-ayah-hot" onClick={()=>setExtraReading(step.hotStep)} aria-label={`${t('ayahLabel')} ${n} — ${t('rizikCta')}`}>{ar} <span className="nx-verse">۝{n}</span> <small>{t('rizikCta')}</small></button> : <span className={step.highlightAyat?.includes(n)?'nx-ayah-highlight':undefined}>{ar} <span className="nx-verse">۝{n}</span></span>} </React.Fragment>)}</p>}{lines(step.latin,'nx-latin')}{step.id==='fatiha-ruh' && <><p className="nx-note">{t('latinReadingNote')} {t('userReadingSource')}</p><p className="nx-note">{t('qReadingNote')}</p></>}{step.quran && readings[String(step.quran.sura)] && <section className="nx-reading"><h2>{t('latinReading')}</h2><p>{t('latinReadingNote')} {t('userReadingSource')} (q/k)</p>{[56,78].includes(step.quran.sura) && <p>{t('readingVariantsNote')}</p>}<p>{t('qReadingNote')}</p>{isFullSurah && <p lang="tr" dir="ltr">Bismillâhirrahmânirrahîm.</p>}<ol lang="tr" dir="ltr">{verses.map(([n])=><li key={n} value={n}>{readings[String(step.quran.sura)][n]} {n===step.hotAyat && step.hotStep && <button type="button" className="nx-reading-hot" onClick={()=>setExtraReading(step.hotStep)}>{t('rizikCta')}</button>}</li>)}</ol></section>}{(step.meaning || verses.length>0) && <div className="nx-meaning"><button aria-expanded={showMeaning} onClick={()=>setShowMeaning(!showMeaning)}>{step.meaningLanguage==='tr'?'Türkçe Anlamı':t('meaningToggle')} <span>{showMeaning?'−':'+'}</span></button>{showMeaning && (step.meaning ? lines(step.meaning,'nx-meaning-text') : verses.map(([n,,text])=><p key={n} className="nx-meaning-text">{n}. {quranMeals[n] ?? text}</p>))}</div>}</article>
      </div>
      <div className="nx-read-dock">
      {step.type==='counter' && <span className="nx-sr-only" role="status" aria-live="polite" aria-atomic="true">{t('count')} {count} / {stepTarget}</span>}
      {step.type==='counter' && count<stepTarget ? <section className="nx-counter"><div className="nx-counter-head"><div><small>{m('counter')}</small><h2>{step.title}</h2></div><div className="nx-number"><b>{count}</b> / {stepTarget}</div></div>{step.id==='la-ilahe' && <div className="nx-options">{[20,100,200].map(n=><button key={n} aria-pressed={target===n} onClick={()=>{setTarget(n);setCounts(c=>({...c,[step.id]:0}))}}>{n}×</button>)}</div>}<Beads count={count} label={`${t('count')}, ${count} / ${stepTarget}`} onCount={countBead}/></section> : <button className="nx-primary nx-continue" onClick={next}>{index===steps.length-1?t('doneLastAria'):t('readDoneAria')} <span>→</span></button>}
      <div className="nx-nav"><button disabled={index===0} onClick={()=>changeStep(index-1)}>← {t('back')}</button>{step.type==='counter' && stepTarget>1 && <button type="button" disabled={count===0} onClick={()=>setCounts(c=>({...c,[step.id]:0}))}>{m('resetCounter')}</button>}<button onClick={next}>{t('nextStep')} →</button></div>
      </div>
    </main>}
    {screen==='complete' && <main className="nx-page nx-complete"><div className="nx-paper"><h1>{t('doneTitle')}</h1><p>{t('doneSub')}</p><button className="nx-link" onClick={()=>{setProgressDay(localDay());setScreen('home')}}>{t('back')}</button><button className="nx-primary" onClick={()=>{setCounts({});setIndex(0);setTarget(20);setDone(false);setProgressDay(localDay());setScreen('home')}}>{t('restart')} →</button></div></main>}
    {extraReading && <ExtraReading reading={extraReading==='rizik-duasi'?getRizikDuasi(lang):steps.find(item=>item.id===extraReading)} scale={fontScale} t={t} onClose={()=>setExtraReading(null)}/>}
    {celebrating && <CompletionCelebration/>}
    <footer className="nx-footer"><span>RUHİ TESBİHAT</span><span>{m('edition')}</span></footer>
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
