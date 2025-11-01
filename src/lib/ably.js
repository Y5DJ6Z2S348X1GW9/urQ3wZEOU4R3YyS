import * as Ably from 'ably'

const ablyApiKey = import.meta.env.VITE_ABLY_API_KEY

export const ably = new Ably.Realtime({ key: ablyApiKey })

// Ably 用于游戏内的实时棋步移动
export const subscribeToGameMoves = (roomId, callbacks) => {
  const channel = ably.channels.get(`game-${roomId}`)
  
  if (callbacks.onMove) {
    channel.subscribe('move', callbacks.onMove)
  }
  
  if (callbacks.onGameOver) {
    channel.subscribe('game-over', callbacks.onGameOver)
  }
  
  return channel
}

export const publishMove = async (roomId, moveData) => {
  const channel = ably.channels.get(`game-${roomId}`)
  await channel.publish('move', moveData)
}

export const unsubscribeFromGame = (roomId) => {
  const channel = ably.channels.get(`game-${roomId}`)
  channel.unsubscribe()
}

