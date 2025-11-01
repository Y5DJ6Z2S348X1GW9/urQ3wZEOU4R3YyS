import React, { useState } from 'react'
import { saveGameScreenshot, downloadScreenshot, downloadGameRecord } from '../lib/backblaze'
import './GameControls.css'

function GameControls({ roomId, board, moveHistory, gameData, onSurrender }) {
  const [showMenu, setShowMenu] = useState(false)

  const handleScreenshot = async () => {
    const screenshot = await saveGameScreenshot(roomId, board, moveHistory)
    if (screenshot) {
      downloadScreenshot(screenshot.imageData, screenshot.filename)
      alert('截图已保存！')
    }
  }

  const handleDownloadRecord = () => {
    if (gameData) {
      downloadGameRecord(gameData, `game-${roomId}.json`)
      alert('游戏记录已下载！')
    }
  }

  const handleSurrender = () => {
    if (window.confirm('确定要认输吗？')) {
      onSurrender()
    }
  }

  return (
    <div className="game-controls">
      <button 
        className="control-btn menu-btn" 
        onClick={() => setShowMenu(!showMenu)}
      >
        ⚙️ 菜单
      </button>

      {showMenu && (
        <div className="control-menu">
          <button className="menu-item" onClick={handleScreenshot}>
            📸 保存截图
          </button>
          <button className="menu-item" onClick={handleDownloadRecord}>
            💾 下载记录
          </button>
          <button className="menu-item danger" onClick={handleSurrender}>
            🏳️ 认输
          </button>
        </div>
      )}
    </div>
  )
}

export default GameControls

