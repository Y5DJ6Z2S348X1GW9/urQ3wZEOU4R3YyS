import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { subscribeToGameMoves, publishMove } from '../lib/ably'
import ChessBoard from '../components/ChessBoard'
import GameControls from '../components/GameControls'
import ChatPanel from '../components/ChatPanel'
import Timer from '../components/Timer'
import { initializeBoard, isValidMove, isInCheck, isCheckmate } from '../utils/chessLogic'
import { soundManager } from '../utils/soundEffects'
import './Game.css'

function Game({ session }) {
  const { roomId } = useParams()
  const navigate = useNavigate()
  
  const [room, setRoom] = useState(null)
  const [board, setBoard] = useState(initializeBoard())
  const [selectedSquare, setSelectedSquare] = useState(null)
  const [currentPlayer, setCurrentPlayer] = useState('red')
  const [gameState, setGameState] = useState(null)
  const [myColor, setMyColor] = useState(null)
  const [players, setPlayers] = useState({ red: null, black: null })
  const [message, setMessage] = useState({ type: '', text: '' })
  const [moveHistory, setMoveHistory] = useState([])
  const [isGameOver, setIsGameOver] = useState(false)
  const [winner, setWinner] = useState(null)
  const [channel, setChannel] = useState(null)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [showUndoRequest, setShowUndoRequest] = useState(false)
  const [undoRequester, setUndoRequester] = useState(null)
  const [validMoves, setValidMoves] = useState([])

  useEffect(() => {
    fetchRoom()
    
    return () => {
      if (channel) {
        channel.unsubscribe()
      }
    }
  }, [roomId])

  useEffect(() => {
    if (room && room.status === 'playing' && !channel) {
      initializeGame()
    }
  }, [room])

  const fetchRoom = async () => {
    try {
      const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .single()

      if (error) throw error
      
      setRoom(data)
      
      // 确定玩家颜色
      if (data.player1_id === session.user.id) {
        setMyColor('red')
      } else if (data.player2_id === session.user.id) {
        setMyColor('black')
      }

      // 获取玩家信息
      await fetchPlayers(data)

      // 如果游戏已开始，加载游戏状态
      if (data.status === 'playing') {
        await loadGameState(data.id)
      }

    } catch (error) {
      console.error('获取房间信息失败:', error)
      setMessage({ type: 'error', text: '房间不存在' })
    }
  }

  const fetchPlayers = async (roomData) => {
    try {
      const playerIds = [roomData.player1_id, roomData.player2_id].filter(Boolean)
      
      const { data, error } = await supabase
        .from('users')
        .select('id, username, email')
        .in('id', playerIds)

      if (error) throw error

      const playerMap = {}
      data.forEach(player => {
        if (player.id === roomData.player1_id) {
          playerMap.red = player
        } else if (player.id === roomData.player2_id) {
          playerMap.black = player
        }
      })

      setPlayers(playerMap)
    } catch (error) {
      console.error('获取玩家信息失败:', error)
    }
  }

  const initializeGame = async () => {
    try {
      // 检查是否已有游戏状态
      const { data: existingState } = await supabase
        .from('game_states')
        .select('*')
        .eq('room_id', roomId)
        .maybeSingle()

      if (!existingState) {
        // 创建新游戏状态
        const initialBoard = initializeBoard()
        const { data, error } = await supabase
          .from('game_states')
          .insert([
            {
              room_id: roomId,
              board_state: initialBoard,
              current_player: 'red',
              move_history: []
            }
          ])
          .select()
          .single()

        if (error) throw error
        setGameState(data)
        setBoard(initialBoard)
        setCurrentPlayer('red')
        setMoveHistory([])
      } else {
        setGameState(existingState)
        setBoard(existingState.board_state)
        setCurrentPlayer(existingState.current_player)
        setMoveHistory(existingState.move_history || [])
      }

      // 订阅 Ably 实时通信
      const ablyChannel = subscribeToGameMoves(roomId, {
        onMove: (data) => {
          console.log('收到移动:', data.data)
          handleOpponentMove(data.data)
        },
        onGameOver: (data) => {
          console.log('游戏结束:', data.data)
          handleGameOver(data.data)
        }
      })

      setChannel(ablyChannel)

    } catch (error) {
      console.error('初始化游戏失败:', error)
      setMessage({ type: 'error', text: '初始化游戏失败' })
    }
  }

  const loadGameState = async (roomId) => {
    try {
      const { data, error } = await supabase
        .from('game_states')
        .select('*')
        .eq('room_id', roomId)
        .maybeSingle()

      if (error) throw error

      if (data) {
        setGameState(data)
        setBoard(data.board_state)
        setCurrentPlayer(data.current_player)
        setMoveHistory(data.move_history || [])
      }
    } catch (error) {
      console.error('加载游戏状态失败:', error)
    }
  }

  const calculateValidMoves = (fromRow, fromCol) => {
    const moves = []
    const piece = board[fromRow][fromCol]
    if (!piece) return moves

    // 遍历整个棋盘，检查每个位置是否是合法移动
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 9; col++) {
        if (isValidMove(board, [fromRow, fromCol], [row, col], piece)) {
          // 检查移动后是否会导致己方被将军
          const testBoard = JSON.parse(JSON.stringify(board))
          testBoard[row][col] = testBoard[fromRow][fromCol]
          testBoard[fromRow][fromCol] = null
          
          if (!isInCheck(testBoard, myColor)) {
            moves.push([row, col])
          }
        }
      }
    }
    return moves
  }

  const handleSquareClick = (row, col) => {
    if (isGameOver) return
    if (currentPlayer !== myColor) return

    const piece = board[row][col]

    if (selectedSquare) {
      const [fromRow, fromCol] = selectedSquare
      const selectedPiece = board[fromRow][fromCol]

      // 点击同一个格子，取消选择
      if (fromRow === row && fromCol === col) {
        setSelectedSquare(null)
        setValidMoves([])
        return
      }

      // 尝试移动
      if (selectedPiece && isValidMove(board, selectedSquare, [row, col], selectedPiece)) {
        makeMove(selectedSquare, [row, col])
      } else if (piece && piece.color === myColor) {
        // 选择新棋子
        setSelectedSquare([row, col])
        setValidMoves(calculateValidMoves(row, col))
      } else {
        setSelectedSquare(null)
        setValidMoves([])
      }
    } else {
      // 选择棋子
      if (piece && piece.color === myColor) {
        setSelectedSquare([row, col])
        setValidMoves(calculateValidMoves(row, col))
      }
    }
  }

  const makeMove = async (from, to) => {
    const [fromRow, fromCol] = from
    const [toRow, toCol] = to
    
    const newBoard = JSON.parse(JSON.stringify(board))
    const movedPiece = newBoard[fromRow][fromCol]
    const capturedPiece = newBoard[toRow][toCol]
    
    newBoard[toRow][toCol] = movedPiece
    newBoard[fromRow][fromCol] = null

    // 检查移动后是否会导致己方被将军
    if (isInCheck(newBoard, myColor)) {
      setMessage({ type: 'error', text: '此移动会导致己方被将军！' })
      setSelectedSquare(null)
      return
    }

    // 更新棋盘
    setBoard(newBoard)
    setSelectedSquare(null)
    setValidMoves([])

    const nextPlayer = currentPlayer === 'red' ? 'black' : 'red'
    setCurrentPlayer(nextPlayer)

    // 播放音效
    if (capturedPiece) {
      soundManager.playCapture()
    } else {
      soundManager.playMove()
    }

    // 记录移动
    const move = {
      from,
      to,
      piece: movedPiece.type,
      captured: capturedPiece ? capturedPiece.type : null,
      player: myColor,
      timestamp: new Date().toISOString()
    }

    const newMoveHistory = [...moveHistory, move]
    setMoveHistory(newMoveHistory)

    // 检查对方是否被将军或将死
    const opponentColor = myColor === 'red' ? 'black' : 'red'
    const inCheck = isInCheck(newBoard, opponentColor)
    const checkmate = isCheckmate(newBoard, opponentColor)

    if (checkmate) {
      // 游戏结束
      soundManager.playGameOver()
      await handleVictory(myColor, newBoard, newMoveHistory)
      return
    } else if (inCheck) {
      soundManager.playCheck()
      setMessage({ type: 'info', text: '将军！' })
    }

    // 保存游戏状态到数据库
    try {
      await supabase
        .from('game_states')
        .update({
          board_state: newBoard,
          current_player: nextPlayer,
          move_history: newMoveHistory,
          updated_at: new Date().toISOString()
        })
        .eq('room_id', roomId)

      // 记录移动到 moves 表
      await supabase
        .from('moves')
        .insert([
          {
            room_id: roomId,
            player_id: session.user.id,
            from_position: `${from[0]},${from[1]}`,
            to_position: `${to[0]},${to[1]}`,
            piece: movedPiece.type,
            captured_piece: capturedPiece ? capturedPiece.type : null
          }
        ])

      // 通过 Ably 发送移动到对方
      await publishMove(roomId, {
        board: newBoard,
        from,
        to,
        currentPlayer: nextPlayer,
        moveHistory: newMoveHistory,
        inCheck,
        checkmate
      })

    } catch (error) {
      console.error('保存游戏状态失败:', error)
    }
  }

  const handleOpponentMove = (data) => {
    setBoard(data.board)
    setCurrentPlayer(data.currentPlayer)
    setMoveHistory(data.moveHistory)

    // 播放通知音效
    soundManager.playNotification()

    if (data.checkmate) {
      soundManager.playGameOver()
      handleGameOver({ winner: data.currentPlayer === 'red' ? 'black' : 'red' })
    } else if (data.inCheck) {
      soundManager.playCheck()
      setMessage({ type: 'warning', text: '你被将军了！' })
    }
  }

  const handleVictory = async (winnerColor, finalBoard, finalHistory) => {
    setIsGameOver(true)
    setWinner(winnerColor)

    try {
      await supabase
        .from('rooms')
        .update({
          status: 'finished',
          finished_at: new Date().toISOString()
        })
        .eq('id', roomId)

      await supabase
        .from('game_states')
        .update({
          board_state: finalBoard,
          move_history: finalHistory,
          updated_at: new Date().toISOString()
        })
        .eq('room_id', roomId)

      // 通过 Ably 通知对方
      if (channel) {
        await channel.publish('game-over', { winner: winnerColor })
      }

    } catch (error) {
      console.error('更新游戏结束状态失败:', error)
    }
  }

  const handleGameOver = (data) => {
    setIsGameOver(true)
    setWinner(data.winner)
  }

  const handleBackToRooms = () => {
    navigate('/rooms')
  }

  const handleRematch = async () => {
    // 重置游戏状态
    const initialBoard = initializeBoard()
    setBoard(initialBoard)
    setCurrentPlayer('red')
    setMoveHistory([])
    setIsGameOver(false)
    setWinner(null)
    setSelectedSquare(null)
    setMessage({ type: '', text: '' })

    try {
      await supabase
        .from('rooms')
        .update({
          status: 'playing',
          started_at: new Date().toISOString()
        })
        .eq('id', roomId)

      await supabase
        .from('game_states')
        .update({
          board_state: initialBoard,
          current_player: 'red',
          move_history: [],
          updated_at: new Date().toISOString()
        })
        .eq('room_id', roomId)

    } catch (error) {
      console.error('重新开始游戏失败:', error)
    }
  }

  const handleSurrender = async () => {
    const opponentColor = myColor === 'red' ? 'black' : 'red'
    await handleVictory(opponentColor, board, moveHistory)
  }

  const getGameData = () => {
    return {
      roomId,
      players,
      winner,
      moveHistory,
      startedAt: room?.started_at,
      finishedAt: room?.finished_at,
      duration: room?.started_at && room?.finished_at 
        ? new Date(room.finished_at).getTime() - new Date(room.started_at).getTime()
        : 0
    }
  }

  const toggleSound = () => {
    const enabled = soundManager.toggle()
    setSoundEnabled(enabled)
    if (enabled) {
      soundManager.playNotification()
    }
  }

  const requestUndo = async () => {
    if (moveHistory.length === 0) {
      setMessage({ type: 'error', text: '没有可以悔棋的步数！' })
      return
    }

    try {
      // 通过 Ably 发送悔棋请求
      await channel.publish('undo-request', {
        from: myColor,
        username: myColor === 'red' ? players.red?.username : players.black?.username
      })
      setMessage({ type: 'info', text: '已发送悔棋请求，等待对方同意...' })
    } catch (error) {
      console.error('发送悔棋请求失败:', error)
    }
  }

  const handleUndoRequest = (data) => {
    setUndoRequester(data.data.from)
    setShowUndoRequest(true)
  }

  const acceptUndo = async () => {
    if (moveHistory.length === 0) return

    const newMoveHistory = moveHistory.slice(0, -1)
    const newBoard = JSON.parse(JSON.stringify(board))
    
    // 简单回退，实际应该重建棋盘状态
    // 这里为了演示，只是回退历史记录
    setMoveHistory(newMoveHistory)
    setShowUndoRequest(false)
    setUndoRequester(null)
    
    // 切换回合
    const prevPlayer = currentPlayer === 'red' ? 'black' : 'red'
    setCurrentPlayer(prevPlayer)

    try {
      await supabase
        .from('game_states')
        .update({
          move_history: newMoveHistory,
          current_player: prevPlayer,
          updated_at: new Date().toISOString()
        })
        .eq('room_id', roomId)

      // 通知对方
      await channel.publish('undo-accepted', {
        moveHistory: newMoveHistory,
        currentPlayer: prevPlayer
      })

      setMessage({ type: 'success', text: '已同意悔棋' })
    } catch (error) {
      console.error('悔棋失败:', error)
    }
  }

  const declineUndo = async () => {
    setShowUndoRequest(false)
    setUndoRequester(null)

    try {
      await channel.publish('undo-declined', {})
      setMessage({ type: 'info', text: '已拒绝悔棋请求' })
    } catch (error) {
      console.error('拒绝悔棋失败:', error)
    }
  }

  const handleTimeout = async () => {
    const opponentColor = myColor === 'red' ? 'black' : 'red'
    setMessage({ type: 'error', text: '时间到！你输了！' })
    await handleVictory(opponentColor, board, moveHistory)
  }

  // 订阅悔棋事件
  useEffect(() => {
    if (channel) {
      channel.subscribe('undo-request', handleUndoRequest)
      channel.subscribe('undo-accepted', (data) => {
        setMoveHistory(data.data.moveHistory)
        setCurrentPlayer(data.data.currentPlayer)
        setMessage({ type: 'success', text: '对方同意了悔棋' })
      })
      channel.subscribe('undo-declined', () => {
        setMessage({ type: 'error', text: '对方拒绝了悔棋请求' })
      })
    }
  }, [channel])

  if (!room) {
    return (
      <div className="game-loading">
        <div className="loading-spinner"></div>
        <p>加载中...</p>
      </div>
    )
  }

  if (room.status === 'waiting') {
    return (
      <div className="game-waiting">
        <div className="waiting-card">
          <h2>等待对手加入</h2>
          <div className="room-code-display">
            <span className="code-label">房间码</span>
            <span className="code-value">{room.room_code}</span>
          </div>
          <p className="waiting-text">分享此房间码给好友，让他们加入对局</p>
          <button onClick={handleBackToRooms} className="back-btn">
            返回大厅
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="game-container">
      <div className="game-header">
        <button onClick={handleBackToRooms} className="back-button">
          ← 返回大厅
        </button>
        <div className="game-info">
          <span className="room-code-badge">房间: {room.room_code}</span>
          <Timer 
            isMyTurn={currentPlayer === myColor && !isGameOver}
            gameStarted={room.status === 'playing'}
            onTimeout={handleTimeout}
          />
          <span className={`turn-indicator ${currentPlayer === myColor ? 'my-turn' : ''}`}>
            {currentPlayer === myColor ? '你的回合' : '对手回合'}
          </span>
        </div>
        <div className="game-header-controls">
          <button 
            className="icon-btn sound-btn" 
            onClick={toggleSound}
            title={soundEnabled ? '关闭音效' : '开启音效'}
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>
          {!isGameOver && (
            <>
              <button 
                className="icon-btn undo-btn" 
                onClick={requestUndo}
                title="请求悔棋"
              >
                ↩️
              </button>
              <GameControls
                roomId={roomId}
                board={board}
                moveHistory={moveHistory}
                gameData={getGameData()}
                onSurrender={handleSurrender}
              />
            </>
          )}
        </div>
      </div>

      <div className="game-main">
        <div className="player-panel opponent-panel">
          <div className={`player-card ${currentPlayer !== myColor ? 'active' : ''}`}>
            <div className="player-avatar black">
              {myColor === 'red' ? '黑' : '红'}
            </div>
            <div className="player-info">
              <h3>{myColor === 'red' ? players.black?.username : players.red?.username}</h3>
              <p>{myColor === 'red' ? '黑方' : '红方'}</p>
            </div>
          </div>
        </div>

        <div className="board-section">
          {message.text && (
            <div className={`game-message ${message.type}`}>
              {message.text}
            </div>
          )}

          <ChessBoard
            board={board}
            selectedSquare={selectedSquare}
            validMoves={validMoves}
            onSquareClick={handleSquareClick}
            currentPlayer={currentPlayer}
            isMyTurn={currentPlayer === myColor && !isGameOver}
          />

          {isGameOver && (
            <div className="game-over-modal">
              <div className="game-over-content">
                <h2 className="game-over-title">游戏结束</h2>
                <div className={`winner-badge ${winner}`}>
                  {winner === myColor ? '🎉 你赢了！' : '😔 你输了'}
                </div>
                <p className="winner-text">
                  {winner === 'red' ? '红方' : '黑方'}获胜
                </p>
                <div className="game-over-actions">
                  <button onClick={handleRematch} className="rematch-btn">
                    再来一局
                  </button>
                  <button onClick={handleBackToRooms} className="lobby-btn">
                    返回大厅
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="player-panel my-panel">
          <div className={`player-card ${currentPlayer === myColor ? 'active' : ''}`}>
            <div className={`player-avatar ${myColor}`}>
              {myColor === 'red' ? '红' : '黑'}
            </div>
            <div className="player-info">
              <h3>{myColor === 'red' ? players.red?.username : players.black?.username}</h3>
              <p>{myColor === 'red' ? '红方' : '黑方'}</p>
            </div>
          </div>

          <div className="move-history">
            <h4>移动历史</h4>
            <div className="history-list">
              {moveHistory.map((move, index) => (
                <div key={index} className="history-item">
                  <span className="move-number">{index + 1}.</span>
                  <span className={`move-player ${move.player}`}>
                    {move.player === 'red' ? '红' : '黑'}
                  </span>
                  <span className="move-detail">
                    {move.piece} 
                    {move.captured && ` 吃 ${move.captured}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 悔棋请求弹窗 */}
      {showUndoRequest && (
        <div className="modal-overlay">
          <div className="modal-content undo-modal">
            <h2 className="modal-title">悔棋请求</h2>
            <p className="modal-description">
              {undoRequester === 'red' ? '红方' : '黑方'}请求悔棋，是否同意？
            </p>
            <div className="modal-actions">
              <button className="modal-btn cancel-btn" onClick={declineUndo}>
                拒绝
              </button>
              <button className="modal-btn confirm-btn" onClick={acceptUndo}>
                同意
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 聊天面板 */}
      {room && room.status === 'playing' && (
        <ChatPanel
          roomId={roomId}
          userId={session.user.id}
          username={myColor === 'red' ? players.red?.username : players.black?.username}
        />
      )}
    </div>
  )
}

export default Game
