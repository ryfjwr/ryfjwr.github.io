const types = [
  'video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4',
  'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'
]
const supported = window.MediaRecorder && HTMLCanvasElement.prototype.captureStream
  ? types.filter(type => MediaRecorder.isTypeSupported(type)) : []

export const extension = type => type.includes('mp4') ? 'mp4' : 'webm'
export const preferred = supported[0]

export function record(canvas, audio, player, signal) {
  return new Promise((resolve, reject) => {
    let stream, recorder, failure
    const chunks = []
    function release() {
      signal.removeEventListener('abort', stop)
      player.removeEventListener('ended', stop)
      player.removeEventListener('error', fail)
      stream?.getTracks().forEach(track => track.stop())
      audio.release()
    }
    function stop() {
      player.pause()
      if (recorder.state !== 'inactive') recorder.stop()
    }
    function fail(error) {
      failure = error
      stop()
    }
    try {
      stream = canvas.captureStream(30)
      stream.addTrack(audio.track)
      for (const mimeType of supported) {
        try {
          recorder = new MediaRecorder(stream,{mimeType, videoBitsPerSecond:8000000})
          recorder.start(1000)
          break
        } catch {
          recorder = null
        }
      }
      if (!recorder) throw new Error('No encoder')
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
      recorder.onerror = fail
      recorder.onstop = () => {
        release()
        if (signal.aborted) resolve(null)
        else if (failure || !chunks.length || !player.ended) reject(failure || new Error('Incomplete video'))
        else resolve(new Blob(chunks,{type:chunks[0].type || recorder.mimeType}))
      }
      signal.addEventListener('abort',stop)
      player.addEventListener('ended',stop)
      player.addEventListener('error',fail)
      player.play().catch(fail)
    } catch (error) {
      release()
      reject(error)
    }
  })
}
