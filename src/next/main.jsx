import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { App as NativeApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/scheherazade-new/arabic-400.css'
import { getStepsFor, getRizikDuasi, COMMON_STEPS } from '../data/vird.js'
import { QURAN, BASMALA, diyanetAyah } from '../data/quran.js'
import { mealsOf } from '../data/meals.js'
import readings from '../data/quran-transliteration.json'
import { LANGS, langById, translateFor } from '../lib/i18n.js'
import { createBeadScene } from './bead-scene.js'
import { dragFraction, commitsDrag } from './swipe.js'
import { PRAYERS, THEMES, loadSession, saveSession, localDay, progressForDay } from './session.js'
import { message } from './messages.js'
import PrayerTimes from './PrayerTimes.jsx'
import { usePrayerTimes } from './use-prayer-times.js'
import ExtraReading from './ExtraReading.jsx'
import SetupGuide from './SetupGuide.jsx'
import Reminders from './Reminders.jsx'
import darkIcon from './assets/icons/dark.webp'
import lightIcon from './assets/icons/light.webp'
import amoledIcon from './assets/icons/amoled.webp'
import roseIcon from './assets/icons/rose.webp'
import roseDarkIcon from './assets/icons/rose-dark.webp'
import { updateLauncherIcon } from './launcher-icon.js'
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

const themeIcons = { dark:darkIcon, light:lightIcon, amoled:amoledIcon, rose:roseIcon, 'rose-dark':roseDarkIcon }

const themeKey = { system:'themeSystem',dark:'themeDark',light:'themeLight',amoled:'themeAmoled',rose:'themeRose','rose-dark':'themeRoseDark' }

function Beads({ count, onCount, disabled, label }) {
  const canvasRef=useRef(null), sceneRef=useRef(null), countRef=useRef(count), gesture=useRef(null), suppress=useRef(false)
  useEffect(() => { countRef.current=count;sceneRef.current?.setCount(count) }, [count])
  useEffect(() => {
    let dead=false
    const canvas=canvasRef.current
    const lost=(event) => { event.preventDefault();sceneRef.current?.dispose();sceneRef.current=null;canvas.dataset.scene='unavailable' }
    canvas.addEventListener('webglcontextlost',lost)
    const nested=/\/yeni-tasarim\/(?:index\.html)?$/.test(window.location.pathname)
    const url=new URL(`${nested?'../':'./'}prototip-3d/vendor/three.module.min.js`,document.baseURI).href
    import(/* @vite-ignore */ url).then(THREE => {
      if (!dead) { sceneRef.current=createBeadScene(THREE,canvas,countRef.current);canvas.dataset.scene='ready' }
    }).catch(() => { if (!dead) canvas.dataset.scene='unavailable' })
    return () => { dead=true;canvas.removeEventListener('webglcontextlost',lost);sceneRef.current?.dispose();sceneRef.current=null }
  }, [])
  return <button type="button" className="nx-beads" disabled={disabled} aria-label={label}
    onClick={event => { if(suppress.current && event.detail!==0){suppress.current=false;return} suppress.current=false;onCount(event.detail===0) }}
    onPointerDown={event => { if(event.isPrimary && event.button===0 && !gesture.current) gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY,active:false,fraction:0} }}
    onPointerMove={event => { const g=gesture.current;if(!g || g.id!==event.pointerId)return;const dx=event.clientX-g.x,dy=event.clientY-g.y;if(!g.active && Math.abs(dx)>12 && Math.abs(dx)>Math.abs(dy)*1.3){g.active=true;event.currentTarget.setPointerCapture(event.pointerId)}if(g.active){g.fraction=dragFraction(dx,event.currentTarget.clientWidth);sceneRef.current?.setPreview(g.fraction);event.preventDefault()} }}
    onPointerUp={event => { const g=gesture.current;if(!g || g.id!==event.pointerId)return;gesture.current=null;if(g.active){suppress.current=true;if(commitsDrag(g.fraction))onCount(false);else sceneRef.current?.cancelPreview();window.setTimeout(()=>{suppress.current=false},400)} }}
    onPointerCancel={() => { gesture.current=null;sceneRef.current?.cancelPreview() }} onLostPointerCapture={() => { if(gesture.current)sceneRef.current?.cancelPreview();gesture.current=null }}>
    <canvas ref={canvasRef} aria-hidden="true"/><span aria-hidden="true">⟵</span>
  </button>
}

