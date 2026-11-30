
const express = require('express')
const AppError = require('./utils/AppError')
const errorHandler = require('./middleware/errorHandler')
const authRoutes = require('./features/auth/auth.routes')

const app = express()

app.use(express.json())

app.use('/api/auth', authRoutes)
// app.use('/api/users', userRoutes)
// app.use('/api/projects', projectRoutes)
// app.use('/api/announcements', announcementRoutes)
// app.use('/api/feed', feedRoutes)
// app.use('/api/interactions', interactionRoutes)
// app.use('/api/messages', messageRoutes)
// app.use('/api/notifications', notificationRoutes)

app.use((req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404))
})

app.use(errorHandler)

module.exports = app
