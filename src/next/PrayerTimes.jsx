import React, { useEffect, useState } from 'react'
import { offlineTimes, locationTimeZone, fetchTimes, minutesOf, nowMinutes, timeUntilVakitEnds } from '../lib/prayer.js'
import { CITIES } from '../data/cities.js'
import { localDay } from './session.js'

const TIMES = [['imsak','Imsak'],['sunrise','Sunrise'],['ogle','Dhuhr'],['ikindi','Asr'],['aksam','Maghrib'],['yatsi','Isha']]
const ORDER = [['sabah','Imsak'],['ogle','Dhuhr'],['ikindi','Asr'],['aksam','Maghrib'],['yatsi','Isha']]
export function matchingTimeZone(lat, lng, deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const zone = locationTimeZone(lat, lng)
  if (!zone || !deviceZone) return false
  try { const canonical = value => new Intl.DateTimeFormat('en', { timeZone: value }).resolvedOptions().timeZone; return canonical(zone) === canonical(deviceZone) }
  catch { return false }
}
export function detectPrayer(times, now) {
  const values=ORDER.map(([,key])=>minutesOf(times?.[key]))
  if(values.some(v=>v===null) || values.some((v,i)=>i>0 && v<=values[i-1])) return null
  const current=nowMinutes(now)
  for(let i=values.length-1;i>=0;i--) if(current>=values[i]) return ORDER[i][0]
  return 'yatsi'
}
export default function PrayerTimes({ m, t, lang, cityId, setCityId, gps, setGps, online, setOnline, auto, choosePrayer, chooseManual }) {
  const [status,setStatus]=useState('idle'), [expanded,setExpanded]=useState(false), [now,setNow]=useState(()=>new Date()), [result,setResult]=useState(null)
  const location=gps ?? CITIES.find(city=>city.id===cityId) ?? null
  const zoneOk=!!location && matchingTimeZone(location.lat,location.lng)
  const key=location ? `${location.lat},${location.lng}:${localDay(now)}:${lang}` : ''
  useEffect(()=>{
    const update=()=>setNow(new Date());const timer=window.setInterval(update,60000)
    document.addEventListener('visibilitychange',update)
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',update)}
  },[])
  useEffect(()=>{
    if(!location || !zoneOk || !online) return undefined
    const controller=new AbortController();let alive=true
    fetchTimes({lat:location.lat,lng:location.lng,date:now,lang,signal:controller.signal}).then(value=>{if(alive)setResult({key,...value})})
    return ()=>{alive=false;controller.abort()}
  // key contains coordinates, local day and language; ticking the clock must not refetch every minute.
  },[key,online,zoneOk]) // eslint-disable-line react-hooks/exhaustive-deps
  const request=()=>{
    if (!navigator.geolocation) { setStatus('unsupported');return }
    setStatus('loading')
    navigator.geolocation.getCurrentPosition(({coords})=>{
      const {latitude,longitude}=coords
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !matchingTimeZone(latitude,longitude)) {setGps(null);setCityId('');setStatus('timezone');return}
      setNow(new Date());setGps({lat:latitude,lng:longitude});setCityId('');setStatus('ready')
    },()=>{setGps(null);setCityId('');setStatus('denied')},{enableHighAccuracy:false,timeout:15000,maximumAge:300000})
  }
  const offline=zoneOk ? offlineTimes(now,location.lat,location.lng) : null
  const current=online && result?.key===key && zoneOk ? result : {timings:offline,source:'offline'}
  const times=current.timings
  const tomorrow=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)
  const tomorrowTimes=zoneOk ? offlineTimes(tomorrow,location.lat,location.lng) : null
  const remaining=timeUntilVakitEnds(times,tomorrowTimes,now)
  const detected=times && detectPrayer(times,now)
  useEffect(()=>{if(auto && detected)choosePrayer(detected)},[auto,detected]) // eslint-disable-line react-hooks/exhaustive-deps
  const label=id=>id==='imsak'?m('imsak'):id==='sunrise'?m('sunrise'):t('vakit'+id[0].toUpperCase()+id.slice(1))
  return <section className="nx-times" aria-label={m('timesTitle')}>
    <button className="nx-times-toggle" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{m('timesTitle')} <span aria-hidden="true">{expanded?'−':'+'}</span></button>
    {expanded && <div className="nx-times-content"><p>{m('timesNote')}</p><p>{m('locationPrivacy')}</p>
      <label htmlFor="nx-city">{m('chooseCity')}</label>{' '}<select id="nx-city" value={cityId} onChange={e=>{setGps(null);setStatus('idle');setCityId(e.target.value)}}><option value="">{m('noCity')}</option>{CITIES.map(city=><option key={city.id} value={city.id}>{city.name}</option>)}</select><br/>
      <button className="nx-times-action" type="button" onClick={request} disabled={status==='loading'}>{status==='loading'?m('locating'):m(location?'updateLocation':'useLocation')}</button>
      {location && <button className="nx-times-action" type="button" onClick={()=>{setGps(null);setCityId('');setStatus('idle')}}>{m('clearLocation')}</button>}
      <p><button type="button" role="switch" aria-label={m('onlineChoice')} aria-checked={online} className="nx-times-action" onClick={()=>{setResult(null);setOnline(!online)}}>{m('onlineChoice')}: {m(online?'on':'off')}</button></p><p>{m('onlinePrivacy')}</p>
      {['unsupported','denied','timezone'].includes(status) && <p role="alert">{m('location_'+status)}</p>}
      {location && !zoneOk && <p role="alert">{m('location_timezone')}</p>}
      {times && <><p>{m('calculatedFor')} {new Intl.DateTimeFormat(undefined,{dateStyle:'long'}).format(now)} · {t(current.source==='aladhan'?'sourceOnline':'sourceOffline')}</p><dl>{TIMES.map(([id,timeKey])=><div key={timeKey}><dt>{label(id)}</dt><dd>{times[timeKey] ?? '—'}</dd></div>)}</dl><p>{remaining==='afterSunrise'?t('noPrayerCountdown'):remaining?t('timeUntilPrayerEnd',{time:remaining}):t('timeUnavailable')}</p><p>{m('missingTimes')}</p><p>{detected?`${m('detected')} ${label(detected)}`:m('unknownPrayer')}</p>{detected && <button type="button" className="nx-times-action" onClick={()=>chooseManual(detected)}>{m('detectPrayer')}</button>}</>}
    </div>}
  </section>
}