function StepListDialog({steps,index,counts,target,t,onClose,onSelect,returnFocus}) {
  const dialogRef=useRef(null),closeRef=useRef(null)
  useEffect(()=>{
    const dialog=dialogRef.current, opener=returnFocus.current
    dialog.showModal();closeRef.current?.focus()
    return ()=>{dialog.close();opener?.focus()}
  },[returnFocus])
  const trap=event=>{
    if(event.key!=='Tab')return
    const buttons=[...dialogRef.current.querySelectorAll('button:not(:disabled)')]
    const first=buttons[0],last=buttons.at(-1)
    if(event.shiftKey && document.activeElement===first){event.preventDefault();last?.focus()}
    else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first?.focus()}
  }
  return <dialog ref={dialogRef} className="nx-step-dialog" aria-labelledby="nx-step-title" onCancel={event=>{event.preventDefault();onClose()}} onKeyDown={trap}>
    <div className="nx-step-dialog-head"><h2 id="nx-step-title">{t('stepList')}</h2><button ref={closeRef} type="button" className="nx-extra-close" aria-label={t('close')} onClick={onClose}>×</button></div>
    <nav className="nx-step-list" aria-label={t('stepList')}>{steps.map((item,i)=><button key={item.id} aria-current={i===index?'step':undefined} onClick={()=>onSelect(i)}><span>{i+1}</span> {item.title} {i===index?t('stepCurrent'):item.type==='counter'?`${counts[item.id]??0}/${item.id==='la-ilahe'?target:item.target??1}`:''}</button>)}</nav>
  </dialog>
}

function ExitDialog({m,onStay,onExit,native}) {
  const ref=useRef(null),stayRef=useRef(null)
  useEffect(()=>{const dialog=ref.current,previous=document.activeElement;dialog.showModal();stayRef.current?.focus();return ()=>{if(dialog.open)dialog.close();previous?.focus?.()}},[])
  return <dialog ref={ref} className="nx-dialog nx-exit" aria-labelledby="nx-exit-title" aria-describedby="nx-exit-description" onCancel={event=>{event.preventDefault();onStay()}}>
    <h2 id="nx-exit-title">{m('exitTitle')}</h2><p id="nx-exit-description">{m(native?'exitDescription':'exitWebHint')}</p>
    <div className="nx-exit-actions"><button ref={stayRef} type="button" className="nx-times-action" onClick={onStay}>{m('exitStay')}</button>{native && <button type="button" className="nx-primary" onClick={onExit}>{m('exitConfirm')}</button>}</div>
  </dialog>
}

function CounterProgress({count,target}) {
  const fraction=Math.max(0,Math.min(1,count/target))
  return <div className="nx-number"><svg className="nx-count-ring" viewBox="0 0 48 48" aria-hidden="true"><circle className="nx-count-track" cx="24" cy="24" r="21"/><circle className="nx-count-value" cx="24" cy="24" r="21" pathLength="1" strokeDasharray="1" strokeDashoffset={1-fraction}/></svg><span dir="ltr"><b>{count}</b> / {target}</span></div>
}

