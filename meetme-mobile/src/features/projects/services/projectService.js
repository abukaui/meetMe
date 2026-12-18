import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

export const createProject = async ({
  title,
  description,
  videoUrl,
  thumbnailUrl,
  category,
}) => {
  const response = await apiClient.post(ENDPOINTS.PROJECTS.BASE, {
    title,
    description,
    videoUrl,
    thumbnailUrl,
    category,
  })
  const project = response?.data?.data?.project
  if (!project?.id) {
    throw new Error('Unexpected server response while creating project.')
  }
  return project
}

export const publishProject = async (projectId) => {
  const response = await apiClient.patch(ENDPOINTS.PROJECTS.BY_ID(projectId), {
    status: 'published',
  })
  const project = response?.data?.data?.project
  if (!project) {
    throw new Error('Unexpected server response while publishing project.')
  }
  return project
}

export default {
  createProject,
  publishProject,
}
