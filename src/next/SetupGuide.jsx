import React, { useEffect, useRef, useState } from 'react'
import { LANGS } from '../lib/i18n.js'
import { THEMES } from './session.js'
import { matchingTimeZone } from './timezone.js'
import { notificationPermission } from '../lib/notify.js'

const themeKey={system:'themeSystem',dark:'themeDark',light:'themeLight',amoled:'themeAmoled',rose:'themeRose','rose-dark':'themeRoseDark'}
export default function SetupGuide({t,m,lang,setLang,theme,setTheme,setGps,setCityId,canRemind,online,setRemindersEnabled,onClose,autoRequest}) {
  const ref=useRef(null),alive=useRef(false),attempted=useRef(false),inFlight=useRef(false)
  const [step,setStep]=useState(0),[locationStatus,setLocationStatus]=useState(''),[notificationStatus,setNotificationStatus]=useState(''),[busy,setBusy]=useState(false),[settingsError,setSettingsError]=useState(false)
  useEffect(()=>{const dialog=ref.current,previous=document.activeElement;alive.current=true;dialog.showModal();return ()=>{alive.current=false;dialog.close();previous?.focus?.()}},[])
  const location=()=>new Promise(resolve=>{
    if(!navigator.geolocation){if(alive.current)setLocationStatus('unsupported');resolve(false);return}
    setLocationStatus('loading')
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(!alive.current){resolve(false);return}
      const {latitude:lat,longitude:lng}=coords
      if(!Number.isFinite(lat)||!Number.isFinite(lng)||!matchingTimeZone(lat,lng)){setLocationStatus('timezone');resolve(false);return}
      setGps({lat,lng});setCityId('');setLocationStatus('ready');resolve(true)
    },()=>{if(alive.current)setLocationStatus('denied');resolve(false)},{enableHighAccuracy:false,timeout:15000,maximumAge:300000})
  })
  const notification=async(validLocation=canRemind)=>{
    if(alive.current)setNotificationStatus('loading')
    try {
      const result=await notificationPermission()
      if(!alive.current)return
      if(result.granted){if(validLocation)setRemindersEnabled(true);setNotificationStatus(validLocation?'ready':'city')}
      else setNotificationStatus('denied')
    } catch {if(alive.current)setNotificationStatus('denied')}
  }
  const requestInitialPermissions=async()=>{
    if(attempted.current || inFlight.current)return
    attempted.current=true;inFlight.current=true;setBusy(true)
    try {
      const gotLocation=await location()
      if(alive.current)await notification(gotLocation||canRemind)
    } finally {inFlight.current=false;if(alive.current)setBusy(false)}
  }
  const native=window.Capacitor?.isNativePlatform?.()===true
  const denied=locationStatus==='denied'||notificationStatus==='denied'
  const openSettings=async()=>{try{const plugin=window.Capacitor?.Plugins?.SettingsLauncher;if(!plugin?.openAppSettings)throw new Error('unavailable');await plugin.openAppSettings()}catch{setSettingsError(true)}}
  return <dialog ref={ref} className="nx-dialog nx-setup" aria-labelledby="nx-setup-title" onCancel={e=>{e.preventDefault();onClose()}}>
    <div className="nx-extra-head"><button type="button" className="nx-extra-close" onClick={onClose} aria-label={t('close')}>×</button></div>
    <h2 id="nx-setup-title">{t('onboardProgress',{current:step+1,total:3})}</h2>
    {step===0 && <section><h3>{t('onboardLanguageTitle')}</h3><p>{t('onboardLanguageSub')}</p><div className="nx-options">{LANGS.map(l=><button key={l.id} lang={l.intl} aria-pressed={lang===l.id} onClick={()=>setLang(l.id)}>{l.name}</button>)}</div></section>}
    {step===1 && <section aria-busy={busy}><h3>{t('onboardPermissionTitle')}</h3><p>{t('permissionIntro')}</p><p>{t('permissionOptional')}</p>{online && <p>{m('onlinePrivacy')}</p>}
      <button type="button" className="nx-times-action" onClick={location} disabled={busy||locationStatus==='loading'}>{m(locationStatus==='loading'?'locating':'useLocation')}</button>
      <button type="button" className="nx-times-action" onClick={()=>notification()} disabled={busy}>{t('notificationPermissionLabel')}</button>
      {locationStatus && <p role="status">{locationStatus==='ready'?t('gpsOk'):locationStatus==='loading'?m('locating'):m('location_'+locationStatus)}</p>}
      {notificationStatus && notificationStatus!=='loading' && <p role="status">{notificationStatus==='ready'?t('notifOnToast'):notificationStatus==='city'?m('reminderNeedCity'):m('reminderDenied')}</p>}
      {denied && <div role="status"><p>{t(native?'permissionSettingsHint':'permissionSettingsHintWeb')}</p>{native && <button type="button" className="nx-times-action" onClick={openSettings}>{t('openDeviceSettings')}</button>}</div>}
      {settingsError && <p role="status">{t('healthUnavailable')}</p>}
    </section>}
    {step===2 && <section><h3>{t('onboardThemeTitle')}</h3>{native && window.Capacitor?.Plugins?.LauncherIcon && <p className="nx-note">{m('launcherIconDeferred')}</p>}<div className="nx-options">{THEMES.map(id=><button key={id} aria-pressed={theme===id} onClick={()=>setTheme(id)}>{t(themeKey[id])}</button>)}</div></section>}
    <div className="nx-setup-nav">{step>0 && <button type="button" className="nx-times-action" onClick={()=>setStep(step-1)}>{t('back')}</button>}<button type="button" className="nx-primary" onClick={()=>{if(step===2)onClose();else{setStep(step+1);if(step===0 && autoRequest)requestInitialPermissions()}}}>{step===2?t('continueBtn'):t('onboardNext')}</button></div>
  </dialog>
}
