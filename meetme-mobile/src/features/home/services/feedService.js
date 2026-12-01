import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

export const fetchFeed = async (cursor = null) => {
  const params = cursor ? { cursor } : undefined
  const response = await apiClient.get(ENDPOINTS.FEED.LIST, { params })
  return response.data.data
}

export default {
  fetchFeed,
}
