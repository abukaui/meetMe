import AppError from '../../utils/AppError.js'
import projectRepo from './project.repo.js'

const VALID_STATUSES = ['draft', 'published', 'archived']
const VALID_CATEGORIES = [
  'fintech', 'edtech', 'healthtech', 'ecommerce',
  'social', 'productivity', 'ai', 'other'
]

const createProject = async (userId, data) => {
  const { title, description, videoUrl, thumbnailUrl, category } = data

  if (!title || !description || !videoUrl || !category) {
    throw new AppError('All required fields must be provided', 400)
  }

  if (!VALID_CATEGORIES.includes(category)) {
    throw new AppError('Invalid category', 400)
  }

  const project = await projectRepo.createProject({
    developerId: userId,
    title,
    description,
    videoUrl,
    thumbnailUrl: thumbnailUrl || null,
    category
  })

  return project
}

const getProject = async (id) => {
  const project = await projectRepo.findProjectById(id)
  if (!project) {
    throw new AppError('Project not found', 404)
  }
  return project
}

const updateProject = async (userId, projectId, data) => {
  const project = await projectRepo.findProjectById(projectId)
  if (!project) {
    throw new AppError('Project not found', 404)
  }

  if (project.developer_id !== userId) {
    throw new AppError('You can only edit your own projects', 403)
  }

  if (data.status !== undefined && !VALID_STATUSES.includes(data.status)) {
    throw new AppError('Invalid status', 400)
  }

  if (data.status === 'published' && !project.video_url) {
    throw new AppError('Cannot publish project without a video', 400)
  }

  const updatedProject = await projectRepo.updateProject(projectId, data)
  return updatedProject
}

const deleteProject = async (userId, projectId) => {
  const project = await projectRepo.findProjectById(projectId)
  if (!project) {
    throw new AppError('Project not found', 404)
  }

  if (project.developer_id !== userId) {
    throw new AppError('You can only delete your own projects', 403)
  }

  await projectRepo.deleteProject(projectId)
}

const getDeveloperProjects = async (developerId) => {
  const projects = await projectRepo.findProjectsByDeveloper(developerId)
  return projects
}

export default {
  createProject,
  getProject,
  updateProject,
  deleteProject,
  getDeveloperProjects
}
