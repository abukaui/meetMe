import AppError from '../../utils/AppError.js'
import userRepo from './user.repo.js'

const hasAnyDefined = (obj, keys) => keys.some((key) => obj[key] !== undefined)

const getUserProfile = async (targetUserId, currentUserId = null) => {
  const user = await userRepo.findUserById(targetUserId, currentUserId)
  if (!user) {
    throw new AppError('User not found', 404)
  }

  let profile = null
  if (user.role === 'developer') {
    profile = await userRepo.findDeveloperProfile(targetUserId)
  } else if (user.role === 'investor') {
    profile = await userRepo.findInvestorProfile(targetUserId)
  }

  if (targetUserId !== currentUserId) {
    const { email, is_active, ...publicUser } = user
    return { ...publicUser, profile }
  }

  return { ...user, profile }
}

const getMyProfile = async (userId) => {
  return getUserProfile(userId, userId)
}

const updateMyProfile = async (userId, data) => {
  const user = await userRepo.findUserById(userId, userId)
  if (!user) {
    throw new AppError('User not found', 404)
  }

  if (data.username !== undefined) {
    if (typeof data.username !== 'string' || !data.username.trim()) {
      throw new AppError('Username cannot be empty', 400)
    }
    const taken = await userRepo.isUsernameTakenByOther(data.username.trim(), userId)
    if (taken) {
      throw new AppError('Username already taken', 409)
    }
    data.username = data.username.trim()
  }

  const userKeys = ['fullName', 'username', 'bio', 'avatarUrl']
  if (hasAnyDefined(data, userKeys)) {
    await userRepo.updateUser(userId, data)
  }

  const devKeys = ['headline', 'skills', 'experience', 'portfolioUrl', 'githubUrl']
  if (user.role === 'developer' && hasAnyDefined(data, devKeys)) {
    await userRepo.upsertDeveloperProfile(userId, data)
  }

  const invKeys = ['organization', 'professionalBio', 'focusAreas', 'fundingLimit']
  if (user.role === 'investor' && hasAnyDefined(data, invKeys)) {
    await userRepo.upsertInvestorProfile(userId, data)
  }

  return getUserProfile(userId, userId)
}

const getFollowers = async (userId) => {
  const user = await userRepo.findUserById(userId)
  if (!user) {
    throw new AppError('User not found', 404)
  }
  return userRepo.findFollowers(userId)
}

const getFollowing = async (userId) => {
  const user = await userRepo.findUserById(userId)
  if (!user) {
    throw new AppError('User not found', 404)
  }
  return userRepo.findFollowing(userId)
}

const getSavedProjects = async (userId) => {
  return userRepo.findSavedProjects(userId)
}

export default {
  getUserProfile,
  getMyProfile,
  updateMyProfile,
  getFollowers,
  getFollowing,
  getSavedProjects
}
