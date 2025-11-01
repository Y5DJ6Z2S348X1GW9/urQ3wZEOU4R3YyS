// 中国象棋游戏逻辑

// 初始化棋盘
export const initializeBoard = () => {
  const board = Array(10).fill(null).map(() => Array(9).fill(null))
  
  // 红方（下方）
  board[9][0] = { type: 'rook', color: 'red', chinese: '车' }
  board[9][1] = { type: 'horse', color: 'red', chinese: '马' }
  board[9][2] = { type: 'elephant', color: 'red', chinese: '相' }
  board[9][3] = { type: 'advisor', color: 'red', chinese: '仕' }
  board[9][4] = { type: 'king', color: 'red', chinese: '帅' }
  board[9][5] = { type: 'advisor', color: 'red', chinese: '仕' }
  board[9][6] = { type: 'elephant', color: 'red', chinese: '相' }
  board[9][7] = { type: 'horse', color: 'red', chinese: '马' }
  board[9][8] = { type: 'rook', color: 'red', chinese: '车' }
  board[7][1] = { type: 'cannon', color: 'red', chinese: '炮' }
  board[7][7] = { type: 'cannon', color: 'red', chinese: '炮' }
  board[6][0] = { type: 'pawn', color: 'red', chinese: '兵' }
  board[6][2] = { type: 'pawn', color: 'red', chinese: '兵' }
  board[6][4] = { type: 'pawn', color: 'red', chinese: '兵' }
  board[6][6] = { type: 'pawn', color: 'red', chinese: '兵' }
  board[6][8] = { type: 'pawn', color: 'red', chinese: '兵' }
  
  // 黑方（上方）
  board[0][0] = { type: 'rook', color: 'black', chinese: '車' }
  board[0][1] = { type: 'horse', color: 'black', chinese: '馬' }
  board[0][2] = { type: 'elephant', color: 'black', chinese: '象' }
  board[0][3] = { type: 'advisor', color: 'black', chinese: '士' }
  board[0][4] = { type: 'king', color: 'black', chinese: '将' }
  board[0][5] = { type: 'advisor', color: 'black', chinese: '士' }
  board[0][6] = { type: 'elephant', color: 'black', chinese: '象' }
  board[0][7] = { type: 'horse', color: 'black', chinese: '馬' }
  board[0][8] = { type: 'rook', color: 'black', chinese: '車' }
  board[2][1] = { type: 'cannon', color: 'black', chinese: '砲' }
  board[2][7] = { type: 'cannon', color: 'black', chinese: '砲' }
  board[3][0] = { type: 'pawn', color: 'black', chinese: '卒' }
  board[3][2] = { type: 'pawn', color: 'black', chinese: '卒' }
  board[3][4] = { type: 'pawn', color: 'black', chinese: '卒' }
  board[3][6] = { type: 'pawn', color: 'black', chinese: '卒' }
  board[3][8] = { type: 'pawn', color: 'black', chinese: '卒' }
  
  return board
}

// 检查移动是否合法
export const isValidMove = (board, from, to, piece) => {
  const [fromRow, fromCol] = from
  const [toRow, toCol] = to
  
  // 不能移动到己方棋子位置
  const targetPiece = board[toRow][toCol]
  if (targetPiece && targetPiece.color === piece.color) {
    return false
  }
  
  switch (piece.type) {
    case 'king':
      return isValidKingMove(board, from, to, piece)
    case 'advisor':
      return isValidAdvisorMove(board, from, to, piece)
    case 'elephant':
      return isValidElephantMove(board, from, to, piece)
    case 'horse':
      return isValidHorseMove(board, from, to, piece)
    case 'rook':
      return isValidRookMove(board, from, to, piece)
    case 'cannon':
      return isValidCannonMove(board, from, to, piece)
    case 'pawn':
      return isValidPawnMove(board, from, to, piece)
    default:
      return false
  }
}

