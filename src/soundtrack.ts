import voiceUrl from '../docs/彩蛋语音.mp3?url'
import musicUrl from '../docs/BGM.mp3?url'

export class SecretSoundtrack {
  private music?: HTMLAudioElement
  private voice?: HTMLAudioElement
  private delay?: number
  private volume = 0.8

  get level() {
    return this.volume
  }
  set level(value: number) {
    this.volume = value
    this.mix()
  }
  private mix() {
    if (this.music) this.music.volume = this.volume * (this.voice?.paused === false ? 0.22 : 0.48)
    if (this.voice) this.voice.volume = this.volume
  }

  start() {
    if (this.music) return
    const music = (this.music = new Audio(musicUrl))
    const voice = (this.voice = new Audio(voiceUrl))
    music.loop = true
    this.mix()
    voice.onplaying = voice.onended = voice.onerror = () => this.mix()
    // Measure the gap from actual playback rather than the start of loading.
    const cue = () => {
      if (this.music !== music || this.delay !== undefined) return
      this.delay = window.setTimeout(() => {
        if (this.voice === voice)
          voice.play().catch((error) => {
            if (this.voice === voice) console.warn('彩蛋语音播放失败', error)
          })
      }, 2000)
    }
    music
      .play()
      .then(cue)
      .catch((error) => {
        if (this.music !== music) return
        console.warn('背景音乐播放失败', error)
        cue()
      })
  }

  stop() {
    clearTimeout(this.delay)
    this.delay = undefined
    for (const track of [this.voice, this.music]) {
      if (!track) continue
      track.onplaying = track.onended = track.onerror = null
      track.pause()
      track.removeAttribute('src')
      track.load()
    }
    this.music = this.voice = undefined
  }
}
