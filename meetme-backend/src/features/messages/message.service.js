import AppError from '../../utils/AppError.js'
import messageRepo from './message.repo.js'
import pool from '../../config/db.js'
import notificationHelper from '../notifications/notification.helper.js'

const verifyParticipant = async (userId, conversationId) => {
  const conversation = await messageRepo.findConversationById(conversationId)
  if (!conversation) {
    throw new AppError('Conversation not found', 404)
  }

  const participant = await messageRepo.isParticipant(conversationId, userId)
  if (!participant) {
    throw new AppError('You are not a participant of this conversation', 403)
  }
}

const startConversation = async (currentUserId, otherUserId) => {
  if (currentUserId === otherUserId) {
    throw new AppError('You cannot start a conversation with yourself', 400)
  }

  const userResult = await pool.query(
    'SELECT id FROM users WHERE id = $1',
    [otherUserId]
  )
  if (!userResult.rows[0]) {
    throw new AppError('User not found', 404)
  }

  const existing = await messageRepo.findExistingConversation(
    currentUserId,
    otherUserId
  )
  if (existing) {
    return existing
  }

  const conversationId = await messageRepo.createConversation(
    currentUserId,
    otherUserId
  )
  return { conversation_id: conversationId }
}

const getMyConversations = async (userId) => {
  const results = await messageRepo.getUserConversations(userId)
  return results
}

const getMessages = async (userId, conversationId) => {
  await verifyParticipant(userId, conversationId)
  const results = await messageRepo.getConversationMessages(conversationId)
  return results
}

const sendMessage = async (userId, conversationId, content) => {
  if (typeof content !== 'string' || !content.trim()) {
    throw new AppError('Message content is required', 400)
  }

  await verifyParticipant(userId, conversationId)
  const message = await messageRepo.sendMessage(
    conversationId,
    userId,
    content.trim()
  )

  try {
    const participantResult = await pool.query(
      `SELECT user_id FROM conversation_participants
       WHERE conversation_id = $1 AND user_id != $2`,
      [conversationId, userId]
    )
    const otherParticipant = participantResult.rows[0]
    if (otherParticipant) {
      await notificationHelper.notifyMessage(
        otherParticipant.user_id,
        userId,
        conversationId
      ).catch(() => {})
    }
  } catch {
    // notification failure must not break message sending
  }

  return message
}

export default {
  startConversation,
  getMyConversations,
  getMessages,
  sendMessage
}
