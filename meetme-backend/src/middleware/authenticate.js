import jwt from 'jsonwebtoken'
import config from '../config/env.js'
import AppError from '../utils/AppError.js'

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('No token provided', 401))
  }

  const token = authHeader.split(' ')[1]

  try {
    const decoded = jwt.verify(token, config.jwtSecret)
    req.user = decoded
    next()
  } catch {
    next(new AppError('Invalid or expired token', 401))
  }
}

export default authenticate