function App() {
  const [initial] = useState(loadSession)
  const readingScroll=useRef(null),listButton=useRef(null),touchStart=useRef(null),dockRef=useRef(null),pendingFocus=useRef(false)
  const [scrollCue,setScrollCue]=useState(false)
  const [lang,setLang]=useState(initial.lang),[theme,setTheme]=useState(initial.theme),[screen,setScreen]=useState(initial.screen),[prayer,setPrayer]=useState(initial.prayer)
  const [index,setIndex]=useState(initial.progress[initial.prayer].index),[counts,setCounts]=useState(initial.progress[initial.prayer].counts),[target,setTarget]=useState(initial.progress[initial.prayer].target),[progressDay,setProgressDay]=useState(initial.progress[initial.prayer].day),[done,setDone]=useState(initial.progress[initial.prayer].done),[day,setDay]=useState(localDay)
  const [savedProgress,setSavedProgress]=useState(initial.progress),[vibration,setVibration]=useState(initial.vibration),[sound,setSound]=useState(initial.sound),[fontScale,setFontScale]=useState(initial.fontScale),[cityId,setCityId]=useState(initial.cityId),[gps,setGps]=useState(initial.gps),[onlineTimes,setOnlineTimes]=useState(initial.onlineTimes),[autoPrayer,setAutoPrayer]=useState(initial.autoPrayer),[remindersEnabled,setRemindersEnabled]=useState(initial.remindersEnabled),[reminders,setReminders]=useState(initial.reminders)
  const [showMeaning,setShowMeaning]=useState(false),[showList,setShowList]=useState(false),[storageOk,setStorageOk]=useState(true),[returnScreen,setReturnScreen]=useState('home'),[extraReading,setExtraReading]=useState(null),[setupOpen,setSetupOpen]=useState(false),[setupComplete,setSetupComplete]=useState(initial.setupComplete)
  const [exitOpen,setExitOpen]=useState(false),[iconError,setIconError]=useState(false)
  const backHandler=useRef(()=>{})
  const [installPrompt,setInstallPrompt]=useState(null)
  useEffect(()=>{const h=e=>{e.preventDefault();setInstallPrompt(e)};window.addEventListener('beforeinstallprompt',h);return ()=>window.removeEventListener('beforeinstallprompt',h)},[])
  const [systemDark,setSystemDark]=useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const t=(key,values)=>translateFor(lang,key,values)
  const m=(key)=>message(lang,key)
  const schedule=usePrayerTimes({cityId,gps,online:onlineTimes,lang})
  const steps=useMemo(()=>getStepsFor(prayer,lang),[prayer,lang])
  const step=steps[Math.min(index,steps.length-1)], count=counts[step.id] ?? 0
  const stepTarget=step.id==='la-ilahe'?target:step.target ?? 1
  const effectiveTheme=theme==='system'?(systemDark?'dark':'light'):theme
  useEffect(()=>{
    const plugin=window.Capacitor?.Plugins?.LauncherIcon
    if(!Capacitor.isNativePlatform() || !plugin?.setTheme)return undefined
    let active=true
    updateLauncherIcon(plugin,theme).then(()=>{if(active)setIconError(false)}).catch(()=>{if(active)setIconError(true)})
    return ()=>{active=false}
  },[theme])
  useEffect(()=>{
    let favicon=document.querySelector('link[rel="icon"]')
    if(!favicon){favicon=document.createElement('link');favicon.rel='icon';document.head.appendChild(favicon)}
    favicon.type='image/webp';favicon.href=themeIcons[effectiveTheme]
  },[effectiveTheme])
  useEffect(()=>{ const m=window.matchMedia('(prefers-color-scheme: dark)');const h=(e)=>setSystemDark(e.matches);m.addEventListener?.('change',h);return ()=>m.removeEventListener?.('change',h) },[])
  useEffect(()=>{const refresh=()=>setDay(localDay());const timer=window.setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}},[])
  useEffect(()=>{
    const active=screen==='read'||screen==='complete'||(screen==='settings'&&returnScreen!=='home')
    if(active){if(progressDay!==day)setProgressDay(day);return}
    if(progressDay!==day){const fresh=progressForDay(prayer,{index,counts,target,day:progressDay,done},day);setIndex(fresh.index);setCounts(fresh.counts);setTarget(fresh.target);setDone(fresh.done);setProgressDay(day)}
  },[day,screen,returnScreen,progressDay,prayer,index,counts,target,done])
  useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'},[lang])
  useEffect(()=>{
    const saved=saveSession({lang,theme,prayer,setupComplete,vibration,sound,fontScale,cityId,gps,onlineTimes,autoPrayer,remindersEnabled,reminders,screen:screen==='settings'?returnScreen:screen,progress:{...savedProgress,[prayer]:{index,counts,target,day:progressDay,done}}})
    setStorageOk(saved)
  },[lang,theme,prayer,setupComplete,vibration,sound,fontScale,cityId,gps,onlineTimes,autoPrayer,remindersEnabled,reminders,screen,returnScreen,savedProgress,index,counts,target,progressDay,done])
  useEffect(()=>{
    if(screen!=='read')return undefined
    const node=readingScroll.current
    if(!node)return undefined
    const update=()=>setScrollCue(node.scrollHeight>node.clientHeight+20 && node.scrollTop+node.clientHeight<node.scrollHeight-18)
    update();node.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update)
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(update):null
    observer?.observe(node);if(node.firstElementChild)observer?.observe(node.firstElementChild)
    return ()=>{node.removeEventListener('scroll',update);window.removeEventListener('resize',update);observer?.disconnect()}
  },[screen,index,fontScale,showMeaning,showList])
  useEffect(()=>{
    if(screen==='read' && pendingFocus.current){pendingFocus.current=false;dockRef.current?.querySelector('.nx-beads,.nx-continue')?.focus({preventScroll:true})}
  },[screen,index,count,stepTarget])
  const changeStep=(i,focus=false)=>{if(focus && i!==index)pendingFocus.current=true;setIndex(Math.max(0,Math.min(steps.length-1,i)));setShowMeaning(false);setShowList(false);readingScroll.current?.scrollTo(0,0);window.scrollTo(0,0)}
  const choosePrayer=(id)=>{if(id===prayer)return;setSavedProgress(p=>({...p,[prayer]:{index,counts,target,day:progressDay,done}}));const next=progressForDay(id,savedProgress[id],localDay());setPrayer(id);setIndex(next.index);setCounts(next.counts);setTarget(next.target);setProgressDay(next.day);setDone(next.done)}
  const openSettings=()=>{if(screen==='settings')setScreen(returnScreen);else{setReturnScreen(screen);setScreen('settings')}}
  const countBead=(focus=false)=>{if(count>=stepTarget)return;if(count+1>=stepTarget){if(focus)pendingFocus.current=true;chime(sound)};vibrate(counterVibration(count,stepTarget),vibration,counterAmplitude(count,stepTarget));setCounts(c=>({...c,[step.id]:Math.min(stepTarget,(c[step.id]??0)+1)}))}
  const next=(focus=false)=>{if(index<steps.length-1)changeStep(index+1,focus);else{chime(sound);vibrate([40,80,40,80,160],vibration);setDone(true);setScreen('complete')}}
  const beginSwipe=event=>{const touch=event.touches?.[0];if(!touch || event.touches.length!==1 || event.target.closest('button,a,input,select,textarea,[role="button"]') || touch.clientX<24 || touch.clientX>window.innerWidth-24){touchStart.current=null;return}touchStart.current={x:touch.clientX,y:touch.clientY,time:Date.now()}}
  const endSwipe=event=>{const start=touchStart.current;touchStart.current=null;const touch=event.changedTouches?.[0];if(!start||!touch)return;const dx=touch.clientX-start.x,dy=touch.clientY-start.y;if(Math.abs(dx)<64||Math.abs(dx)<Math.abs(dy)*1.25||Date.now()-start.time>900)return;if((dx>0)===(lang==='ar'))next();else changeStep(index-1)}
  const closeList=()=>setShowList(false)
  backHandler.current=()=>{
    // A modal owns the back action before the underlying screen does.
    const modal=[...document.querySelectorAll('dialog:modal')].at(-1)
    if(modal){modal.dispatchEvent(new window.Event('cancel',{cancelable:true}));return}
    if(screen==='settings'){setScreen(returnScreen);return}
    if(screen==='read'||screen==='complete'){setProgressDay(localDay());setScreen('home');return}
    setExitOpen(true)
  }
  useEffect(()=>{
    if(!Capacitor.isNativePlatform())return undefined
    let disposed=false,subscription
    NativeApp.addListener('backButton',()=>backHandler.current()).then(handle=>{if(disposed)handle.remove();else subscription=handle}).catch(()=>{})
    return ()=>{disposed=true;subscription?.remove()}
  },[])
  const section=index<COMMON_STEPS.length?t('sectionCommon'):index===steps.length-1?t('sectionClosing'):lang==='tr'?t('specialSection'+prayer[0].toUpperCase()+prayer.slice(1)):t('specialSection',{vakit:t('vakit'+prayer[0].toUpperCase()+prayer.slice(1))})
  const lines=(value,klass,props={})=>Array.isArray(value)?value.map((line,i)=><p className={klass} key={i} {...props}>{step.id==='salavat'?highlightSalavat(line,klass==='nx-arabic'):line}</p>):value?<p className={klass} {...props}>{step.id==='salavat'?highlightSalavat(value,klass==='nx-arabic'):value}</p>:null
  const isFullSurah=step.quran && (step.quran.from??1)===1 && (step.quran.to??Infinity)>=(QURAN[String(step.quran.sura)]?.at(-1)?.[0]??Infinity) && step.quran.sura!==1
  const quranMeals=step.quran ? mealsOf(lang,step.quran.sura) ?? {} : {}
  const verses=step.quran ? (QURAN[String(step.quran.sura)]??[]).filter(([n])=>n >= (step.quran.from??1) && n <= (step.quran.to??Infinity)) : []
  return <div className="nx" data-skin={effectiveTheme} data-screen={screen}>
    <header className="nx-top"><a href="./" className="nx-brand" aria-label={t('appTitle')}><img src={themeIcons[effectiveTheme]} alt="" width="42" height="42"/><b>ruhi<small>TESBİHAT</small></b></a><button onClick={openSettings} className="nx-link">{screen==='settings'?t('back'):t('settingsHeading')}</button></header>
    {!storageOk && <p className="nx-warning" role="alert">{m('storageError')}</p>}
    {iconError && <p className="nx-warning" role="status">{m('launcherIconError')}</p>}
    {screen==='home' && <main className="nx-hero"><div className="nx-hero-image" aria-hidden="true"/><div className="nx-hero-content"><p className="nx-overline">RUHİ TESBİHAT</p><p className="nx-date">{hijriFromIntl(schedule.now,lang)} · {new Intl.DateTimeFormat(langById(lang).intl,{calendar:'gregory',weekday:'long',day:'numeric',month:'long'}).format(schedule.now)}</p><p lang="ar" dir="rtl" className="nx-basmala">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّح۪يمِ</p><h1>{m('headline')}<br/><em>{m('headlineEm')}</em></h1><div className="nx-prayers" role="group" aria-label={t('vakitPick')}><button aria-pressed={autoPrayer} onClick={()=>setAutoPrayer(true)}>{t('autoChip')}</button>{PRAYERS.map(id=><button key={id} aria-pressed={!autoPrayer&&prayer===id} onClick={()=>{setAutoPrayer(false);choosePrayer(id)}}>{t('vakit'+id[0].toUpperCase()+id.slice(1))}</button>)}</div><button className="nx-primary" onClick={()=>{const today=localDay();const current=progressForDay(prayer,{index,counts,target,day:progressDay,done},today);setIndex(current.index);setCounts(current.counts);setTarget(current.target);setProgressDay(current.day);setDone(current.done);setScreen(current.done?'complete':'read')}}>{t('startCta')} <span>↗</span></button></div></main>}
    {screen==='home' && <section className="nx-home-verse"><p lang="ar" dir="rtl">{diyanetAyah(4,103)}</p><p>{t('startVerseTr')}</p></section>}
    {screen==='home' && installPrompt && <button className="nx-times-action nx-install" onClick={async()=>{await installPrompt.prompt();setInstallPrompt(null)}}>{t('installBanner')}</button>}
    <main className="nx-page nx-settings-page" hidden={screen!=='settings'}><div className="nx-page-head"><button className="nx-link" onClick={()=>setScreen(returnScreen)}>← {t('back')}</button><h1>{t('settingsHeading')}</h1></div>
    <section className="nx-paper nx-settings">
      <div className="nx-setting-group"><h2>{t('themeLabel')}</h2>{Capacitor.isNativePlatform() && window.Capacitor?.Plugins?.LauncherIcon && <p className="nx-note" role="note">{m('launcherIconDeferred')}</p>}<div className="nx-options">{THEMES.map(id=><button key={id} aria-pressed={theme===id} onClick={()=>setTheme(id)}>{t(themeKey[id])}</button>)}</div></div>
      <div className="nx-setting-group"><h2>{t('languageGroup')}</h2><div className="nx-options">{LANGS.map(l=><button key={l.id} lang={l.intl} aria-pressed={lang===l.id} onClick={()=>setLang(l.id)}>{l.name}</button>)}</div></div>
      <div className="nx-setting-group nx-setting-toggle"><div><h2>{t('soundLabel')}</h2><p className="nx-note">{m('completionSoundHint')}</p></div><button type="button" className="nx-vibration" role="switch" aria-label={t('soundLabel')} aria-checked={sound} onClick={()=>setSound(v=>!v)}>{sound?m('on'):m('off')}</button></div>
      <div className="nx-setting-group nx-setting-toggle"><div><h2>{m('vibration')}</h2><p className="nx-note">{m('vibrationHint')}</p></div><button type="button" className="nx-vibration" role="switch" aria-label={m('vibration')} aria-checked={vibration} onClick={()=>setVibration(v=>!v)}>{vibration?m('on'):m('off')}</button></div>
      <div className="nx-setting-group nx-setting-guide"><button type="button" className="nx-setup-open" onClick={()=>setSetupOpen(true)}>{m('setupGuide')} <span aria-hidden="true">↗</span></button></div>
    </section>
    <PrayerTimes visible={screen==='settings'} m={m} t={t} lang={lang} cityId={cityId} setCityId={setCityId} gps={gps} setGps={setGps} online={onlineTimes} setOnline={setOnlineTimes} auto={autoPrayer && screen==='home'} choosePrayer={choosePrayer} chooseManual={id=>{setAutoPrayer(false);choosePrayer(id)}} schedule={schedule}/>
    <Reminders schedule={schedule} cityId={cityId} gps={gps} enabled={remindersEnabled} setEnabled={setRemindersEnabled} reminders={reminders} setReminders={setReminders} lang={lang} m={m} t={t} showHome={screen==='settings'} showSettings={screen==='settings'} online={onlineTimes} setCityId={setCityId} setGps={setGps}/>
