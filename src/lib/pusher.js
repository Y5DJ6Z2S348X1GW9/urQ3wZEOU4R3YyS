import Pusher from 'pusher-js'

const pusherKey = import.meta.env.VITE_PUSHER_KEY
const pusherCluster = import.meta.env.VITE_PUSHER_CLUSTER

export const pusher = new Pusher(pusherKey, {
  cluster: pusherCluster,
  encrypted: true
})

// Pusher 用于房间状态更新和玩家加入/离开通知
export const subscribeToRoom = (roomCode, callbacks) => {
  const channel = pusher.subscribe(`room-${roomCode}`)
  
  if (callbacks.onPlayerJoined) {
    channel.bind('player-joined', callbacks.onPlayerJoined)
  }
  
  if (callbacks.onPlayerLeft) {
    channel.bind('player-left', callbacks.onPlayerLeft)
  }
  
  if (callbacks.onGameStart) {
    channel.bind('game-start', callbacks.onGameStart)
  }
  
  return channel
}

export const unsubscribeFromRoom = (roomCode) => {
  pusher.unsubscribe(`room-${roomCode}`)
}