// 帅/将的移动规则
const isValidKingMove = (board, from, to, piece) => {
  const [fromRow, fromCol] = from
  const [toRow, toCol] = to
  
  // 只能在九宫内移动
  const isPalace = piece.color === 'red' 
    ? (toRow >= 7 && toRow <= 9 && toCol >= 3 && toCol <= 5)
    : (toRow >= 0 && toRow <= 2 && toCol >= 3 && toCol <= 5)
  
  if (!isPalace) return false
  
  // 只能走一步，横向或纵向
  const rowDiff = Math.abs(toRow - fromRow)
  const colDiff = Math.abs(toCol - fromCol)
  
  if ((rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1)) {
    // 检查是否会导致将帅对面
    const testBoard = JSON.parse(JSON.stringify(board))
    testBoard[toRow][toCol] = testBoard[fromRow][fromCol]
    testBoard[fromRow][fromCol] = null
    
    if (wouldKingsFaceEachOther(testBoard)) {
      return false
    }
    
    return true
  }
  
  return false
}

// 检查将帅是否对面
const wouldKingsFaceEachOther = (board) => {
  let redKingPos = null
  let blackKingPos = null
  
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 9; col++) {
      const piece = board[row][col]
      if (piece && piece.type === 'king') {
        if (piece.color === 'red') {
          redKingPos = [row, col]
        } else {
          blackKingPos = [row, col]
        }
      }
    }
  }
  
  if (!redKingPos || !blackKingPos) return false
  
  // 如果在同一列
  if (redKingPos[1] === blackKingPos[1]) {
    const col = redKingPos[1]
    const minRow = Math.min(redKingPos[0], blackKingPos[0])
    const maxRow = Math.max(redKingPos[0], blackKingPos[0])
    
    // 检查中间是否有棋子
    for (let row = minRow + 1; row < maxRow; row++) {
      if (board[row][col]) {
        return false
      }
    }
    
    return true
  }
  
  return false
}

// 士的移动规则
const isValidAdvisorMove = (board, from, to, piece) => {
  const [fromRow, fromCol] = from
  const [toRow, toCol] = to
  
  // 只能在九宫内斜走
  const isPalace = piece.color === 'red' 
    ? (toRow >= 7 && toRow <= 9 && toCol >= 3 && toCol <= 5)
    : (toRow >= 0 && toRow <= 2 && toCol >= 3 && toCol <= 5)
  
  if (!isPalace) return false
  
  // 只能斜走一步
  const rowDiff = Math.abs(toRow - fromRow)
  const colDiff = Math.abs(toCol - fromCol)
  
  return rowDiff === 1 && colDiff === 1
}

// 相/象的移动规则
const isValidElephantMove = (board, from, to, piece) => {
  const [fromRow, fromCol] = from
  const [toRow, toCol] = to
  
  // 不能过河
  const canCross = piece.color === 'red' ? toRow >= 5 : toRow <= 4
  if (!canCross) return false
  
  // 必须走田字
  const rowDiff = Math.abs(toRow - fromRow)
  const colDiff = Math.abs(toCol - fromCol)
  
  if (rowDiff !== 2 || colDiff !== 2) return false
  
  // 检查象眼是否被堵
  const eyeRow = (fromRow + toRow) / 2
  const eyeCol = (fromCol + toCol) / 2
  
  return !board[eyeRow][eyeCol]
}

// 马的移动规则
const isValidHorseMove = (board, from, to, piece) => {
  const [fromRow, fromCol] = from
  const [toRow, toCol] = to
  
  const rowDiff = Math.abs(toRow - fromRow)
  const colDiff = Math.abs(toCol - fromCol)
  
  // 必须走日字
  if (!((rowDiff === 2 && colDiff === 1) || (rowDiff === 1 && colDiff === 2))) {
    return false
  }
  
  // 检查马腿是否被堵
  let legRow, legCol
  if (rowDiff === 2) {
    legRow = fromRow + (toRow - fromRow) / 2
    legCol = fromCol
  } else {
    legRow = fromRow
    legCol = fromCol + (toCol - fromCol) / 2
  }
  
  return !board[legRow][legCol]
}

