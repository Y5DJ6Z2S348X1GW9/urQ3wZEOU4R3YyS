import React, { useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import './Auth.css'

function Auth() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const lastRequestTime = useRef(0)
  const requestCount = useRef(0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // 防止重复提交
    if (loading) return
    
    // 请求频率限制（防止 429 错误）
    const now = Date.now()
    const timeSinceLastRequest = now - lastRequestTime.current
    
    if (timeSinceLastRequest < 2000) {
      setMessage({ 
        type: 'error', 
        text: '请求太频繁，请等待 2 秒后再试' 
      })
      return
    }
    
    // 限制每分钟最多 5 次请求
    if (requestCount.current >= 5) {
      const resetTime = 60 - Math.floor(timeSinceLastRequest / 1000)
      if (resetTime > 0) {
        setMessage({ 
          type: 'error', 
          text: `请求次数过多，请 ${resetTime} 秒后再试` 
        })
        return
      } else {
        requestCount.current = 0
      }
    }
    
    setLoading(true)
    setMessage({ type: '', text: '' })
    lastRequestTime.current = now
    requestCount.current += 1

    try {
      if (isLogin) {
        // 登录
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error
        setMessage({ type: 'success', text: '登录成功！' })
      } else {
        // 注册
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: username,
            }
          }
        })

        if (authError) throw authError

        // 在 users 表中创建用户记录
        if (authData.user) {
          // 等待 1 秒避免数据库竞态
          await new Promise(resolve => setTimeout(resolve, 1000))
          
          try {
            const { error: insertError } = await supabase
              .from('users')
              .insert([
                {
                  id: authData.user.id,
                  email: email,
                  username: username,
                }
              ])

            if (insertError) {
              console.error('插入用户记录错误:', insertError)
              
              // 42501 是 RLS 策略错误
              if (insertError.code === '42501') {
                console.error('🔴 RLS 策略错误！')
                console.error('📝 请在 Supabase SQL 编辑器中运行以下命令:')
                console.error('ALTER TABLE users DISABLE ROW LEVEL SECURITY;')
                throw new Error('数据库权限配置错误，请查看控制台说明')
              }
              
              // 23505 是唯一约束冲突，可以忽略（用户已存在）
              if (insertError.code === '23505') {
                console.log('✓ 用户记录已存在（跳过）')
              } else {
                throw insertError
              }
            } else {
              console.log('✓ 用户记录创建成功')
            }
          } catch (insertError) {
            // 如果是预期的错误，忽略它
            if (insertError.code === '23505') {
              console.log('用户记录已存在，继续...')
            } else {
              throw insertError
            }
          }
        }

        setMessage({ type: 'success', text: '注册成功！请登录。' })
        setTimeout(() => {
          setIsLogin(true)
          setPassword('')
        }, 1500)
      }
    } catch (error) {
      console.error('认证错误:', error)
      
      // 友好的错误消息
      let errorMessage = error.message
      
      if (error.message.includes('429')) {
        errorMessage = '请求太频繁，请稍后再试（约 1-2 分钟）'
      } else if (error.message.includes('数据库权限配置错误')) {
        errorMessage = '⚠️ 数据库未配置！请在 Supabase SQL 编辑器运行：ALTER TABLE users DISABLE ROW LEVEL SECURITY;'
      } else if (error.message.includes('row-level security') || error.code === '42501') {
        errorMessage = '⚠️ 请在 Supabase 运行 SIMPLE_FIX.sql 文件'
      } else if (error.message.includes('Invalid login credentials')) {
        errorMessage = '邮箱或密码错误'
      } else if (error.message.includes('User already registered')) {
        errorMessage = '该邮箱已注册，请直接登录'
        setTimeout(() => setIsLogin(true), 2000)
      } else if (error.message.includes('Password should be at least')) {
        errorMessage = '密码至少需要 6 个字符'
      } else if (error.message.includes('Unable to validate email')) {
        errorMessage = '邮箱格式不正确'
      } else if (error.message.includes('Email rate limit exceeded')) {
        errorMessage = '邮件发送次数过多，请稍后再试'
      } else if (error.message.includes('Email not confirmed')) {
        errorMessage = '⚠️ 需要关闭邮箱验证！请在 Supabase 设置中禁用邮箱确认'
      }
      
      setMessage({ type: 'error', text: errorMessage })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1 className="auth-title">中国象棋对战</h1>
        <div className="auth-tabs">
          <button
            className={`auth-tab ${isLogin ? 'active' : ''}`}
            onClick={() => setIsLogin(true)}
          >
            登录
          </button>
          <button
            className={`auth-tab ${!isLogin ? 'active' : ''}`}
            onClick={() => setIsLogin(false)}
          >
            注册
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <div className="form-group">
              <label htmlFor="username">用户名</label>
              <input
                id="username"
                type="text"
                placeholder="请输入用户名"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required={!isLogin}
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">邮箱</label>
            <input
              id="email"
              type="email"
              placeholder="请输入邮箱"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">密码</label>
            <input
              id="password"
              type="password"
              placeholder="请输入密码（至少6位）"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          {message.text && (
            <div className={`message ${message.type}`}>
              {message.text}
            </div>
          )}

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? (
              <span className="button-loading">
                <span className="spinner"></span>
                {isLogin ? '登录中...' : '注册中...'}
              </span>
            ) : (
              isLogin ? '登录' : '注册'
            )}
          </button>
          
          {!isLogin && (
            <div className="auth-hint">
              <small>💡 提示：注册后需要等待 1-2 秒才能登录</small>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}

export default Auth

