const jwt = require('jsonwebtoken')
const config = require('../config/env')
const AppError = require('../utils/AppError')

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('No token provided', 401))
  }

  const token = authHeader.split(' ')[1]

  if (!token) {
    return next(new AppError('No token provided', 401))
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret)
    req.user = decoded
    next()
  } catch (err) {
    next(new AppError('Invalid or expired token', 401))
  }
}

module.exports = authenticate
