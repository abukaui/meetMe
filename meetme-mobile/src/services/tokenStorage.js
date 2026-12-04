import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import { TOKEN_STORAGE_KEY } from '../constants/api'

const isWeb = Platform.OS === 'web'

export const saveToken = async (token) => {
  if (!token) return
  try {
    if (isWeb) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
      return
    }
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token)
  } catch {
    // ignore storage write failures so auth state can still proceed
  }
}

export const getToken = async () => {
  try {
    if (isWeb) {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY)
    }
    return await SecureStore.getItemAsync(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export const removeToken = async () => {
  try {
    if (isWeb) {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
      return
    }
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY)
  } catch {
    // ignore storage removal failures so logout always completes
  }
}
