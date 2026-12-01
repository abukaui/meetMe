import catchAsync from '../../utils/catchAsync.js'
import messageService from './message.service.js'

const startConversation = catchAsync(
  async (req, res, next) => {
    const { otherUserId } = req.body
    const result = await messageService.startConversation(
      req.user.id, otherUserId
    )
    res.status(201).json({ data: result })
  }
)

const getMyConversations = catchAsync(
  async (req, res, next) => {
    const conversations = await
      messageService.getMyConversations(req.user.id)
    res.status(200).json({ data: { conversations } })
  }
)

const getMessages = catchAsync(async (req, res, next) => {
  const messages = await messageService.getMessages(
    req.user.id,
    req.params.conversationId
  )
  res.status(200).json({ data: { messages } })
})

const sendMessage = catchAsync(async (req, res, next) => {
  const { content } = req.body
  const message = await messageService.sendMessage(
    req.user.id,
    req.params.conversationId,
    content
  )
  res.status(201).json({ data: { message } })
})

export default {
  startConversation,
  getMyConversations,
  getMessages,
  sendMessage
}
