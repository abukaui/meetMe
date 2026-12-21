import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

export const getMyProfile = async () => {
  const response = await apiClient.get(ENDPOINTS.USERS.ME)
  const user = response?.data?.data?.user
  if (!user) {
    throw new Error('Unexpected server response while loading profile.')
  }
  return user
}

export const getUserProfile = async (userId) => {
  const response = await apiClient.get(ENDPOINTS.USERS.BY_ID(userId))
  const user = response?.data?.data?.user
  if (!user) {
    throw new Error('Unexpected server response while loading developer profile.')
  }
  return user
}

export const updateMyProfile = async ({
  headline,
  skills,
  experience,
  githubUrl,
  portfolioUrl,
}) => {
  const response = await apiClient.patch(ENDPOINTS.USERS.ME, {
    headline,
    skills,
    experience,
    githubUrl,
    portfolioUrl,
  })
  const user = response?.data?.data?.user
  if (!user) {
    throw new Error('Unexpected server response while saving contact info.')
  }
  return user
}

export const normalizeSafeUrl = (rawUrl) => {
  if (typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  const hasAnyScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
  const candidate = hasAnyScheme ? trimmed : `https://${trimmed}`

  if (/^https?:\/\//i.test(candidate)) {
    return candidate
  }
  return null
}

export default {
  getMyProfile,
  getUserProfile,
  updateMyProfile,
  normalizeSafeUrl,
}
