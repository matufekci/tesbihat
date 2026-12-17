import React, { useEffect, useRef, useState } from 'react'
import { LANGS } from '../lib/i18n.js'
import { THEMES } from './session.js'
import { matchingTimeZone } from './timezone.js'
import { notificationPermission } from '../lib/notify.js'

const themeKey={system:'themeSystem',dark:'themeDark',light:'themeLight',amoled:'themeAmoled',rose:'themeRose','rose-dark':'themeRoseDark'}
export default function SetupGuide({t,m,lang,setLang,theme,setTheme,setGps,setCityId,canRemind,online,setRemindersEnabled,onClose}) {
  const ref=useRef(null),[step,setStep]=useState(0),[status,setStatus]=useState('')
  useEffect(()=>{const dialog=ref.current,previous=document.activeElement;dialog.showModal();return ()=>{dialog.close();previous?.focus?.()}},[])
  const location=()=>{
    if(!navigator.geolocation){setStatus('unsupported');return}
    setStatus('loading')
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(!matchingTimeZone(coords.latitude,coords.longitude)){setStatus('timezone');return}
      setGps({lat:coords.latitude,lng:coords.longitude});setCityId('');setStatus('ready')
    },()=>setStatus('denied'),{enableHighAccuracy:false,timeout:15000,maximumAge:300000})
  }
  const notification=async()=>{
    if(!canRemind){setStatus('city');return}
    try {const result=await notificationPermission();if(result.granted){setRemindersEnabled(true);setStatus('notificationReady')}else setStatus('notificationDenied')}
    catch {setStatus('notificationDenied')}
  }
  const native=window.Capacitor?.isNativePlatform?.()===true
  const denied=status==='denied'||status==='notificationDenied'
  const openSettings=async()=>{try{const plugin=window.Capacitor?.Plugins?.SettingsLauncher;if(!plugin?.openAppSettings)throw new Error('unavailable');await plugin.openAppSettings()}catch{setStatus('settingsError')}}
  return <dialog ref={ref} className="nx-dialog nx-setup" aria-labelledby="nx-setup-title" onCancel={e=>{e.preventDefault();onClose()}}>
    <div className="nx-extra-head"><button type="button" className="nx-extra-close" onClick={onClose} aria-label={t('close')}>×</button></div>
    <h2 id="nx-setup-title">{t('onboardProgress',{current:step+1,total:3})}</h2>
    {step===0 && <section><h3>{t('onboardLanguageTitle')}</h3><p>{t('onboardLanguageSub')}</p><div className="nx-options">{LANGS.map(l=><button key={l.id} lang={l.intl} aria-pressed={lang===l.id} onClick={()=>setLang(l.id)}>{l.name}</button>)}</div></section>}
    {step===1 && <section><h3>{t('onboardPermissionTitle')}</h3><p>{t('permissionIntro')}</p><p>{t('permissionOptional')}</p>{online && <p>{m('onlinePrivacy')}</p>}<button type="button" className="nx-times-action" onClick={location} disabled={status==='loading'}>{m(status==='loading'?'locating':'useLocation')}</button><button type="button" className="nx-times-action" onClick={notification}>{t('notificationPermissionLabel')}</button>{status && <p role="status">{status==='ready'?t('gpsOk'):status==='notificationReady'?t('notifOnToast'):status==='city'?m('reminderNeedCity'):status==='notificationDenied'?m('reminderDenied'):status==='loading'?m('locating'):status==='settingsError'?t('healthUnavailable'):m('location_'+status)}</p>}{denied && <div role="status"><p>{t(native?'permissionSettingsHint':'permissionSettingsHintWeb')}</p>{native && <button type="button" className="nx-times-action" onClick={openSettings}>{t('openDeviceSettings')}</button>}</div>}</section>}
    {step===2 && <section><h3>{t('onboardThemeTitle')}</h3><div className="nx-options">{THEMES.map(id=><button key={id} aria-pressed={theme===id} onClick={()=>setTheme(id)}>{t(themeKey[id])}</button>)}</div></section>}
    <div className="nx-setup-nav">{step>0 && <button type="button" className="nx-times-action" onClick={()=>{setStep(step-1);setStatus('')}}>{t('back')}</button>}<button type="button" className="nx-primary" onClick={()=>{if(step===2)onClose();else{setStep(step+1);setStatus('')}}}>{step===2?t('continueBtn'):t('onboardNext')}</button></div>
  </dialog>
}
