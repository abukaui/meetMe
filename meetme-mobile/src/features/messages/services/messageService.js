import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

export const startConversation = async (otherUserId) => {
  const response = await apiClient.post(ENDPOINTS.MESSAGES.CONVERSATIONS, {
    otherUserId,
  })
  const conversationId = response?.data?.data?.conversation_id
  if (!conversationId) {
    throw new Error('Unexpected server response while starting conversation.')
  }
  return conversationId
}

export const getMyConversations = async () => {
  const response = await apiClient.get(ENDPOINTS.MESSAGES.CONVERSATIONS)
  const conversations = response?.data?.data?.conversations
  if (!Array.isArray(conversations)) {
    throw new Error('Unexpected server response while loading conversations.')
  }
  return conversations
}

export const getMessages = async (conversationId) => {
  const response = await apiClient.get(ENDPOINTS.MESSAGES.BY_ID(conversationId))
  const messages = response?.data?.data?.messages
  if (!Array.isArray(messages)) {
    throw new Error('Unexpected server response while loading messages.')
  }
  return messages
}

export const sendMessage = async (conversationId, content) => {
  const response = await apiClient.post(ENDPOINTS.MESSAGES.BY_ID(conversationId), {
    content,
  })
  const message = response?.data?.data?.message
  if (!message?.id) {
    throw new Error('Unexpected server response while sending message.')
  }
  return message
}

export default {
  startConversation,
  getMyConversations,
  getMessages,
  sendMessage,
}
