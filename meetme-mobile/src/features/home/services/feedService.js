import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

export const fetchFeed = async (cursor = null) => {
  const params = cursor ? { cursor } : undefined
  const response = await apiClient.get(ENDPOINTS.FEED.LIST, { params })
  const data = response?.data?.data
  if (!data || !Array.isArray(data.projects)) {
    throw new Error('Unexpected server response')
  }

  return {
    projects: data.projects,
    pagination: data.pagination || { nextCursor: null, hasMore: false },
  }
}

export default {
  fetchFeed,
}
