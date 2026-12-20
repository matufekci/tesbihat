import React, { useEffect, useState } from 'react'
import { offlineTimes, minutesOf, nowMinutes, timeUntilVakitEnds } from '../lib/prayer.js'
import { CITIES } from '../data/cities.js'
import { matchingTimeZone } from './timezone.js'
import { nextPrayer } from './next-prayer.js'
import { langById } from '../lib/i18n.js'
export { matchingTimeZone } from './timezone.js'

const TIMES = [['imsak','Imsak'],['sunrise','Sunrise'],['ogle','Dhuhr'],['ikindi','Asr'],['aksam','Maghrib'],['yatsi','Isha']]
const ORDER = [['sabah','Imsak'],['ogle','Dhuhr'],['ikindi','Asr'],['aksam','Maghrib'],['yatsi','Isha']]
export function detectPrayer(times, now) {
  const values=ORDER.map(([,key])=>minutesOf(times?.[key]))
  if(values.some(v=>v===null) || values.some((v,i)=>i>0 && v<=values[i-1])) return null
  const current=nowMinutes(now)
  for(let i=values.length-1;i>=0;i--) if(current>=values[i]) return ORDER[i][0]
  return 'yatsi'
}
export default function PrayerTimes({ visible, m, t, lang, cityId, setCityId, setGps, online, setOnline, auto, choosePrayer, chooseManual, schedule }) {
  const [status,setStatus]=useState('idle'), [expanded,setExpanded]=useState(false)
  const {now,location,valid:zoneOk,times,source,updatedAt}=schedule
  const request=()=>{
    if (!navigator.geolocation) { setStatus('unsupported');return }
    setStatus('loading')
    navigator.geolocation.getCurrentPosition(({coords})=>{
      const {latitude,longitude}=coords
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !matchingTimeZone(latitude,longitude)) {setStatus('timezone');return}
      setGps({lat:latitude,lng:longitude});setCityId('');setStatus('ready')
    },()=>{setStatus('denied')},{enableHighAccuracy:false,timeout:15000,maximumAge:300000})
  }
  const tomorrow=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)
  const tomorrowTimes=zoneOk ? offlineTimes(tomorrow,location.lat,location.lng) : null
  const remaining=timeUntilVakitEnds(times,tomorrowTimes,now)
  const detected=times && detectPrayer(times,now)
  const upcoming=nextPrayer(times,tomorrowTimes,now)
  const locale=langById(lang).intl
  const deviceZone=Intl.DateTimeFormat().resolvedOptions().timeZone || '—'
  useEffect(()=>{if(auto && detected)choosePrayer(detected)},[auto,detected]) // eslint-disable-line react-hooks/exhaustive-deps
  if(!visible)return null
  const label=id=>id==='imsak'?m('imsak'):id==='sunrise'?m('sunrise'):t('vakit'+id[0].toUpperCase()+id.slice(1))
  return <section className="nx-times" aria-label={m('timesTitle')}>
    <button className="nx-times-toggle" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{m('timesTitle')} <span aria-hidden="true">{expanded?'−':'+'}</span></button>
    {expanded && <div className="nx-times-content"><p>{m('timesNote')}</p><p>{m('locationPrivacy')}</p>
      <label htmlFor="nx-city">{m('chooseCity')}</label>{' '}<select id="nx-city" value={cityId} onChange={e=>{setGps(null);setStatus('idle');setCityId(e.target.value)}}><option value="">{m('noCity')}</option>{CITIES.map(city=><option key={city.id} value={city.id}>{city.name}</option>)}</select><br/>
      <button className="nx-times-action" type="button" onClick={request} disabled={status==='loading'}>{status==='loading'?m('locating'):m(location?'updateLocation':'useLocation')}</button>
      {location && <button className="nx-times-action" type="button" onClick={()=>{setGps(null);setCityId('');setStatus('idle')}}>{m('clearLocation')}</button>}
      <p><button type="button" role="switch" aria-label={m('onlineChoice')} aria-checked={online} className="nx-times-action" onClick={()=>{setOnline(!online)}}>{m('onlineChoice')}: {m(online?'on':'off')}</button></p><p>{m('onlinePrivacy')}</p>
      {['unsupported','denied','timezone'].includes(status) && <p role="alert">{m('location_'+status)}</p>}
      {location && !zoneOk && <p role="alert">{m('location_timezone')}</p>}
      {times && <><p>{m('calculatedFor')} {new Intl.DateTimeFormat(locale,{calendar:'gregory',dateStyle:'long'}).format(now)} · {t(source==='aladhan'?'sourceOnline':'sourceOffline')}</p><dl>{TIMES.map(([id,timeKey])=><div key={timeKey}><dt>{label(id)}</dt><dd>{times[timeKey] ?? '—'}</dd></div>)}</dl><p>{t('nextPrayerLabel')}: {upcoming ? `${label(upcoming.id)} ${upcoming.time}${upcoming.tomorrow ? ` (${t('tomorrowApprox')})` : ''}` : t('timeUnavailable')}</p><p>{updatedAt ? t('timeUpdated',{time:new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit'}).format(updatedAt)}) : ''} · {t('deviceZone')}: {deviceZone}</p><p>{remaining==='afterSunrise'?t('noPrayerCountdown'):remaining?t('timeUntilPrayerEnd',{time:remaining}):t('timeUnavailable')}</p><p>{m('missingTimes')}</p><p>{detected?`${m('detected')} ${label(detected)}`:m('unknownPrayer')}</p>{detected && <button type="button" className="nx-times-action" onClick={()=>chooseManual(detected)}>{m('detectPrayer')}</button>}</>}
    </div>}
  </section>
}
