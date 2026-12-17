import test from 'node:test'
import assert from 'node:assert/strict'
import { loadSession, saveSession, parseSession, progressForDay, STORAGE_KEY } from '../src/next/session.js'

test('preview session validates damaged state and clamps each counter', () => {
  const s = parseSession({ prayer:'aksam', screen:'read', lang:'ar', theme:'rose', vibration:true, progress:{ aksam:{ index:9999, target:200, counts:{ tesbih:999, 'la-ilahe':999, bogus:42, hamd:-1 } } } })
  assert.equal(s.prayer,'aksam'); assert.equal(s.screen,'read'); assert.equal(s.lang,'ar'); assert.equal(s.theme,'rose')
  assert.equal(s.progress.aksam.counts.tesbih,33)
  assert.equal(s.progress.aksam.counts['la-ilahe'],200)
  assert.equal(s.progress.aksam.counts.hamd,undefined)
  assert.equal(s.progress.aksam.counts.bogus,undefined)
  assert.ok(s.progress.aksam.index < 100)
  assert.deepEqual(parseSession({prayer:'bad',lang:'bad',theme:'bad',screen:'bad'}).prayer,'sabah')
})

test('preview storage remains independent and handles unavailable storage', () => {
  const data = new Map([['tesbihat.activeVakit','do-not-touch']])
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key,value) }
  assert.equal(saveSession({ prayer:'ogle',screen:'read',progress:{ogle:{counts:{tesbih:2},index:4}} },storage),true)
  assert.equal(data.get('tesbihat.activeVakit'),'do-not-touch')
  assert.ok(data.has(STORAGE_KEY))
  assert.equal(loadSession(storage).progress.ogle.counts.tesbih,2)
  const blocked = { getItem(){throw new Error('blocked')}, setItem(){throw new Error('blocked')} }
  assert.equal(loadSession(blocked).prayer,'sabah')
  assert.equal(saveSession({},blocked),false)
})


test('daily progress resets while an active reading survives midnight', () => {
  const stale={day:'2026-01-01',index:3,counts:{tesbih:5},done:true,target:100}
  assert.equal(progressForDay('sabah',stale,'2026-01-02').index,0)
  assert.equal(progressForDay('sabah',stale,'2026-01-02',true).counts.tesbih,5)
  const data={prayer:'sabah',screen:'read',progress:{sabah:stale,ogle:stale}}
  const active=parseSession(data,'2026-01-02')
  assert.equal(active.progress.sabah.index,3)
  assert.equal(active.progress.ogle.index,0)
  assert.equal(parseSession({...data,screen:'home'},'2026-01-02').progress.sabah.index,0)
})

test('preview validates location and sound and persists them independently', () => {
  assert.equal(parseSession({}).sound, true)
  assert.equal(parseSession({sound:false}).sound, false)
  assert.deepEqual(parseSession({gps:{lat:37.9144,lng:40.2306}}).gps, {lat:37.9144,lng:40.2306})
  assert.equal(parseSession({gps:{lat:91,lng:40}}).gps, null)
  assert.equal(parseSession({gps:{lat:'37',lng:40}}).gps, null)
})

test('new preview installations use original defaults without overwriting existing choices', () => {
  const empty={getItem:()=>null}
  const fresh=loadSession(empty)
  assert.equal(fresh.cityId,'diyarbakir');assert.equal(fresh.onlineTimes,true);assert.equal(fresh.autoPrayer,true);assert.equal(fresh.vibration,true);assert.equal(fresh.setupComplete,false)
  const existing=loadSession({getItem:()=>JSON.stringify({cityId:'',autoPrayer:false,vibration:false,onlineTimes:false})})
  assert.equal(existing.cityId,'');assert.equal(existing.onlineTimes,false);assert.equal(existing.autoPrayer,false);assert.equal(existing.vibration,false);assert.equal(existing.setupComplete,true)
})

test('a count above a lowered target is preserved across persistence', () => {
  const state=parseSession({progress:{sabah:{target:20,counts:{'la-ilahe':75}}}})
  assert.equal(state.progress.sabah.counts['la-ilahe'],75)
  assert.equal(state.progress.sabah.target,20)
})
