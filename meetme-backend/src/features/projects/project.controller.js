import catchAsync from '../../utils/catchAsync.js'
import projectService from './project.service.js'

const createProject = catchAsync(async (req, res, next) => {
  const { title, description, videoUrl,
          thumbnailUrl, category } = req.body
  const project = await projectService.createProject(
    req.user.id,
    { title, description, videoUrl, thumbnailUrl, category }
  )
  res.status(201).json({ data: { project } })
})

const getProject = catchAsync(async (req, res, next) => {
  const project = await projectService.getProject(
    req.params.id
  )
  res.status(200).json({ data: { project } })
})

const updateProject = catchAsync(async (req, res, next) => {
  const { title, description, thumbnailUrl,
          category, status } = req.body
  const project = await projectService.updateProject(
    req.user.id,
    req.params.id,
    { title, description, thumbnailUrl, category, status }
  )
  res.status(200).json({ data: { project } })
})

const deleteProject = catchAsync(async (req, res, next) => {
  await projectService.deleteProject(
    req.user.id,
    req.params.id
  )
  res.status(200).json({
    data: { message: 'Project deleted successfully' }
  })
})

const getDeveloperProjects = catchAsync(
  async (req, res, next) => {
    const projects = await projectService.getDeveloperProjects(
      req.params.userId
    )
    res.status(200).json({ data: { projects } })
  }
)

export default {
  createProject,
  getProject,
  updateProject,
  deleteProject,
  getDeveloperProjects
}
