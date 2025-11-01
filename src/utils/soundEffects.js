// 音效管理
class SoundManager {
  constructor() {
    this.enabled = true
    this.audioContext = null
  }

  init() {
    if (typeof window !== 'undefined' && window.AudioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)()
    }
  }

  playTone(frequency, duration, type = 'sine') {
    if (!this.enabled || !this.audioContext) return

    const oscillator = this.audioContext.createOscillator()
    const gainNode = this.audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(this.audioContext.destination)

    oscillator.frequency.value = frequency
    oscillator.type = type

    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration)

    oscillator.start(this.audioContext.currentTime)
    oscillator.stop(this.audioContext.currentTime + duration)
  }

  // 移动棋子音效
  playMove() {
    this.playTone(600, 0.1, 'sine')
  }

  // 吃子音效
  playCapture() {
    this.playTone(400, 0.15, 'square')
  }

  // 将军音效
  playCheck() {
    this.playTone(800, 0.2, 'triangle')
    setTimeout(() => this.playTone(900, 0.2, 'triangle'), 150)
  }

  // 游戏结束音效
  playGameOver() {
    const notes = [523, 659, 784, 1047]
    notes.forEach((note, i) => {
      setTimeout(() => this.playTone(note, 0.3), i * 200)
    })
  }

  // 错误音效
  playError() {
    this.playTone(200, 0.2, 'sawtooth')
  }

  // 通知音效
  playNotification() {
    this.playTone(700, 0.15, 'sine')
  }

  toggle() {
    this.enabled = !this.enabled
    return this.enabled
  }

  isEnabled() {
    return this.enabled
  }
}

export const soundManager = new SoundManager()
soundManager.init()

