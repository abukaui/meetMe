import express from 'express'
import cors from 'cors'
import authRoutes from './features/auth/auth.routes.js'
import projectRoutes from './features/projects/project.routes.js'
import announcementRoutes from './features/announcements/announcement.routes.js'
import feedRoutes from './features/feed/feed.routes.js'
import interactionRoutes from './features/interactions/interaction.routes.js'
import messageRoutes from './features/messages/message.routes.js'
import notificationRoutes from './features/notifications/notification.routes.js'
import userRoutes from './features/users/user.routes.js'
import uploadRoutes from './features/uploads/upload.routes.js'
import errorHandler from './middleware/errorHandler.js'
import AppError from './utils/AppError.js'

const app = express()

app.use(express.json())
app.use(cors())

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/announcements', announcementRoutes)
app.use('/api/feed', feedRoutes)
app.use('/api/interactions', interactionRoutes)
app.use('/api/messages', messageRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/users', userRoutes)
app.use('/api/uploads', uploadRoutes)

// 404 handler
app.use((req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404))
})

// Global error handler
app.use(errorHandler)

export default app
