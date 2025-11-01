import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { subscribeToRoom, unsubscribeFromRoom } from '../lib/pusher'
import { generateRoomCode } from '../utils/roomCode'
import './RoomList.css'

function RoomList({ session }) {
  const navigate = useNavigate()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showJoinModal, setShowJoinModal] = useState(false)
  const [roomCode, setRoomCode] = useState('')
  const [myRooms, setMyRooms] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [username, setUsername] = useState('')

  useEffect(() => {
    fetchUsername()
    fetchMyRooms()
  }, [])

  const fetchUsername = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('username')
        .eq('id', session.user.id)
        .single()

      if (error) throw error
      if (data) setUsername(data.username)
    } catch (error) {
      console.error('获取用户名失败:', error)
    }
  }

  const fetchMyRooms = async () => {
    try {
      const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .or(`creator_id.eq.${session.user.id},player1_id.eq.${session.user.id},player2_id.eq.${session.user.id}`)
        .order('created_at', { ascending: false })
        .limit(5)

      if (error) throw error
      setMyRooms(data || [])
    } catch (error) {
      console.error('获取房间列表失败:', error)
    }
  }

  const handleCreateRoom = async () => {
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const code = generateRoomCode()
      
      const { data: roomData, error: roomError } = await supabase
        .from('rooms')
        .insert([
          {
            room_code: code,
            creator_id: session.user.id,
            player1_id: session.user.id,
            status: 'waiting'
          }
        ])
        .select()
        .single()

      if (roomError) throw roomError

      setMessage({ type: 'success', text: `房间创建成功！房间码：${code}` })
      setShowCreateModal(false)
      
      // 订阅房间频道
      subscribeToRoom(code, {
        onPlayerJoined: (data) => {
          console.log('玩家加入:', data)
          if (data.player2_id) {
            navigate(`/game/${roomData.id}`)
          }
        }
      })

      // 跳转到游戏页面等待另一个玩家
      setTimeout(() => {
        navigate(`/game/${roomData.id}`)
      }, 1500)

    } catch (error) {
      setMessage({ type: 'error', text: error.message || '创建房间失败' })
    } finally {
      setLoading(false)
    }
  }

  const handleJoinRoom = async () => {
    if (!roomCode.trim()) {
      setMessage({ type: 'error', text: '请输入房间码' })
      return
    }

    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      // 查找房间
      const { data: room, error: findError } = await supabase
        .from('rooms')
        .select('*')
        .eq('room_code', roomCode.toUpperCase())
        .eq('status', 'waiting')
        .single()

      if (findError || !room) {
        throw new Error('房间不存在或已开始游戏')
      }

      // 检查房间是否已满
      if (room.player2_id) {
        throw new Error('房间已满')
      }

      // 加入房间
      const { data: updatedRoom, error: updateError } = await supabase
        .from('rooms')
        .update({
          player2_id: session.user.id,
          status: 'playing',
          started_at: new Date().toISOString()
        })
        .eq('id', room.id)
        .select()
        .single()

      if (updateError) throw updateError

      setMessage({ type: 'success', text: '成功加入房间！' })
      setShowJoinModal(false)

      // 跳转到游戏页面
      setTimeout(() => {
        navigate(`/game/${room.id}`)
      }, 1000)

    } catch (error) {
      setMessage({ type: 'error', text: error.message || '加入房间失败' })
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const enterRoom = (roomId) => {
    navigate(`/game/${roomId}`)
  }

  return (
    <div className="room-list-container">
      <div className="room-header">
        <div className="header-content">
          <h1 className="header-title">🏮 中国象棋对战</h1>
          <div className="user-info">
            <span className="username">👤 {username || session.user.email}</span>
            <button onClick={handleLogout} className="logout-btn">退出登录</button>
          </div>
        </div>
      </div>

      <div className="room-content">
        <div className="welcome-section">
          <h2 className="welcome-title">欢迎来到象棋对战大厅</h2>
          <p className="welcome-subtitle">创建房间或加入好友的对局</p>
        </div>

        <div className="action-cards">
          <div className="action-card create-card" onClick={() => setShowCreateModal(true)}>
            <div className="card-icon">🎮</div>
            <h3>创建房间</h3>
            <p>创建一个新房间并邀请好友加入</p>
            <button className="card-button">立即创建</button>
          </div>

          <div className="action-card join-card" onClick={() => setShowJoinModal(true)}>
            <div className="card-icon">🚪</div>
            <h3>加入房间</h3>
            <p>输入房间码加入好友的对局</p>
            <button className="card-button">输入房间码</button>
          </div>
        </div>

        {message.text && (
          <div className={`room-message ${message.type}`}>
            {message.text}
          </div>
        )}

        {myRooms.length > 0 && (
          <div className="my-rooms-section">
            <h3 className="section-title">我的房间</h3>
            <div className="rooms-grid">
              {myRooms.map((room) => (
                <div key={room.id} className="room-item">
                  <div className="room-item-header">
                    <span className="room-code">🎯 {room.room_code}</span>
                    <span className={`room-status status-${room.status}`}>
                      {room.status === 'waiting' ? '等待中' : room.status === 'playing' ? '进行中' : '已结束'}
                    </span>
                  </div>
                  <div className="room-item-info">
                    <span>玩家: {room.player2_id ? '2/2' : '1/2'}</span>
                    <span>创建于: {new Date(room.created_at).toLocaleString('zh-CN')}</span>
                  </div>
                  <button 
                    className="enter-room-btn" 
                    onClick={() => enterRoom(room.id)}
                  >
                    {room.status === 'waiting' ? '进入房间' : '继续游戏'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 创建房间弹窗 */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">创建新房间</h2>
            <p className="modal-description">
              系统将自动生成一个6位房间码，<br />
              分享给好友让他们加入对局
            </p>
            <div className="modal-actions">
              <button 
                className="modal-btn cancel-btn" 
                onClick={() => setShowCreateModal(false)}
                disabled={loading}
              >
                取消
              </button>
              <button 
                className="modal-btn confirm-btn" 
                onClick={handleCreateRoom}
                disabled={loading}
              >
                {loading ? '创建中...' : '创建房间'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 加入房间弹窗 */}
      {showJoinModal && (
        <div className="modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">加入房间</h2>
            <p className="modal-description">
              请输入好友分享的6位房间码
            </p>
            <input
              type="text"
              className="room-code-input"
              placeholder="输入房间码（如：ABC123）"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={6}
              autoFocus
            />
            <div className="modal-actions">
              <button 
                className="modal-btn cancel-btn" 
                onClick={() => setShowJoinModal(false)}
                disabled={loading}
              >
                取消
              </button>
              <button 
                className="modal-btn confirm-btn" 
                onClick={handleJoinRoom}
                disabled={loading}
              >
                {loading ? '加入中...' : '加入房间'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RoomList
