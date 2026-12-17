import { useEffect, useMemo, useState } from 'react'
import { CITIES } from '../data/cities.js'
import { fetchTimes, offlineTimes } from '../lib/prayer.js'
import { localDay } from './session.js'
import { matchingTimeZone } from './timezone.js'

// One time source for the summary and reminder planner, including while reading.
export function usePrayerTimes({ cityId, gps, online, lang }) {
  const [now,setNow]=useState(()=>new Date()), [result,setResult]=useState(null)
  const location=useMemo(()=>gps ?? CITIES.find(city=>city.id===cityId) ?? null,[gps,cityId])
  const valid=!!location && matchingTimeZone(location.lat,location.lng)
  const day=localDay(now), key=valid ? `${location.lat},${location.lng}:${day}:${lang}` : ''
  useEffect(()=>{
    const tick=()=>setNow(new Date());const timer=window.setInterval(tick,60000)
    document.addEventListener('visibilitychange',tick)
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
  },[])
  useEffect(()=>{
    if(!online || !valid)return undefined
    const controller=new AbortController();let alive=true
    fetchTimes({lat:location.lat,lng:location.lng,date:now,lang,signal:controller.signal}).then(value=>{if(alive)setResult({key,...value,updatedAt:Date.now()})})
    return ()=>{alive=false;controller.abort()}
  },[key,online,valid]) // eslint-disable-line react-hooks/exhaustive-deps
  const offline=useMemo(()=>valid ? {timings:offlineTimes(now,location.lat,location.lng),source:'offline',updatedAt:Date.now()} : {timings:null,source:'offline',updatedAt:null},[key,valid]) // eslint-disable-line react-hooks/exhaustive-deps
  const current=online && result?.key===key && valid ? result : offline
  return {now,location,valid,day,times:current.timings,source:current.source,updatedAt:current.updatedAt}
}
