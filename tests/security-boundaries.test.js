import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const manifest = readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8')
const paths = readFileSync(new URL('../android/app/src/main/res/xml/file_paths.xml', import.meta.url), 'utf8')

test('Android application retains its privacy and network boundaries', () => {
  assert.match(manifest, /android:allowBackup="false"/)
  assert.match(manifest, /android:usesCleartextTraffic="false"/)
  assert.match(manifest, /android:name="\.ReminderAlarmReceiver" android:exported="false"/)
  assert.match(manifest, /android:name="androidx\.core\.content\.FileProvider"[\s\S]*?android:exported="false"/)
  assert.doesNotMatch(paths, /<external-path\b/)
  assert.match(paths, /<external-files-path\b[^>]*path="Pictures\/"/)
})
