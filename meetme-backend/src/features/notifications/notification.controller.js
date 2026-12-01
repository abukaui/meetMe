import catchAsync from '../../utils/catchAsync.js'
import notificationService from './notification.service.js'

const getMyNotifications = catchAsync(
  async (req, res, next) => {
    const notifications = await
      notificationService.getMyNotifications(
        req.user.id
      )
    res.status(200).json({ data: { notifications } })
  }
)

const markAsRead = catchAsync(async (req, res, next) => {
  const notification = await
    notificationService.markAsRead(
      req.user.id,
      req.params.id
    )
  res.status(200).json({ data: { notification } })
})

const markAllAsRead = catchAsync(
  async (req, res, next) => {
    await notificationService.markAllAsRead(req.user.id)
    res.status(200).json({
      data: { message: 'All notifications marked as read' }
    })
  }
)

const getUnreadCount = catchAsync(
  async (req, res, next) => {
    const count = await notificationService.getUnreadCount(
      req.user.id
    )
    res.status(200).json({ data: { count } })
  }
)

export default {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount
}
