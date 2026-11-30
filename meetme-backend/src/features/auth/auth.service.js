const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const config = require('../../config/env')
const AppError = require('../../utils/AppError')
const authRepo = require('./auth.repo')

const validRoles = ['developer', 'investor', 'general']
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const register = async (data) => {
  const { full_name, email, username, password, role } = data

  if (!full_name || !email || !username || !password || !role) {
    throw new AppError('All fields are required', 400)
  }

  if (!validRoles.includes(role)) {
    throw new AppError('Invalid role', 400)
  }

  if (!emailRegex.test(email)) {
    throw new AppError('Invalid email', 400)
  }

  if (password.length < 8) {
    throw new AppError('Password must be at least 8 characters', 400)
  }

  const existingEmail = await authRepo.findUserByEmail(email)
  if (existingEmail) {
    throw new AppError('Email already in use', 409)
  }

  const existingUsername = await authRepo.findUserByUsername(username)
  if (existingUsername) {
    throw new AppError('Username already taken', 409)
  }

  const password_hash = await bcrypt.hash(password, 12)

  const user = await authRepo.createUser({
    email,
    username,
    password_hash,
    full_name,
    role
  })

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  )

  return { user, token }
}

const login = async (data) => {
  const { email, password } = data

  if (!email || !password) {
    throw new AppError('Email and password are required', 400)
  }

  const user = await authRepo.findUserByEmail(email)
  if (!user) {
    throw new AppError('Invalid credentials', 401)
  }

  if (!user.is_active) {
    throw new AppError('Account is deactivated', 403)
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash)
  if (!isPasswordValid) {
    throw new AppError('Invalid credentials', 401)
  }

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  )

  const { password_hash, is_active, ...safeUser } = user

  return { user: safeUser, token }
}

module.exports = {
  register,
  login
}
