import catchAsync from '../../utils/catchAsync.js'
import userService from './user.service.js'

const getMyProfile = catchAsync(async (req, res, next) => {
  const user = await userService.getMyProfile(req.user.id)
  res.status(200).json({ data: { user } })
})

const getUserProfile = catchAsync(async (req, res, next) => {
  const currentUserId = req.user ? req.user.id : null
  const user = await userService.getUserProfile(req.params.id, currentUserId)
  res.status(200).json({ data: { user } })
})

const updateMyProfile = catchAsync(async (req, res, next) => {
  const payload = {
    fullName: req.body.fullName ?? req.body.full_name,
    username: req.body.username,
    bio: req.body.bio,
    avatarUrl: req.body.avatarUrl ?? req.body.avatar_url,
    headline: req.body.headline,
    skills: req.body.skills,
    experience: req.body.experience,
    portfolioUrl: req.body.portfolioUrl ?? req.body.portfolio_url,
    githubUrl: req.body.githubUrl ?? req.body.github_url,
    organization: req.body.organization,
    professionalBio: req.body.professionalBio ?? req.body.professional_bio,
    focusAreas: req.body.focusAreas ?? req.body.focus_areas,
    fundingLimit: req.body.fundingLimit ?? req.body.funding_limit
  }

  const user = await userService.updateMyProfile(req.user.id, payload)
  res.status(200).json({ data: { user } })
})

const getFollowers = catchAsync(async (req, res, next) => {
  const followers = await userService.getFollowers(req.params.id)
  res.status(200).json({ data: { followers } })
})

const getFollowing = catchAsync(async (req, res, next) => {
  const following = await userService.getFollowing(req.params.id)
  res.status(200).json({ data: { following } })
})

const getSavedProjects = catchAsync(async (req, res, next) => {
  const projects = await userService.getSavedProjects(req.user.id)
  res.status(200).json({ data: { projects } })
})

export default {
  getMyProfile,
  getUserProfile,
  updateMyProfile,
  getFollowers,
  getFollowing,
  getSavedProjects
}
