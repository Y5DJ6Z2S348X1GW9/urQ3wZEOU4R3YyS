import { supabase } from './supabase'

// Supabase 请求包装器，带重试逻辑
export const supabaseWithRetry = {
  async signUp(email, password, options, retries = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        const result = await supabase.auth.signUp({
          email,
          password,
          options
        })
        
        if (result.error) {
          // 如果是 429 错误且还有重试次数，等待后重试
          if (result.error.message.includes('429') && i < retries - 1) {
            const waitTime = Math.pow(2, i) * 2000 // 指数退避：2s, 4s, 8s
            console.log(`请求失败，${waitTime/1000}秒后重试...`)
            await new Promise(resolve => setTimeout(resolve, waitTime))
            continue
          }
          throw result.error
        }
        
        return result
      } catch (error) {
        if (i === retries - 1) throw error
        
        // 最后一次重试失败
        const waitTime = Math.pow(2, i) * 2000
        await new Promise(resolve => setTimeout(resolve, waitTime))
      }
    }
  },

  async signIn(email, password, retries = 2) {
    for (let i = 0; i < retries; i++) {
      try {
        const result = await supabase.auth.signInWithPassword({
          email,
          password
        })
        
        if (result.error) {
          if (result.error.message.includes('429') && i < retries - 1) {
            const waitTime = 2000
            await new Promise(resolve => setTimeout(resolve, waitTime))
            continue
          }
          throw result.error
        }
        
        return result
      } catch (error) {
        if (i === retries - 1) throw error
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
    }
  },

  async insertUser(userData, retries = 2) {
    for (let i = 0; i < retries; i++) {
      try {
        const result = await supabase
          .from('users')
          .insert([userData])
        
        if (result.error && result.error.code !== '23505') {
          if (i < retries - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000))
            continue
          }
          throw result.error
        }
        
        return result
      } catch (error) {
        if (i === retries - 1) throw error
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
  }
}

