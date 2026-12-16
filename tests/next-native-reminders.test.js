import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { updateNativeReminders } from '../src/next/native-reminders.js'

const java='android/app/src/main/java/com/matufekci/tesbihat/'
const read=name=>readFileSync(java+name,'utf8')

test('preview Android reminders have separate identities and open their own activity',()=>{
  const old=read('ReminderScheduler.java'), next=read('NextReminderScheduler.java')
  assert.match(old,/"ruhi\.reminders"/); assert.match(next,/"ruhi\.next\.reminders"/)
  assert.match(old,/REQUEST_BASE = 4100/); assert.match(next,/REQUEST_BASE = 6100/)
  assert.match(next,/notify\(7100 \+ index/);assert.match(next,/PreviewActivity\.class/)
  assert.match(next,/configuredZone/);assert.match(next,/NextReminderAlarmReceiver\.class/)
  assert.match(read('NextReminderPlannerPlugin.java'),/@CapacitorPlugin\(name = "NextReminderPlanner"\)/)
  assert.match(read('PreviewActivity.java'),/setStartPath\("\/yeni-tasarim\/index\.html"\)/)
  assert.doesNotMatch(read('MainActivity.java'),/NextReminderPlanner/)
})

test('native preview operations are serialized and recover after errors',async()=>{
  const log=[]
  let unblock
  const planner={configure:async(plan)=>{log.push(`start-${plan.id}`);if(plan.id===1)await new Promise(resolve=>{unblock=resolve});if(plan.id===2)throw new Error('failed');log.push(`end-${plan.id}`)},cancel:async()=>{log.push('cancel')}}
  const first=updateNativeReminders(planner,{id:1})
  const failed=updateNativeReminders(planner,{id:2})
  const last=updateNativeReminders(planner,null)
  await Promise.resolve();assert.deepEqual(log,['start-1']);unblock()
  await first;await assert.rejects(failed);await last
  assert.deepEqual(log,['start-1','end-1','start-2','cancel'])
})
