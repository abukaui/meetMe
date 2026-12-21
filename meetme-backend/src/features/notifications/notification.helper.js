import notificationRepo from './notification.repo.js'

const getActorLabel = async (actorId) => {
  const username = await notificationRepo.findUsernameById(actorId)
  return username ? `@${username}` : 'A user'
}

const notifyLike = async (projectOwnerId, likerId, projectId) => {
  if (!projectOwnerId || !likerId || projectOwnerId === likerId) return
  const actor = await getActorLabel(likerId)
  await notificationRepo.createNotification({
    userId: projectOwnerId,
    type: 'like',
    title: 'Someone liked your project',
    body: `${actor} liked your project`,
    entityId: projectId
  })
}

const notifyComment = async (projectOwnerId, commenterId, projectId) => {
  if (!projectOwnerId || !commenterId || projectOwnerId === commenterId) return
  const actor = await getActorLabel(commenterId)
  await notificationRepo.createNotification({
    userId: projectOwnerId,
    type: 'comment',
    title: 'New comment on your project',
    body: `${actor} commented on your project`,
    entityId: projectId
  })
}

const notifyFollow = async (followedUserId, followerId) => {
  if (!followedUserId || !followerId || followedUserId === followerId) return
  const actor = await getActorLabel(followerId)
  await notificationRepo.createNotification({
    userId: followedUserId,
    type: 'follow',
    title: 'You have a new follower',
    body: `${actor} started following you`,
    entityId: followerId
  })
}

const notifyMessage = async (receiverId, senderId, conversationId) => {
  if (!receiverId || !senderId || receiverId === senderId) return
  const actor = await getActorLabel(senderId)
  await notificationRepo.createNotification({
    userId: receiverId,
    type: 'message',
    title: 'New message',
    body: `${actor} sent you a message`,
    entityId: conversationId
  })
}

export default {
  notifyLike,
  notifyComment,
  notifyFollow,
  notifyMessage
}
