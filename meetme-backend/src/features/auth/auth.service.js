import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import config from '../../config/env.js'
import AppError from '../../utils/AppError.js'
import authRepo from './auth.repo.js'

const VALID_ROLES = ['developer', 'investor', 'general']
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email,
      username: user.username, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  )
}

const register = async (data) => {
  const { full_name, email, username, password, role } = data

  if (!full_name || !email || !username || !password || !role) {
    throw new AppError('All fields are required', 400)
  }
  if (!VALID_ROLES.includes(role)) {
    throw new AppError('Invalid role', 400)
  }
  if (!EMAIL_REGEX.test(email)) {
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

  const passwordHash = await bcrypt.hash(password, 12)

  const user = await authRepo.createUser({
    email,
    username,
    passwordHash,
    fullName: full_name,
    role
  })

  const token = generateToken(user)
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

  const isMatch = await bcrypt.compare(password, user.password_hash)
  if (!isMatch) {
    throw new AppError('Invalid credentials', 401)
  }

  const { password_hash, ...safeUser } = user
  const token = generateToken(safeUser)
  return { user: safeUser, token }
}

export default { register, login }
