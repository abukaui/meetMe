import jwt from 'jsonwebtoken'
import config from '../config/env.js'
import AppError from '../utils/AppError.js'
import extractBearerToken from '../utils/extractBearerToken.js'

const authenticate = (req, res, next) => {
  const token = extractBearerToken(req.headers.authorization)

  if (!token) {
    return next(new AppError('No token provided', 401))
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret)
    req.user = decoded
    next()
  } catch {
    next(new AppError('Invalid or expired token', 401))
  }
}

export default authenticate
