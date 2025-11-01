// 生成6位随机房间码
export const generateRoomCode = () => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += characters.charAt(Math.floor(Math.random() * characters.length))
  }
  return code
}

// 验证房间码格式
export const validateRoomCode = (code) => {
  return /^[A-Z0-9]{6}$/.test(code)
}

