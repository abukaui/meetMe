import { Platform } from 'react-native'

const DEFAULT_PORT = 3000

const getDefaultBaseUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '')
  }

  // Android emulators route host machine localhost via 10.0.2.2
  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${DEFAULT_PORT}`
  }

  return `http://localhost:${DEFAULT_PORT}`
}

export const API_BASE_URL = getDefaultBaseUrl()

export const API_TIMEOUT_MS = 60000

export const TOKEN_STORAGE_KEY = 'meetme_auth_token'

export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
  },
  USERS: {
    ME: '/api/users/me',
    BY_ID: (id) => `/api/users/${id}`,
  },
  FEED: {
    LIST: '/api/feed',
  },
  UPLOADS: {
    SIGNATURE: '/api/uploads/signature',
  },
  PROJECTS: {
    BASE: '/api/projects',
    BY_ID: (id) => `/api/projects/${id}`,
    BY_DEVELOPER: (userId) => `/api/projects/developer/${userId}`,
  },
  INTERACTIONS: {
    LIKE: (projectId) => `/api/interactions/like/${projectId}`,
    COMMENTS: (projectId) => `/api/interactions/comment/${projectId}`,
    DELETE_COMMENT: (commentId) => `/api/interactions/comment/${commentId}`,
  },
  NOTIFICATIONS: {
    LIST: '/api/notifications',
    UNREAD_COUNT: '/api/notifications/unread-count',
    READ_ALL: '/api/notifications/read-all',
    MARK_READ: (id) => `/api/notifications/${id}`,
  },
  ANNOUNCEMENTS: {
    BASE: '/api/announcements',
    BY_INVESTOR: (userId) => `/api/announcements/investor/${userId}`,
  },
  MESSAGES: {
    CONVERSATIONS: '/api/messages/conversations',
    BY_ID: (id) => `/api/messages/conversations/${id}`,
  },
}

export const PROJECT_CATEGORIES = [
  'fintech',
  'edtech',
  'healthtech',
  'ecommerce',
  'social',
  'productivity',
  'ai',
  'other',
]

export const USER_ROLES = [
  {
    value: 'developer',
    label: 'Developer',
    description: 'Showcase projects & demos',
  },
  {
    value: 'investor',
    label: 'Investor',
    description: 'Discover talent & post briefs',
  },
  {
    value: 'general',
    label: 'Explorer',
    description: 'Follow & engage with builders',
  },
]
