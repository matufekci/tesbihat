import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { Buffer } from 'node:buffer'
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
  for(const icon of ['system','light','amoled','rose','rose_dark','dark'])assert.match(activity,new RegExp(`R\\.drawable\\.startup_icon_${icon}`))
  assert.match(activity,/postVisualStateCallback/)
  assert.match(activity,/postDelayed\(this::removeThemeStartup, 4000\)/)
})

test('reminder tap uses the currently enabled launcher for normal and preview builds', () => {
  const scheduler=readFileSync('android/app/src/main/java/com/matufekci/tesbihat/NextReminderScheduler.java','utf8')
  assert.match(scheduler,/getLaunchIntentForPackage\(context\.getPackageName\(\)\)/)
  assert.match(scheduler,/if \(open == null\) open = new Intent\(context, PreviewActivity\.class\)/)
  assert.match(scheduler,/FLAG_ACTIVITY_SINGLE_TOP \| Intent.FLAG_ACTIVITY_CLEAR_TOP/)
})

// Decode PNG filters so the edge check is independent of graphics utilities.
function pngRgba(path) {
  const png=readFileSync(path),chunks=[]
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  let width,height,offset=8
  while(offset<png.length){
    const length=png.readUInt32BE(offset),type=png.toString('ascii',offset+4,offset+8),data=png.subarray(offset+8,offset+8+length)
    if(type==='IHDR'){width=data.readUInt32BE(0);height=data.readUInt32BE(4);assert.equal(data[8],8);assert.equal(data[9],6);assert.equal(data[12],0)}
    if(type==='IDAT')chunks.push(data)
    offset+=length+12
    if(type==='IEND')break
  }
  const raw=inflateSync(Buffer.concat(chunks)),stride=width*4,out=Buffer.alloc(stride*height)
  const paeth=(a,b,c)=>{const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c);return da<=db&&da<=dc?a:db<=dc?b:c}
  for(let y=0;y<height;y++){
    const filter=raw[y*(stride+1)]
    for(let x=0;x<stride;x++){
      const v=raw[y*(stride+1)+1+x],a=x>=4?out[y*stride+x-4]:0,b=y>0?out[(y-1)*stride+x]:0,c=y>0&&x>=4?out[(y-1)*stride+x-4]:0
      const prediction=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):filter===4?paeth(a,b,c):NaN
      assert.ok(Number.isFinite(prediction),'supported PNG filter')
      out[y*stride+x]=(v+prediction)&255
    }
  }
  return {width,height,alpha:(x,y)=>out[(y*width+x)*4+3]}
}

test('all startup icons fade to transparency at the complete perimeter', () => {
  const paths=['dark','light','amoled','rose','rose_dark','system'].map(name=>`android/app/src/main/res/drawable-nodpi/startup_icon_${name}.png`)
  paths.push('android/app/src/main/res/drawable-night-nodpi/startup_icon_system.png')
  for(const path of paths){
    const img=pngRgba(path)
    for(let x=0;x<img.width;x++){assert.equal(img.alpha(x,0),0,path);assert.equal(img.alpha(x,img.height-1),0,path)}
    for(let y=0;y<img.height;y++){assert.equal(img.alpha(0,y),0,path);assert.equal(img.alpha(img.width-1,y),0,path)}
    assert.equal(img.alpha(Math.floor(img.width/2),Math.floor(img.height/2)),255,path)
  }
})
