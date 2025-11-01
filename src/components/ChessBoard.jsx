import React from 'react'
import './ChessBoard.css'

function ChessBoard({ board, selectedSquare, validMoves = [], onSquareClick, currentPlayer, isMyTurn }) {
  const renderPiece = (piece, row, col) => {
    if (!piece) return null
    
    const isSelected = selectedSquare && selectedSquare[0] === row && selectedSquare[1] === col
    
    return (
      <div 
        className={`chess-piece ${piece.color} ${isSelected ? 'selected' : ''} ${!isMyTurn ? 'disabled' : ''}`}
        onClick={() => isMyTurn && onSquareClick(row, col)}
      >
        {piece.chinese}
      </div>
    )
  }
  
  return (
    <div className="chess-board-container">
      <div className="board-border">
        <div className="chess-board">
          {/* 绘制横线 */}
          {[...Array(10)].map((_, i) => (
            <div key={`h-${i}`} className={`line horizontal h-${i}`} />
          ))}
          
          {/* 绘制竖线 */}
          {[...Array(9)].map((_, i) => {
            // 边线（0和8列）贯通，中间竖线断开
            if (i === 0 || i === 8) {
              return (
                <div key={`v-${i}`} className={`line vertical v-${i} full`} />
              )
            } else {
              return (
                <React.Fragment key={`v-${i}`}>
                  <div className={`line vertical v-${i} top`} />
                  <div className={`line vertical v-${i} bottom`} />
                </React.Fragment>
              )
            }
          })}
          
          {/* 九宫格斜线（虚线） - 上方（黑方） */}
          <div className="diagonal diagonal-dashed palace-top-left" />
          <div className="diagonal diagonal-dashed palace-top-right" />
          
          {/* 九宫格斜线（虚线） - 下方（红方） */}
          <div className="diagonal diagonal-dashed palace-bottom-left" />
          <div className="diagonal diagonal-dashed palace-bottom-right" />
          
          {/* 楚河汉界 */}
          <div className="river">
            <span className="river-text left">楚河</span>
            <span className="river-text right">汉界</span>
          </div>
          
          {/* 渲染交叉点和棋子 */}
          {board.map((row, rowIndex) => (
            row.map((piece, colIndex) => {
              const isSelected = selectedSquare && selectedSquare[0] === rowIndex && selectedSquare[1] === colIndex
              const isValidMove = validMoves.some(([r, c]) => r === rowIndex && c === colIndex)
              
              // 是否显示标记点（炮和兵的位置）
              const showCannonMarker = (rowIndex === 2 || rowIndex === 7) && (colIndex === 1 || colIndex === 7)
              const showPawnMarker = (rowIndex === 3 || rowIndex === 6) && (colIndex === 0 || colIndex === 2 || colIndex === 4 || colIndex === 6 || colIndex === 8)
              
              return (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  className={`intersection ${isSelected ? 'selected' : ''} ${isValidMove ? 'valid-move' : ''}`}
                  style={{
                    left: `${colIndex * 70 + 35}px`,
                    top: `${rowIndex * 70 + 35}px`
                  }}
                  onClick={() => isMyTurn && onSquareClick(rowIndex, colIndex)}
                >
                  {/* 可走位置标记 */}
                  {isValidMove && (
                    <div className={`move-indicator ${piece ? 'capture' : 'empty'}`} />
                  )}
                  
                  {/* 角标记（四个L形） */}
                  {(showCannonMarker || showPawnMarker) && (
                    <div className="corner-markers">
                      <div className="corner top-left" />
                      <div className="corner top-right" />
                      <div className="corner bottom-left" />
                      <div className="corner bottom-right" />
                    </div>
                  )}
                  
                  {/* 棋子 */}
                  {renderPiece(piece, rowIndex, colIndex)}
                </div>
              )
            })
          ))}
        </div>
      </div>
    </div>
  )
}

export default ChessBoard
