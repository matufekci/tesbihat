import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const workflow=readFileSync('.github/workflows/apk.yml','utf8')
const gradle=readFileSync('android/app/build.gradle','utf8')
const ignore=readFileSync('.gitignore','utf8')

test('persistent CI signing is opt-out only for manual builds and fails closed',()=>{
  assert.match(workflow,/stableSigning:[\s\S]*?default: true/)
  assert.match(workflow,/github\.event_name == 'push' \|\| inputs\.stableSigning/)
  assert.match(workflow,/Kalıcı imza secrets eksik; geçici imzaya otomatik geçilmedi/)
  assert.match(workflow,/APK sertifika parmak izi beklenen imzayla eşleşmiyor/)
  assert.match(workflow,/ruhi-unstable-debug-apk/)
  assert.match(gradle,/if \(project\.hasProperty\("stableSigning"\)\) signingConfig signingConfigs\.stableDebug/)
  assert.match(gradle,/Stable signing configuration is incomplete/)
  for(const ext of ['*.jks','*.keystore','*.p12','*.pfx'])assert.ok(ignore.includes(ext))
})
