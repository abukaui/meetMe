import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

export const getNotifications = async () => {
  const response = await apiClient.get(ENDPOINTS.NOTIFICATIONS.LIST)
  const notifications = response?.data?.data?.notifications
  if (!Array.isArray(notifications)) {
    throw new Error('Unexpected server response while loading notifications.')
  }
  return notifications
}

export const getUnreadCount = async () => {
  const response = await apiClient.get(ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT)
  const count = response?.data?.data?.count
  return typeof count === 'number' ? count : 0
}

export const markAsRead = async (notificationId) => {
  const response = await apiClient.patch(ENDPOINTS.NOTIFICATIONS.MARK_READ(notificationId))
  return response?.data?.data?.notification
}

export const markAllAsRead = async () => {
  const response = await apiClient.patch(ENDPOINTS.NOTIFICATIONS.READ_ALL)
  return response?.data?.data
}

export default {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
}
