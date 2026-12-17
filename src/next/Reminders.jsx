import React, { useEffect, useState } from 'react'
import { minutesOf } from '../lib/prayer.js'
import { localDay, PRAYERS } from './session.js'
import { notificationPermission } from '../lib/notify.js'
import { updateNativeReminders } from './native-reminders.js'
import { matchingTimeZone } from './timezone.js'
import { CITIES } from '../data/cities.js'

const KEYS=['Imsak','Dhuhr','Asr','Maghrib','Isha']
const DELAYS=[5,10,15,20,30,45,60]
export function upcomingReminders(date, times, reminders, previousTimes = null) {
  const yesterday=new Date(date.getFullYear(),date.getMonth(),date.getDate()-1,12)
  const days=previousTimes ? [[yesterday,previousTimes],[date,times]] : [[date,times]]
  return days.flatMap(([prayerDay,dayTimes])=>PRAYERS.flatMap((id,i)=>{
    const minute=minutesOf(dayTimes?.[KEYS[i]])
    if(minute===null || !reminders[id]?.enabled)return []
    const when=new Date(prayerDay.getFullYear(),prayerDay.getMonth(),prayerDay.getDate(),0,minute+reminders[id].delay)
    return when.getTime()>date.getTime()?[{id,when,prayerDay:localDay(prayerDay)}]:[]
  })).sort((a,b)=>a.when-b.when)
}
export default function Reminders({schedule,cityId,setCityId,setGps,enabled,setEnabled,reminders,setReminders,lang,m,t,online,showHome,showSettings}) {
  const [day,setDay]=useState(localDay), [error,setError]=useState(''),[health,setHealth]=useState(null),[revision,setRevision]=useState(0),[gpsStatus,setGpsStatus]=useState('')
  const native=window.Capacitor?.isNativePlatform?.()===true
  const planner=window.Capacitor?.Plugins?.NextReminderPlanner
  const {location:city,valid,times,previousTimes,previousTimesKnown,source}=schedule
  useEffect(()=>{const tick=()=>setDay(localDay());const timer=window.setInterval(tick,60000);document.addEventListener('visibilitychange',tick);return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',tick)}},[])
  useEffect(()=>{
    if(!enabled || native || !valid || !('Notification' in window) || Notification.permission!=='granted') return undefined
    const now=new Date()
    if(localDay(now)!==schedule.day)return undefined
    const events=upcomingReminders(now,times,reminders,previousTimes)
    const timers=events.map(({id,when,prayerDay})=>window.setTimeout(async()=>{
      if(Notification.permission!=='granted' || Date.now()-when.getTime()>60000)return
      const label=t('vakit'+id[0].toUpperCase()+id.slice(1))
      const title=t('notifTitle'),body=t('notifBody',{vakit:label})
      try {
        const reg=await navigator.serviceWorker?.getRegistration(new URL('./',window.location.href).href)
        if(reg?.showNotification) await reg.showNotification(title,{body,tag:`ruhi-next-${prayerDay}-${id}`})
        else new Notification(title,{body,tag:`ruhi-next-${prayerDay}-${id}`})
      } catch { /* The browser may revoke permission or block display. */ }
    },when.getTime()-Date.now()))
    return ()=>timers.forEach(window.clearTimeout)
  },[day,enabled,native,valid,city,times,previousTimes,reminders,lang,schedule.day]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    if (!native || !planner) return undefined
    let alive=true
    const now=new Date()
    if(valid && localDay(now)!==schedule.day)return undefined
    const yesterday=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1,12)
    const plan=enabled && valid ? {
      latitude:city.lat,longitude:city.lng,date:schedule.day,delay:15,
      minutes:KEYS.map(key=>minutesOf(times[key])),
      previousDate:localDay(yesterday),previousMinutes:previousTimesKnown ? KEYS.map(key=>minutesOf(previousTimes?.[key])) : null,
      enabled:PRAYERS.map(id=>reminders[id].enabled),delays:PRAYERS.map(id=>reminders[id].delay),
      title:t('notifTitle'),bodies:PRAYERS.map(id=>t('notifBody',{vakit:t('vakit'+id[0].toUpperCase()+id.slice(1))})),
      channelName:t('notifChannelName'),channelDescription:t('notifChannelDesc'),
    } : null
    updateNativeReminders(planner,plan).then(()=>{if(alive){setError('');setRevision(v=>v+1)}}).catch(()=>{if(alive)setError('schedule')})
    return ()=>{alive=false}
  },[native,planner,enabled,valid,city,times,previousTimes,previousTimesKnown,reminders,lang,day,schedule.day]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    if(!native || !planner || !showSettings)return undefined
    let alive=true
    const refresh=()=>planner.status().then(value=>{if(alive)setHealth(value)}).catch(()=>{if(alive)setHealth({unavailable:true})})
    refresh();document.addEventListener('visibilitychange',refresh)
    return ()=>{alive=false;document.removeEventListener('visibilitychange',refresh)}
  },[native,planner,showSettings,enabled,valid,reminders,revision])
  const toggle=async()=>{
    setError('')
    if(enabled){
      if(native && planner){try{await updateNativeReminders(planner,null)}catch{setError('schedule');return}}
      setEnabled(false);return
    }
    if(native && !planner){setError('native');return}
    if(!valid){setError('city');return}
    if(native){try{const permission=await notificationPermission();if(!permission.granted){setError('denied');return}setEnabled(true)}catch{setError('denied')}return}
    if(!('Notification' in window)){setError('denied');return}
    try { if(await Notification.requestPermission()!=='granted'){setError('denied');return} }
    catch {setError('denied');return}
    setEnabled(true)
  }
  const quickLocation=()=>{
    if(!navigator.geolocation){setGpsStatus('unsupported');return}
    setGpsStatus('loading')
    navigator.geolocation.getCurrentPosition(({coords})=>{
      const {latitude:lat,longitude:lng}=coords
      if(!Number.isFinite(lat)||!Number.isFinite(lng)||!matchingTimeZone(lat,lng)){setGpsStatus('timezone');return}
      setGps({lat,lng});setCityId('');setGpsStatus('ready')
    },()=>setGpsStatus('denied'),{enableHighAccuracy:false,timeout:15000,maximumAge:300000})
  }
  if(showHome) return <details className="nx-times nx-quick-settings"><summary className="nx-times-toggle">{t('quickSettings')}</summary><div className="nx-times-content">
    <label htmlFor="nx-quick-city">{m('chooseCity')}</label>{' '}<select id="nx-quick-city" value={cityId} onChange={event=>{setGps(null);setCityId(event.target.value);setGpsStatus('')}}><option value="">{m('noCity')}</option>{CITIES.map(city=><option key={city.id} value={city.id}>{city.name}</option>)}</select>
    <button type="button" className="nx-times-action" onClick={quickLocation} disabled={gpsStatus==='loading'}>{gpsStatus==='loading'?m('locating'):m('useLocation')}</button>
    {online && <p>{m('onlinePrivacy')}</p>}
    {gpsStatus && gpsStatus!=='loading' && <p role={gpsStatus==='ready'?'status':'alert'}>{gpsStatus==='ready'?t('gpsOk'):m('location_'+gpsStatus)}</p>}
    <div className="nx-reminder-row"><span>{m('reminderState')}</span><button type="button" className="nx-reminder-switch" role="switch" aria-label={m('reminderState')} aria-checked={enabled} onClick={toggle}>{m(enabled?'on':'off')}</button></div>
    {error && <p role="alert">{m(error==='native'?'reminderNative':error==='city'?'reminderNeedCity':error==='schedule'?'reminderScheduleError':'reminderDenied')}</p>}
    {enabled && !valid && <p role="status">{m('reminderNeedCity')}</p>}
    {enabled && <label>{m('allReminders')} <select aria-label={m('allReminders')} value="" onChange={event=>{const delay=Number(event.target.value);setReminders(current=>Object.fromEntries(PRAYERS.map(id=>[id,{...current[id],delay}])))}}><option value="" disabled>{m('allReminders')}</option>{DELAYS.map(n=><option key={n} value={n}>{t('reminderOption',{m:n})}</option>)}</select></label>}
  </div></details>
  if(!showSettings)return null
  const label=id=>t('vakit'+id[0].toUpperCase()+id.slice(1))
  const refresh=()=>native && planner && planner.status().then(setHealth).catch(()=>setHealth({unavailable:true}))
  return <section className="nx-paper nx-reminders"><h2>{native?t('notifGroup'):m('reminderPreview')}</h2><p>{native?t('notifHint'):m('reminderWebHint')}</p><p>{m('reminderNeedCity')}</p>{valid && <p>{m('reminderSource')}: {t(source==='aladhan'?'sourceOnline':'sourceOffline')} · {m('reminderTomorrow')}</p>}
    <button type="button" role="switch" className="nx-reminder-switch" aria-label={m('reminderState')} aria-checked={enabled} onClick={toggle}>{m(enabled?'on':'off')}</button>
    {error && <p role="alert">{m(error==='native'?'reminderNative':error==='city'?'reminderNeedCity':error==='schedule'?'reminderScheduleError':'reminderDenied')}</p>}
    {enabled && !valid && <p role="status">{m('reminderNeedCity')}</p>}
    {native && planner && <details><summary>{t('healthTitle')}</summary>{!health ? <p>{t('healthLoading')}</p> : health.unavailable ? <p role="status">{t('healthUnavailable')}</p> : <div role="status"><p>{t('notificationPermissionLabel')}: {t(health.notificationsEnabled?'healthOn':'healthOff')}</p><p>{t('channelStatus')}: {t(health.channelEnabled?'healthOn':'healthOff')}</p><p>{t('exactStatus')}: {t(health.exactAllowed?'healthOn':'healthOff')}</p><p>{t('batteryStatus')}: {t(health.batteryUnrestricted?'batteryUnrestricted':'batteryRestricted')}</p><p>{t('nextReminder')}: {enabled && health.nextAt?new Intl.DateTimeFormat(undefined,{dateStyle:'short',timeStyle:'short'}).format(new Date(health.nextAt)):t('noneScheduled')}</p><p>{t('healthAndroidHint')}</p></div>}<button type="button" className="nx-reminder-switch" onClick={refresh}>{t('healthRefresh')}</button><button type="button" className="nx-reminder-switch" onClick={()=>window.Capacitor?.Plugins?.SettingsLauncher?.openAppSettings().catch(()=>setError('schedule'))}>{t('openDeviceSettings')}</button><button type="button" className="nx-reminder-switch" onClick={()=>planner.openAlarmSettings().catch(()=>setError('schedule'))}>{t('openAlarmSettings')}</button></details>}
    {!native && <details><summary>{t('healthTitle')}</summary><p>{t('notificationPermissionLabel')}: {t(typeof Notification!=='undefined' && Notification.permission==='granted'?'healthOn':'healthOff')}</p><p>{t('nextReminder')}: {enabled && valid && times && upcomingReminders(new Date(),times,reminders,previousTimes).length ? new Intl.DateTimeFormat(undefined,{dateStyle:'short',timeStyle:'short'}).format(upcomingReminders(new Date(),times,reminders,previousTimes)[0].when) : t('noneScheduled')}</p><p>{t('healthWebHint')}</p></details>}
    {enabled && <label>{t('reminderLabel')} <select aria-label={t('reminderLabel')} value="" onChange={e=>{const delay=Number(e.target.value);setReminders(current=>Object.fromEntries(PRAYERS.map(id=>[id,{...current[id],delay}])) )}}><option value="" disabled>{m('allReminders')}</option>{DELAYS.map(n=><option key={n} value={n}>{t('reminderOption',{m:n})}</option>)}</select></label>}
    {enabled && PRAYERS.map(id=><div className="nx-reminder-row" key={id}><label htmlFor={`nx-delay-${id}`}>{label(id)}</label><select id={`nx-delay-${id}`} aria-label={`${label(id)} · ${t('reminderLabel')}`} disabled={!reminders[id].enabled} value={reminders[id].delay} onChange={e=>setReminders(r=>({...r,[id]:{...r[id],delay:Number(e.target.value)}}))}>{DELAYS.map(n=><option key={n} value={n}>{t('reminderOption',{m:n})}</option>)}</select><button type="button" className="nx-reminder-switch" role="switch" aria-label={`${label(id)} · ${m('reminderState')}`} aria-checked={reminders[id].enabled} onClick={()=>setReminders(r=>({...r,[id]:{...r[id],enabled:!r[id].enabled}}))}>{m(reminders[id].enabled?'on':'off')}</button></div>)}
  </section>
}
