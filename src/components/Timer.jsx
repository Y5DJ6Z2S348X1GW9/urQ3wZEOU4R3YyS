import React, { useState, useEffect } from 'react'
import './Timer.css'

function Timer({ isMyTurn, gameStarted, onTimeout }) {
  const [timeLeft, setTimeLeft] = useState(600) // 10分钟

  useEffect(() => {
    if (!gameStarted || !isMyTurn) {
      return
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          onTimeout && onTimeout()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isMyTurn, gameStarted])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const getTimerClass = () => {
    if (timeLeft <= 30) return 'critical'
    if (timeLeft <= 60) return 'warning'
    return ''
  }

  return (
    <div className={`timer ${getTimerClass()} ${isMyTurn ? 'active' : ''}`}>
      <div className="timer-icon">⏱️</div>
      <div className="timer-value">{formatTime(timeLeft)}</div>
    </div>
  )
}

export default Timer

