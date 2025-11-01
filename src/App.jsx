import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Auth from './pages/Auth'
import RoomList from './pages/RoomList'
import Game from './pages/Game'
import './App.css'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  // 隐藏 React Router 的未来标志警告
  useEffect(() => {
    const originalWarn = console.warn
    console.warn = (...args) => {
      if (
        typeof args[0] === 'string' && 
        (args[0].includes('React Router Future Flag') || 
         args[0].includes('React DevTools'))
      ) {
        return
      }
      originalWarn.apply(console, args)
    }
    return () => {
      console.warn = originalWarn
    }
  }, [])

  useEffect(() => {
    // 获取当前会话
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    // 监听认证状态变化
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>加载中...</p>
      </div>
    )
  }

  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={session ? <Navigate to="/rooms" /> : <Auth />}
        />
        <Route
          path="/rooms"
          element={session ? <RoomList session={session} /> : <Navigate to="/" />}
        />
        <Route
          path="/game/:roomId"
          element={session ? <Game session={session} /> : <Navigate to="/" />}
        />
      </Routes>
    </Router>
  )
}

export default App

