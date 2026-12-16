export const player = new Audio()
export let analyser
let context, url

export function load(file) {
  player.pause()
  if (url) URL.revokeObjectURL(url)
  url = URL.createObjectURL(file)
  player.src = url
  player.load()
}

export async function prepare() {
  if (!context) {
    context = new AudioContext()
    analyser = context.createAnalyser()
    context.createMediaElementSource(player).connect(analyser)
    analyser.connect(context.destination)
  }
  await context.resume()
}

export function recordingAudio() {
  const target = context.createMediaStreamDestination()
  analyser.connect(target)
  return {
    track: target.stream.getAudioTracks()[0],
    release() {
      analyser.disconnect(target)
      target.stream.getTracks().forEach(track => track.stop())
    }
  }
}

export function dispose() {
  player.pause()
  player.removeAttribute('src')
  player.load()
  if (url) URL.revokeObjectURL(url)
  context?.close()
}
