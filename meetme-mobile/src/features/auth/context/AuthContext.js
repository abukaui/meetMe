import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import {
  setAuthToken,
  setUnauthorizedHandler,
} from '../../../services/apiClient'
import {
  getToken,
  removeToken,
  saveToken,
} from '../../../services/tokenStorage'
import { getErrorMessage } from '../../../utils/error'
import authService from '../services/authService'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [isRestoring, setIsRestoring] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [authError, setAuthError] = useState(null)

  const clearSessionState = useCallback(async (message = null) => {
    try {
      await removeToken()
    } finally {
      setAuthToken(null)
      setToken(null)
      setUser(null)
      if (message) {
        setAuthError(message)
      }
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSessionState('Your session expired. Please sign in again.')
    })

    return () => setUnauthorizedHandler(null)
  }, [clearSessionState])

  useEffect(() => {
    let isMounted = true

    const restoreSession = async () => {
      try {
        const storedToken = await getToken()
        if (!storedToken) {
          return
        }

        setAuthToken(storedToken)
        const currentUser = await authService.fetchCurrentUser({
          skipUnauthorizedHandler: true,
        })

        if (isMounted) {
          setToken(storedToken)
          setUser(currentUser)
        }
      } catch (error) {
        const status = error?.response?.status
        if (status === 401 || status === 403 || status === 404) {
          await clearSessionState(
            status === 401 ? 'Your session expired. Please sign in again.' : null
          )
        } else if (isMounted) {
          setAuthToken(null)
          setToken(null)
          setUser(null)
          setAuthError('Could not reach server to restore your session.')
        }
      } finally {
        if (isMounted) {
          setIsRestoring(false)
        }
      }
    }

    restoreSession()

    return () => {
      isMounted = false
    }
  }, [clearSessionState])

  const login = useCallback(async ({ email, password }) => {
    setIsSubmitting(true)
    setAuthError(null)

    try {
      const data = await authService.loginUser({
        email: email.trim(),
        password,
      })
      await saveToken(data.token)
      setAuthToken(data.token)
      setToken(data.token)
      setUser(data.user)
      return { ok: true }
    } catch (error) {
      const message = getErrorMessage(error, 'Failed to sign in.')
      setAuthError(message)
      return { ok: false, message }
    } finally {
      setIsSubmitting(false)
    }
  }, [])

  const register = useCallback(async ({
    fullName,
    username,
    email,
    password,
    role,
  }) => {
    setIsSubmitting(true)
    setAuthError(null)

    try {
      const data = await authService.registerUser({
        fullName: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
        role,
      })
      await saveToken(data.token)
      setAuthToken(data.token)
      setToken(data.token)
      setUser(data.user)
      return { ok: true }
    } catch (error) {
      const message = getErrorMessage(error, 'Failed to create account.')
      setAuthError(message)
      return { ok: false, message }
    } finally {
      setIsSubmitting(false)
    }
  }, [])

  const logout = useCallback(async () => {
    setAuthError(null)
    await clearSessionState(null)
  }, [clearSessionState])

  const clearError = useCallback(() => {
    setAuthError(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isRestoring,
      isSubmitting,
      authError,
      login,
      register,
      logout,
      clearError,
    }),
    [
      user,
      token,
      isRestoring,
      isSubmitting,
      authError,
      login,
      register,
      logout,
      clearError,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
