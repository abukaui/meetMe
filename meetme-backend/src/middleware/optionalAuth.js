const jwt = require('jsonwebtoken')
const config = require('../config/env')

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next()
  }

  const token = authHeader.split(' ')[1]

  if (!token) {
    return next()
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret)
    req.user = decoded
  } catch (err) {
    // If token is invalid or expired, proceed as unauthenticated
  }

  next()
}

module.exports = optionalAuth
