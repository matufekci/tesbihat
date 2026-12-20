import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { updateLauncherIcon } from '../src/next/launcher-icon.js'

test('rapid launcher updates are serialized and superseded queued choices skipped', async () => {
  const calls = []
  let release
  const plugin = { setTheme: ({theme}) => { calls.push(theme); return theme === 'dark' ? new Promise(resolve => { release=resolve }) : Promise.resolve() } }
  const first=updateLauncherIcon(plugin,'dark')
  await Promise.resolve()
  const middle=updateLauncherIcon(plugin,'rose')
  const last=updateLauncherIcon(plugin,'light')
  release()
  await Promise.all([first,middle,last])
  assert.deepEqual(calls,['dark','light'])
})

test('launcher choices are available while the main activity remains explicitly launchable', () => {
  const manifest=readFileSync('android/app/src/main/AndroidManifest.xml','utf8')
  const names=['system','dark','light','amoled','rose','rose_dark']
  for (const name of names) {
    assert.match(manifest,new RegExp(`android:name="\\.LauncherIcon_${name}"`))
    assert.ok(existsSync(`android/app/src/main/res/mipmap-anydpi-v26/theme_icon_${name}.xml`))
    assert.ok(existsSync(`android/app/src/main/res/mipmap-mdpi/theme_icon_${name}.png`))
  }
  assert.match(manifest,/android:name="\.MainActivity"/)
  assert.match(manifest,/android:name="\.LauncherIcon_dark"[\s\S]*?android:enabled="\$\{mainActivityEnabled\}"/)
  assert.ok(existsSync('android/app/src/main/res/drawable-night-nodpi/theme_icon_system.png'))
  assert.ok(existsSync('android/app/src/main/res/mipmap-night-anydpi-v26/theme_icon_system.xml'))
})

test('Android defers launcher changes until the activity is stopped and uses a themed loading icon', () => {
  const native=readFileSync('android/app/src/main/java/com/matufekci/tesbihat/LauncherIconPlugin.java','utf8')
  const setter=native.slice(native.indexOf('void setTheme('),native.indexOf('protected synchronized void handleOnStart'))
  assert.match(setter,/putString\(PENDING, selected\)/)
  assert.match(setter,/if \(stopped\) applyPending\(\)/)
  assert.doesNotMatch(setter,/setComponentEnabledSetting/)
  assert.match(native,/handleOnStop\(\)\s*\{\s*stopped = true;\s*applyPending\(\)/)
  const activity=readFileSync('android/app/src/main/java/com/matufekci/tesbihat/MainActivity.java','utf8')
  for(const icon of ['system','light','amoled','rose','rose_dark','dark'])assert.match(activity,new RegExp(`R\\.drawable\\.theme_icon_${icon}`))
  assert.match(activity,/postVisualStateCallback/)
  assert.match(activity,/postDelayed\(this::removeThemeStartup, 4000\)/)
})

test('reminder tap uses the currently enabled launcher for normal and preview builds', () => {
  const scheduler=readFileSync('android/app/src/main/java/com/matufekci/tesbihat/NextReminderScheduler.java','utf8')
  assert.match(scheduler,/getLaunchIntentForPackage\(context\.getPackageName\(\)\)/)
  assert.match(scheduler,/if \(open == null\) open = new Intent\(context, PreviewActivity\.class\)/)
  assert.match(scheduler,/FLAG_ACTIVITY_SINGLE_TOP \| Intent.FLAG_ACTIVITY_CLEAR_TOP/)
})
