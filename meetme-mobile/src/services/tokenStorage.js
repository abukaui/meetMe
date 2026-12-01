import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import { TOKEN_STORAGE_KEY } from '../constants/api'

const isWeb = Platform.OS === 'web'

export const saveToken = async (token) => {
  if (!token) return
  if (isWeb) {
    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } catch {
      // ignore web storage errors
    }
    return
  }
  await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token)
}

export const getToken = async () => {
  if (isWeb) {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY)
    } catch {
      return null
    }
  }
  return SecureStore.getItemAsync(TOKEN_STORAGE_KEY)
}

export const removeToken = async () => {
  if (isWeb) {
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    } catch {
      // ignore web storage errors
    }
    return
  }
  await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY)
}
