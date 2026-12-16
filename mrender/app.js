import {player, analyser, load, prepare, recordingAudio, dispose} from './audio.js'
import {presets, render} from './visual.js'
import {preferred, extension, record} from './export.js'

const $ = id => document.getElementById(id)
const message = document.querySelector('[role=alert]')
const progress = document.querySelector('progress')
const download = document.querySelector('a')
let preset = presets[0], image, job, result, ready = false, decoding = false

function draw() {
  render({preset, image, background:$('background').value, ink:$('ink').value,
    title:$('title').value, artist:$('artist').value}, analyser)
}

function invalidate() {
  if (result) URL.revokeObjectURL(result)
  result = null
  download.hidden = true
  download.removeAttribute('href')
  draw()
}

function controls() {
  $('play').disabled = $('stop').disabled = $('seek').disabled = !ready
  $('export').disabled = !ready || !preferred || decoding || !!job
  $('settings').disabled = $('transport').disabled = !!job
  $('export').hidden = !!job
  $('cancel').hidden = progress.hidden = !job
  $('format').textContent = preferred ? extension(preferred).toUpperCase() : '録画非対応'
}

for (const item of presets) {
  const button = document.createElement('button')
  button.innerHTML = `<svg viewBox="0 0 40 26"><path d="${item.icon}"/></svg>${item.name}`
  button.setAttribute('aria-pressed',item === preset)
  button.onclick = () => {
    preset = item
    for (const other of $('presets').children) other.setAttribute('aria-pressed',other === button)
    invalidate()
  }
  $('presets').append(button)
}
$('settings').oninput = invalidate
$('upload').onclick = () => $('picture').click()
$('picture').onchange = async event => {
  const file = event.target.files[0]
  if (!file) return
  event.target.value = ''
  decoding = true
  $('upload').disabled = true
  controls()
  message.textContent = ''
  try {
    const bitmap = await createImageBitmap(file)
    image?.close()
    image = bitmap
    $('remove').hidden = false
    invalidate()
  } catch {
    message.textContent = '画像を読み込めませんでした。'
  } finally {
    decoding = false
    $('upload').disabled = false
    controls()
  }
}
$('remove').onclick = () => {
  image.close()
  image = null
  $('remove').hidden = true
  invalidate()
}

function time(seconds) {
  return [Math.floor(seconds/60),Math.floor(seconds%60)].map(n => String(n).padStart(2,'0')).join(':')
}

function update() {
  const length = ready ? player.duration : 0
  $('position').textContent = time(player.currentTime)
  $('duration').textContent = time(length)
  $('seek').value = length ? player.currentTime/length : 0
  if (job) {
    progress.value = Number($('seek').value)
    $('format').textContent = Math.floor(progress.value*100)+'%'
  }
}

$('choose').onclick = () => $('file').click()
$('file').onchange = event => {
  const file = event.target.files[0]
  if (!file) return
  event.target.value = ''
  ready = false
  controls()
  invalidate()
  message.textContent = ''
  $('filename').textContent = file.name
  load(file)
  update()
}
player.oncanplay = () => {
  ready = Number.isFinite(player.duration) && player.duration > 0
  if (!ready) message.textContent = '音源の長さを取得できませんでした。'
  controls()
  update()
}
player.onerror = () => {
  ready = false
  controls()
  message.textContent = '音源を読み込めませんでした。WAV または MP3 を選択してください。'
}
$('play').onclick = async () => {
  if (!player.paused) return player.pause()
  try {
    await prepare()
    await player.play()
  } catch {
    message.textContent = '再生できませんでした。'
  }
}
$('stop').onclick = () => {
  player.pause()
  player.currentTime = 0
}
$('seek').oninput = () => { player.currentTime = $('seek').value * player.duration }
player.ontimeupdate = update
let frame
function animate() {
  draw()
  frame = requestAnimationFrame(animate)
}
player.onplay = player.onpause = () => {
  cancelAnimationFrame(frame)
  $('play').classList.toggle('running',!player.paused)
  $('play').setAttribute('aria-label',player.paused ? '再生' : '一時停止')
  if (!player.paused) animate()
}

$('cancel').onclick = () => job.abort()
$('export').onclick = async () => {
  job = new AbortController()
  const {signal} = job
  player.pause()
  player.currentTime = 0
  message.textContent = ''
  controls()
  update()
  invalidate()
  try {
    await prepare()
    if (signal.aborted) return
    draw()
    const blob = await record(document.querySelector('canvas'), recordingAudio(), player, signal)
    if (blob) {
      download.download = $('filename').textContent.replace(/\.[^.]+$/,'')+'.'+extension(blob.type)
      result = URL.createObjectURL(blob)
      download.href = result
      download.hidden = false
    }
  } catch {
    message.textContent = '動画を書き出せませんでした。ブラウザの録画対応状況を確認してください。'
  } finally {
    job = null
    player.pause()
    player.currentTime = 0
    controls()
    update()
  }
}

window.addEventListener('pagehide',event => {
  job?.abort()
  player.pause()
  if (event.persisted) return
  dispose()
  image?.close()
  if (result) URL.revokeObjectURL(result)
})
controls()
draw()
