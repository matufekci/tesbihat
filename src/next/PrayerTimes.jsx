import React, { useEffect, useState } from 'react'
import { offlineTimes, locationTimeZone } from '../lib/prayer.js'

const TIMES = [['imsak','Imsak'],['sunrise','Sunrise'],['ogle','Dhuhr'],['ikindi','Asr'],['aksam','Maghrib'],['yatsi','Isha']]

// The calculation uses the device's local clock; do not apply it to a different zone.
export function matchingTimeZone(lat, lng, deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const zone = locationTimeZone(lat, lng)
  if (!zone || !deviceZone) return false
  try {
    const canonical = value => new Intl.DateTimeFormat('en', { timeZone: value }).resolvedOptions().timeZone
    return canonical(zone) === canonical(deviceZone)
  } catch { return false }
}

export default function PrayerTimes({ m, t }) {
  const [location,setLocation]=useState(null), [status,setStatus]=useState('idle'), [expanded,setExpanded]=useState(false), [now,setNow]=useState(()=>new Date())
  useEffect(()=>{
    if(!location)return
    const update=()=>setNow(new Date())
    const timer=window.setInterval(update,60000)
    document.addEventListener('visibilitychange',update)
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',update)}
  },[location])
  const request=()=>{
    if (!navigator.geolocation) { setStatus('unsupported');return }
    setStatus('loading')
    navigator.geolocation.getCurrentPosition(({coords})=>{
      const {latitude,longitude}=coords
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !matchingTimeZone(latitude,longitude)) {setLocation(null);setStatus('timezone');return}
      setNow(new Date());setLocation({lat:latitude,lng:longitude});setStatus('ready')
    },()=>{setLocation(null);setStatus('denied')},{enableHighAccuracy:false,timeout:15000,maximumAge:300000})
  }
  const zoneChanged=location && !matchingTimeZone(location.lat,location.lng)
  const times=location && !zoneChanged ? offlineTimes(now,location.lat,location.lng) : null
  const label=id=>id==='imsak'?m('imsak'):id==='sunrise'?m('sunrise'):t('vakit'+id[0].toUpperCase()+id.slice(1))
  return <section className="nx-times" aria-label={m('timesTitle')}>
    <button className="nx-times-toggle" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{m('timesTitle')} <span aria-hidden="true">{expanded?'−':'+'}</span></button>
    {expanded && <div className="nx-times-content"><p>{m('timesNote')}</p><p>{m('locationPrivacy')}</p>
      <button className="nx-times-action" type="button" onClick={request} disabled={status==='loading'}>{status==='loading'?m('locating'):m(location?'updateLocation':'useLocation')}</button>
      {location && <button className="nx-times-action" type="button" onClick={()=>{setLocation(null);setStatus('idle')}}>{m('clearLocation')}</button>}
      {['unsupported','denied','timezone'].includes(status) && <p role="alert">{m('location_'+status)}</p>}
      {zoneChanged && <p role="alert">{m('location_timezone')}</p>}
      {times && <><p>{m('calculatedFor')} {new Intl.DateTimeFormat(undefined,{dateStyle:'long'}).format(now)}</p><dl>{TIMES.map(([id,key])=><div key={key}><dt>{label(id)}</dt><dd>{times[key] ?? '—'}</dd></div>)}</dl><p>{m('missingTimes')}</p></>}
    </div>}
  </section>
}
