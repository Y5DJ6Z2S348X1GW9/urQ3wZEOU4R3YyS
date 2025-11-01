// 请求速率限制器
class RateLimiter {
  constructor(maxRequests = 5, windowMs = 60000) {
    this.maxRequests = maxRequests
    this.windowMs = windowMs
    this.requests = []
  }

  canMakeRequest() {
    const now = Date.now()
    
    // 移除过期的请求记录
    this.requests = this.requests.filter(
      timestamp => now - timestamp < this.windowMs
    )
    
    // 检查是否超过限制
    if (this.requests.length >= this.maxRequests) {
      const oldestRequest = this.requests[0]
      const waitTime = this.windowMs - (now - oldestRequest)
      return {
        allowed: false,
        waitTime: Math.ceil(waitTime / 1000) // 转换为秒
      }
    }
    
    // 记录新请求
    this.requests.push(now)
    
    return {
      allowed: true,
      remaining: this.maxRequests - this.requests.length
    }
  }

  reset() {
    this.requests = []
  }

  getRemainingRequests() {
    const now = Date.now()
    this.requests = this.requests.filter(
      timestamp => now - timestamp < this.windowMs
    )
    return this.maxRequests - this.requests.length
  }
}

// 导出单例
export const authRateLimiter = new RateLimiter(5, 60000) // 每分钟最多 5 次
export const apiRateLimiter = new RateLimiter(30, 60000) // 每分钟最多 30 次

export default RateLimiter

