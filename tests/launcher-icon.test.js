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
