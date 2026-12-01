import AppError from '../../utils/AppError.js'
import notificationRepo from './notification.repo.js'

const createNotification = async (data) => {
  const { userId, type, title, body } = data

  if (!userId || !type || !title || !body) {
    throw new AppError('Notification data incomplete', 400)
  }

  const result = await notificationRepo.createNotification(data)
  return result
}

const getMyNotifications = async (userId) => {
  const results = await notificationRepo.getUserNotifications(userId)
  return results
}

const markAsRead = async (userId, notificationId) => {
  const result = await notificationRepo.markAsRead(notificationId, userId)
  if (!result) {
    throw new AppError('Notification not found', 404)
  }
  return result
}

const markAllAsRead = async (userId) => {
  await notificationRepo.markAllAsRead(userId)
}

const getUnreadCount = async (userId) => {
  const count = await notificationRepo.getUnreadCount(userId)
  return count
}

export default {
  createNotification,
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount
}
