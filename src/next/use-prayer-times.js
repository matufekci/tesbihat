import { useEffect, useMemo, useRef, useState } from 'react'
import { CITIES } from '../data/cities.js'
import { fetchTimes, offlineTimes } from '../lib/prayer.js'
import { localDay } from './session.js'
import { matchingTimeZone } from './timezone.js'

const HISTORY_KEY='ruhi.next.prayer-times.session'
function restoreHistory() {
  try {
    const value=JSON.parse(window.sessionStorage.getItem(HISTORY_KEY))
    const valid=item=>item && typeof item.locationKey==='string' && /^\d{4}-\d{2}-\d{2}$/.test(item.day) && item.times && typeof item.times==='object'
    return {current:valid(value?.current)?value.current:null,previous:valid(value?.previous)?value.previous:null}
  } catch { return {current:null,previous:null} }
}

// One time source for the summary and reminder planner, including while reading.
export function usePrayerTimes({ cityId, gps, online, lang }) {
  const [now,setNow]=useState(()=>new Date()), [result,setResult]=useState(null)
  const history=useRef(null)
  if(!history.current)history.current=restoreHistory()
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
  const locationKey=valid ? `${location.lat},${location.lng}` : ''
  const yesterday=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1,12)
  const yesterdayKey=localDay(yesterday)
  const snapshot=history.current
  const previous=[snapshot.current,snapshot.previous].find(item=>item?.day===yesterdayKey && item.locationKey===locationKey)
  const previousTimes=useMemo(()=>valid ? (previous?.times ?? offlineTimes(yesterday,location.lat,location.lng)) : null,[valid,locationKey,yesterdayKey,previous?.times]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    if(!valid || !current.timings){
      history.current={current:null,previous:null}
      try{window.sessionStorage.removeItem(HISTORY_KEY)}catch{/* Storage is optional. */}
      return
    }
    const old=history.current
    const prior=old.current?.locationKey===locationKey && old.current.day===yesterdayKey ? old.current : old.previous?.locationKey===locationKey && old.previous.day===yesterdayKey ? old.previous : null
    history.current={current:{day,locationKey,times:current.timings},previous:prior}
    try{window.sessionStorage.setItem(HISTORY_KEY,JSON.stringify(history.current))}catch{/* Storage is optional. */}
  },[day,locationKey,valid,current.timings,yesterdayKey])
  return {now,location,valid,day,times:current.timings,previousTimes,previousTimesKnown:!!previous,source:current.source,updatedAt:current.updatedAt}
}
