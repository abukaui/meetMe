import notificationRepo from './notification.repo.js'

const notifyLike = async (projectOwnerId, likerId, projectId) => {
  await notificationRepo.createNotification({
    userId: projectOwnerId,
    type: 'like',
    title: 'Someone liked your project',
    body: 'A user liked your project',
    entityId: projectId
  })
}

const notifyComment = async (projectOwnerId, commenterId, projectId) => {
  await notificationRepo.createNotification({
    userId: projectOwnerId,
    type: 'comment',
    title: 'New comment on your project',
    body: 'A user commented on your project',
    entityId: projectId
  })
}

const notifyFollow = async (followedUserId, followerId) => {
  await notificationRepo.createNotification({
    userId: followedUserId,
    type: 'follow',
    title: 'You have a new follower',
    body: 'A user started following you',
    entityId: followerId
  })
}

const notifyMessage = async (receiverId, conversationId) => {
  await notificationRepo.createNotification({
    userId: receiverId,
    type: 'message',
    title: 'New message',
    body: 'You have a new message',
    entityId: conversationId
  })
}

export default {
  notifyLike,
  notifyComment,
  notifyFollow,
  notifyMessage
}
