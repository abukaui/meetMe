import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'
import useAuth from '../../../hooks/useAuth'
import notificationService from '../services/notificationService'

const POLL_INTERVAL_MS = 30000

const NotificationsContext = createContext({
  unreadCount: 0,
  setUnreadCount: () => {},
  refreshUnreadCount: async () => {},
})

export function NotificationsProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)
  const appStateRef = useRef(AppState.currentState)
  const intervalRef = useRef(null)

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0)
      return
    }
    try {
      const count = await notificationService.getUnreadCount()
      setUnreadCount(Math.max(0, count))
    } catch {
      // Keep the previous badge count on transient polling failures.
    }
  }, [isAuthenticated])

  useEffect(() => {
    const clearPolling = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    const startPolling = () => {
      clearPolling()
      if (!isAuthenticated) return
      intervalRef.current = setInterval(() => {
        if (appStateRef.current === 'active') {
          refreshUnreadCount()
        }
      }, POLL_INTERVAL_MS)
    }

    if (!isAuthenticated) {
      setUnreadCount(0)
      clearPolling()
      return undefined
    }

    refreshUnreadCount()
    if (appStateRef.current === 'active') {
      startPolling()
    }

    const subscription = AppState.addEventListener('change', (nextState) => {
      const wasBackground = appStateRef.current !== 'active'
      appStateRef.current = nextState

      if (nextState === 'active') {
        if (wasBackground) {
          refreshUnreadCount()
        }
        startPolling()
      } else {
        clearPolling()
      }
    })

    return () => {
      clearPolling()
      subscription.remove()
    }
  }, [isAuthenticated, refreshUnreadCount])

  const value = useMemo(
    () => ({
      unreadCount,
      setUnreadCount,
      refreshUnreadCount,
    }),
    [unreadCount, refreshUnreadCount]
  )

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  )
}

export function useNotifications() {
  return useContext(NotificationsContext)
}
