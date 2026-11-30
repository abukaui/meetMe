import jwt from 'jsonwebtoken'
import config from '../config/env.js'

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next()
  }

  const token = authHeader.split(' ')[1]

  try {
    const decoded = jwt.verify(token, config.jwtSecret)
    req.user = decoded
  } catch {
    // invalid token, continue as guest
  }

  next()
}

export default optionalAuth