// 车的移动规则
const isValidRookMove = (board, from, to, piece) => {
  const [fromRow, fromCol] = from
  const [toRow, toCol] = to
  
  // 必须直线移动
  if (fromRow !== toRow && fromCol !== toCol) {
    return false
  }
  
  // 检查路径上是否有棋子
  if (fromRow === toRow) {
    const minCol = Math.min(fromCol, toCol)
    const maxCol = Math.max(fromCol, toCol)
    for (let col = minCol + 1; col < maxCol; col++) {
      if (board[fromRow][col]) return false
    }
  } else {
    const minRow = Math.min(fromRow, toRow)
    const maxRow = Math.max(fromRow, toRow)
    for (let row = minRow + 1; row < maxRow; row++) {
      if (board[row][fromCol]) return false
    }
  }
  
  return true
}

// 炮的移动规则
const isValidCannonMove = (board, from, to, piece) => {
  const [fromRow, fromCol] = from
  const [toRow, toCol] = to
  
  // 必须直线移动
  if (fromRow !== toRow && fromCol !== toCol) {
    return false
  }
  
  // 计算路径上的棋子数量
  let pieceCount = 0
  
  if (fromRow === toRow) {
    const minCol = Math.min(fromCol, toCol)
    const maxCol = Math.max(fromCol, toCol)
    for (let col = minCol + 1; col < maxCol; col++) {
      if (board[fromRow][col]) pieceCount++
    }
  } else {
    const minRow = Math.min(fromRow, toRow)
    const maxRow = Math.max(fromRow, toRow)
    for (let row = minRow + 1; row < maxRow; row++) {
      if (board[row][fromCol]) pieceCount++
    }
  }
  
  // 吃子时必须隔一个棋子，不吃子时路径必须为空
  const targetPiece = board[toRow][toCol]
  if (targetPiece) {
    return pieceCount === 1
  } else {
    return pieceCount === 0
  }
}

// 兵/卒的移动规则
const isValidPawnMove = (board, from, to, piece) => {
  const [fromRow, fromCol] = from
  const [toRow, toCol] = to
  
  const rowDiff = toRow - fromRow
  const colDiff = Math.abs(toCol - fromCol)
  
  // 只能向前或横向走一步
  if (Math.abs(rowDiff) + colDiff !== 1) {
    return false
  }
  
  if (piece.color === 'red') {
    // 红兵只能向上走
    if (rowDiff > 0) return false
    
    // 过河后才能横走
    if (fromRow > 4 && colDiff === 1) return false
  } else {
    // 黑卒只能向下走
    if (rowDiff < 0) return false
    
    // 过河后才能横走
    if (fromRow < 5 && colDiff === 1) return false
  }
  
  return true
}

// 检查是否将军
export const isInCheck = (board, color) => {
  // 找到己方的将/帅
  let kingPos = null
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 9; col++) {
      const piece = board[row][col]
      if (piece && piece.type === 'king' && piece.color === color) {
        kingPos = [row, col]
        break
      }
    }
    if (kingPos) break
  }
  
  if (!kingPos) return false
  
  // 检查敌方棋子是否能吃掉己方的将/帅
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 9; col++) {
      const piece = board[row][col]
      if (piece && piece.color !== color) {
        if (isValidMove(board, [row, col], kingPos, piece)) {
          return true
        }
      }
    }
  }
  
  return false
}

// 检查是否被将死
export const isCheckmate = (board, color) => {
  if (!isInCheck(board, color)) {
    return false
  }
  
  // 尝试所有可能的移动，看是否能解除将军
  for (let fromRow = 0; fromRow < 10; fromRow++) {
    for (let fromCol = 0; fromCol < 9; fromCol++) {
      const piece = board[fromRow][fromCol]
      if (!piece || piece.color !== color) continue
      
      for (let toRow = 0; toRow < 10; toRow++) {
        for (let toCol = 0; toCol < 9; toCol++) {
          if (isValidMove(board, [fromRow, fromCol], [toRow, toCol], piece)) {
            // 尝试这个移动
            const testBoard = JSON.parse(JSON.stringify(board))
            testBoard[toRow][toCol] = testBoard[fromRow][fromCol]
            testBoard[fromRow][fromCol] = null
            
            if (!isInCheck(testBoard, color)) {
              return false // 找到一个解除将军的移动
            }
          }
        }
      }
    }
  }
  
  return true // 无法解除将军，被将死
}

