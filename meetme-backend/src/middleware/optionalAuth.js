import jwt from 'jsonwebtoken'
import config from '../config/env.js'
import extractBearerToken from '../utils/extractBearerToken.js'

const optionalAuth = (req, res, next) => {
  const token = extractBearerToken(req.headers.authorization)

  if (!token) {
    return next()
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret)
    req.user = decoded
  } catch {
    // invalid token, continue as guest
  }

  next()
}

export default optionalAuth
