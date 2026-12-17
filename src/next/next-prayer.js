import { minutesOf, nowMinutes } from '../lib/prayer.js'

const ORDER = [['sabah','Imsak'],['ogle','Dhuhr'],['ikindi','Asr'],['aksam','Maghrib'],['yatsi','Isha']]

// Do not infer the next prayer if a missing time makes the ordering ambiguous.
export function nextPrayer(times, tomorrowTimes, now) {
  if (!times) return null
  const minutes=ORDER.map(([,key])=>minutesOf(times[key]))
  if (minutes.some(n=>n===null) || minutes.some((n,i)=>i>0 && n<=minutes[i-1])) return null
  const index=minutes.findIndex(n=>n>nowMinutes(now))
  if (index>=0) return {id:ORDER[index][0],time:times[ORDER[index][1]],tomorrow:false}
  const time=tomorrowTimes?.Imsak
  return minutesOf(time)===null ? null : {id:'sabah',time,tomorrow:true}
}
