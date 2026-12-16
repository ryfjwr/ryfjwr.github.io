const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const samples = new Float32Array(2048)
const bins = new Uint8Array(1024)

function waveform() {
  for (let i = 0; i < 288; i++) {
    let peak = 0
    for (let j = 0; j < 7; j++) peak = Math.max(peak, Math.abs(samples[i*7+j]))
    const h = 3 + peak * 367
    ctx.fillRect(97+i*6, 540-h, 3.5, h*2)
  }
}

function spectrum() {
  for (let i = 0; i < 96; i++) {
    const start = Math.floor(12 * (1.047 ** i - 1))
    const end = Math.floor(12 * (1.047 ** (i+1) - 1))
    let level = 0
    for (let j = start; j < Math.max(start+1,end); j++) level = Math.max(level,bins[j])
    ctx.fillRect(96+i*18, 810, 13, -5-level*2.4)
  }
}

function scope() {
  ctx.lineWidth = 5
  ctx.beginPath()
  for (let i = 0; i < 1024; i++) ctx.lineTo(96+i*1728/1023,540+samples[i]*390)
  ctx.stroke()
}

export const presets = [
  {name:'波形', icon:'M2 11v4m5-8v12m5-16v20m5-14v8m5-11v14m5-18v22m5-17v12m5-9v6', draw:waveform},
  {name:'スペクトラム', icon:'M2 22v-5m5 5V9m5 13V4m5 18V8m5 14v-9m5 9V6m5 16V11m5 11v-5', draw:spectrum},
  {name:'オシロスコープ', icon:'M1 14Q6 -6 13 13T26 13T39 13', draw:scope}
]

// A static illustration until the first playback.
function illustrate() {
  for (let i = 0; i < samples.length; i++) {
    const x = i/2016
    const envelope = Math.sin(Math.PI*x) * (.55+.24*Math.sin(x*29)+.14*Math.cos(x*61))
    samples[i] = envelope * (.62+.38*Math.sin(Math.floor(i/7)**2*31))
    if (i < bins.length) bins[i] = 210*(.65+.35*Math.cos(i*.45))
  }
}

export function render(options, analyser) {
  const {background, ink, image, title, artist, preset} = options
  if (analyser) {
    analyser.getFloatTimeDomainData(samples)
    analyser.getByteFrequencyData(bins)
  } else illustrate()
  ctx.fillStyle = background
  ctx.fillRect(0,0,1920,1080)
  if (image) {
    const scale = Math.max(1920/image.width,1080/image.height)
    const w = image.width*scale, h = image.height*scale
    ctx.drawImage(image,960-w/2,540-h/2,w,h)
  }
  ctx.fillStyle = ctx.strokeStyle = ink
  ctx.save()
  if (title || artist) {
    ctx.translate(0,70)
    ctx.scale(1,.72)
  }
  preset.draw()
  ctx.restore()
  ctx.textAlign = 'center'
  ctx.font = 'bold 72px sans-serif'
  ctx.fillText(title,960,artist ? 890 : 940,1728)
  ctx.font = '46px sans-serif'
  ctx.fillText(artist,960,975,1728)
}