</main>
    {screen==='read' && <main className="nx-page nx-read-page"><div className="nx-page-head"><button className="nx-link" onClick={()=>{setProgressDay(localDay());setScreen('home')}}>← {t('back')}</button><span dir="ltr">{index+1} / {steps.length}</span><button ref={listButton} className="nx-link" onClick={()=>setShowList(!showList)} aria-expanded={showList}>{t('stepList')}</button><button className="nx-link nx-read-settings" onClick={openSettings}>{t('settingsHeading')}</button></div>
      <div className="nx-reading-controls"><button type="button" dir="ltr" aria-label={t('fontSmall')} title={t('fontSmall')} onClick={()=>setFontScale(s=>Math.max(.75,Math.round((s-.15)*20)/20))}>A−</button><button type="button" dir="ltr" aria-label={t('fontLarge')} title={t('fontLarge')} onClick={()=>setFontScale(s=>Math.min(1.6,Math.round((s+.15)*20)/20))}>A+</button></div>
      <div ref={readingScroll} className="nx-read-scroll" tabIndex="0" onTouchStart={beginSwipe} onTouchEnd={endSwipe} onTouchCancel={()=>{touchStart.current=null}}>
      <article key={step.id} className="nx-paper" style={{'--read-scale':fontScale}}><div className="nx-meta"><span>{t('vakit'+prayer[0].toUpperCase()+prayer.slice(1))}</span><span>✳</span><span>{index+1} / {steps.length}</span></div><p className="nx-section">{section}</p><h1>{step.title}</h1><div className="nx-orn" aria-hidden="true">✦</div>{step.optional && <p className="nx-note">{t('optionalBadge')}</p>}{step.note && <p className="nx-note">{step.note}</p>}{lines(step.arabic,'nx-arabic',{lang:'ar',dir:'rtl'})}{verses.length>0 && <p className="nx-arabic" role="region" aria-label={t('quranAria')} lang="ar" dir="rtl">{isFullSurah && <>{BASMALA}<br/></>}{verses.map(([n,ar])=><React.Fragment key={n}>{n===step.hotAyat && step.hotStep ? <button type="button" className="nx-ayah-hot" onClick={()=>setExtraReading(step.hotStep)} aria-label={`${t('ayahLabel')} ${n} — ${t('rizikCta')}`}>{ar} <span className="nx-verse" aria-label={`${t('ayahLabel')} ${n}`}>۝{String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[Number(d)])}</span> <small>{t('rizikCta')}</small></button> : <span className={step.highlightAyat?.includes(n)?'nx-ayah-highlight':undefined}>{ar} <span className="nx-verse" aria-label={`${t('ayahLabel')} ${n}`}>۝{String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[Number(d)])}</span></span>} </React.Fragment>)}</p>}{lines(step.latin,'nx-latin')}{step.id==='fatiha-ruh' && <><p className="nx-note">{t('latinReadingNote')} {t('userReadingSource')}</p><p className="nx-note">{t('qReadingNote')}</p></>}{step.quran && readings[String(step.quran.sura)] && <section className="nx-reading"><h2>{t('latinReading')}</h2><p>{t('latinReadingNote')} {t('userReadingSource')} (q/k)</p>{[56,78].includes(step.quran.sura) && <p>{t('readingVariantsNote')}</p>}<p>{t('qReadingNote')}</p>{isFullSurah && <p lang="tr" dir="ltr">Bismillâhirrahmânirrahîm.</p>}<ol lang="tr" dir="ltr">{verses.map(([n])=><li key={n} value={n}>{readings[String(step.quran.sura)][n]} {n===step.hotAyat && step.hotStep && <button type="button" className="nx-reading-hot" onClick={()=>setExtraReading(step.hotStep)}>{t('rizikCta')}</button>}</li>)}</ol></section>}{(step.meaning || verses.length>0) && <div className="nx-meaning"><button aria-expanded={showMeaning} onClick={()=>setShowMeaning(!showMeaning)}>{step.meaningLanguage==='tr'?'Türkçe Anlamı':t('meaningToggle')} <span>{showMeaning?'−':'+'}</span></button>{showMeaning && (step.meaning ? lines(step.meaning,'nx-meaning-text') : verses.map(([n,,text])=><p key={n} className="nx-meaning-text">{n}. {quranMeals[n] ?? text}</p>))}</div>}</article>
      </div>
      <div ref={dockRef} className="nx-read-dock">
      {scrollCue && <button type="button" className="nx-scroll-cue" onClick={()=>readingScroll.current?.scrollBy({top:Math.max(180,readingScroll.current.clientHeight*.72),behavior:'smooth'})} aria-label={t('scrollForMore')} title={t('scrollForMore')}>↓</button>}
      <span className="nx-sr-only" role="status" aria-live="polite" aria-atomic="true">{step.title}{step.type==='counter' && ` · ${t('count')} ${count} / ${stepTarget}`}</span>
      {step.type==='counter' && count<stepTarget ? <section className="nx-counter"><div className="nx-counter-head"><div><small>{m('counter')}</small><h2>{step.title}</h2></div><CounterProgress count={count} target={stepTarget}/></div>{step.id==='la-ilahe' && <div className="nx-options">{[20,100,200].map(n=><button key={n} aria-pressed={target===n} onClick={()=>setTarget(n)}>{n}×</button>)}</div>}<Beads count={count} label={`${t('count')}, ${count} / ${stepTarget}`} onCount={countBead}/></section> : <>{step.id==='la-ilahe' && <><div className="nx-target-total">{t('count')} {count} / {stepTarget}</div><div className="nx-options nx-target-complete">{[20,100,200].map(n=><button key={n} aria-pressed={target===n} onClick={()=>setTarget(n)}>{n}×</button>)}</div></>}<button className="nx-primary nx-continue" onClick={event=>next(event.detail===0)}>{index===steps.length-1?t('doneLastAria'):t('readDoneAria')} <span>→</span></button></>}
      <div className="nx-nav"><button disabled={index===0} onClick={event=>changeStep(index-1,event.detail===0)}>← {t('back')}</button>{step.type==='counter' && stepTarget>1 && <button type="button" disabled={count===0} onClick={()=>setCounts(c=>({...c,[step.id]:0}))}>{m('resetCounter')}</button>}<button onClick={event=>next(event.detail===0)}>{t('nextStep')} →</button></div>
      </div>
    </main>}
    {screen==='complete' && <main className="nx-page nx-complete"><div className="nx-paper"><h1>{t('doneTitle')}</h1><p>{t('doneSub')}</p><div className="nx-complete-actions"><button type="button" className="nx-primary" onClick={()=>{setProgressDay(localDay());setScreen('home')}}>{m('completeHome')}</button><button type="button" className="nx-complete-secondary" onClick={()=>setExitOpen(true)}>{m('completeExit')}</button><button type="button" className="nx-complete-secondary" onClick={()=>{setCounts({});setIndex(0);setTarget(20);setDone(false);setProgressDay(localDay());setScreen('home')}}>{t('restart')}</button></div></div></main>}
    {showList && screen==='read' && <StepListDialog steps={steps} index={index} counts={counts} target={target} t={t} returnFocus={listButton} onClose={closeList} onSelect={i=>changeStep(i)}/>}
    {setupOpen && <SetupGuide autoRequest={!setupComplete} t={t} m={m} lang={lang} setLang={setLang} theme={theme} setTheme={setTheme} setGps={setGps} setCityId={setCityId} canRemind={schedule.valid} online={onlineTimes} setRemindersEnabled={setRemindersEnabled} onClose={()=>{setSetupComplete(true);setSetupOpen(false)}}/>}
    {extraReading && <ExtraReading reading={extraReading==='rizik-duasi'?getRizikDuasi(lang):steps.find(item=>item.id===extraReading)} scale={fontScale} setScale={setFontScale} t={t} onClose={()=>setExtraReading(null)}/>}
    {exitOpen && <ExitDialog native={Capacitor.isNativePlatform()} m={m} onStay={()=>setExitOpen(false)} onExit={()=>{setExitOpen(false);NativeApp.exitApp().catch(()=>{})}}/>}
    <footer className="nx-footer"><span>RUHİ TESBİHAT</span></footer>
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
