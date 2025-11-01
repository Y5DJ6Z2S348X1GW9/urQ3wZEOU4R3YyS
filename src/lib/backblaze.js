// Backblaze B2 配置和工具函数
// B2 用于存储游戏截图、回放记录和游戏历史数据

const B2_KEY_ID = import.meta.env.VITE_B2_KEY_ID
const B2_APPLICATION_KEY = import.meta.env.VITE_B2_APPLICATION_KEY
const B2_BUCKET_NAME = import.meta.env.VITE_B2_BUCKET_NAME
const B2_ENDPOINT = import.meta.env.VITE_B2_ENDPOINT

// 将棋盘状态转换为图像数据URL
export const boardToImageDataURL = (board) => {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  
  const cellSize = 60
  const padding = 30
  canvas.width = 9 * cellSize + padding * 2
  canvas.height = 10 * cellSize + padding * 2
  
  // 背景
  ctx.fillStyle = '#F5DEB3'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  
  // 绘制棋盘线条
  ctx.strokeStyle = '#8B4513'
  ctx.lineWidth = 2
  
  for (let i = 0; i < 10; i++) {
    ctx.beginPath()
    ctx.moveTo(padding, padding + i * cellSize)
    ctx.lineTo(padding + 8 * cellSize, padding + i * cellSize)
    ctx.stroke()
  }
  
  for (let i = 0; i < 9; i++) {
    // 上半部分
    ctx.beginPath()
    ctx.moveTo(padding + i * cellSize, padding)
    ctx.lineTo(padding + i * cellSize, padding + 4 * cellSize)
    ctx.stroke()
    
    // 下半部分
    ctx.beginPath()
    ctx.moveTo(padding + i * cellSize, padding + 5 * cellSize)
    ctx.lineTo(padding + i * cellSize, padding + 9 * cellSize)
    ctx.stroke()
  }
  
  // 绘制棋子
  ctx.font = 'bold 28px KaiTi'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 9; col++) {
      const piece = board[row][col]
      if (piece) {
        const x = padding + col * cellSize
        const y = padding + row * cellSize
        
        // 棋子圆形背景
        ctx.beginPath()
        ctx.arc(x, y, 25, 0, Math.PI * 2)
        ctx.fillStyle = piece.color === 'red' ? '#FF6B6B' : '#2C3E50'
        ctx.fill()
        ctx.strokeStyle = piece.color === 'red' ? '#8B0000' : '#000000'
        ctx.lineWidth = 3
        ctx.stroke()
        
        // 棋子文字
        ctx.fillStyle = piece.color === 'red' ? '#FFF5E1' : '#FFD700'
        ctx.fillText(piece.chinese, x, y)
      }
    }
  }
  
  return canvas.toDataURL('image/png')
}

// 保存游戏截图到 Backblaze B2
export const saveGameScreenshot = async (roomId, board, moveHistory) => {
  try {
    const imageData = boardToImageDataURL(board)
    
    // 将 data URL 转换为 Blob
    const base64Data = imageData.split(',')[1]
    const byteCharacters = atob(base64Data)
    const byteNumbers = new Array(byteCharacters.length)
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i)
    }
    const byteArray = new Uint8Array(byteNumbers)
    const blob = new Blob([byteArray], { type: 'image/png' })
    
    // 生成文件名
    const timestamp = new Date().getTime()
    const filename = `game-${roomId}-${timestamp}.png`
    
    // 注意：实际上传到 B2 需要先获取上传授权
    // 这里只是准备好数据，实际上传可以通过服务端 API 完成
    console.log('游戏截图已准备:', filename, blob.size, 'bytes')
    
    // 返回截图数据供后续使用
    return {
      filename,
      blob,
      imageData,
      size: blob.size,
      timestamp
    }
  } catch (error) {
    console.error('生成游戏截图失败:', error)
    return null
  }
}

// 保存游戏记录到 JSON
export const saveGameRecord = async (roomId, gameData) => {
  try {
    const record = {
      roomId,
      players: gameData.players,
      winner: gameData.winner,
      moveHistory: gameData.moveHistory,
      startedAt: gameData.startedAt,
      finishedAt: gameData.finishedAt,
      totalMoves: gameData.moveHistory.length,
      duration: gameData.duration
    }
    
    const jsonString = JSON.stringify(record, null, 2)
    const blob = new Blob([jsonString], { type: 'application/json' })
    
    const timestamp = new Date().getTime()
    const filename = `game-record-${roomId}-${timestamp}.json`
    
    console.log('游戏记录已准备:', filename, blob.size, 'bytes')
    
    return {
      filename,
      blob,
      data: record,
      size: blob.size,
      timestamp
    }
  } catch (error) {
    console.error('生成游戏记录失败:', error)
    return null
  }
}

// 下载游戏截图
export const downloadScreenshot = (imageData, filename) => {
  const link = document.createElement('a')
  link.href = imageData
  link.download = filename || `chess-game-${Date.now()}.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// 下载游戏记录
export const downloadGameRecord = (record, filename) => {
  const jsonString = JSON.stringify(record, null, 2)
  const blob = new Blob([jsonString], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = filename || `game-record-${Date.now()}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  URL.revokeObjectURL(url)
}

export const B2Config = {
  keyId: B2_KEY_ID,
  applicationKey: B2_APPLICATION_KEY,
  bucketName: B2_BUCKET_NAME,
  endpoint: B2_ENDPOINT
}

