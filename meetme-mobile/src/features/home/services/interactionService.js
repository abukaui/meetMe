import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

export const likeProject = async (projectId) => {
  const response = await apiClient.post(ENDPOINTS.INTERACTIONS.LIKE(projectId))
  return response?.data?.data
}

export const unlikeProject = async (projectId) => {
  const response = await apiClient.delete(ENDPOINTS.INTERACTIONS.LIKE(projectId))
  return response?.data?.data
}

export const getComments = async (projectId) => {
  const response = await apiClient.get(ENDPOINTS.INTERACTIONS.COMMENTS(projectId))
  const comments = response?.data?.data?.comments
  if (!Array.isArray(comments)) {
    throw new Error('Unexpected server response while loading comments.')
  }
  return comments
}

export const addComment = async (projectId, content) => {
  const response = await apiClient.post(ENDPOINTS.INTERACTIONS.COMMENTS(projectId), {
    content,
  })
  const comment = response?.data?.data
  if (!comment?.id) {
    throw new Error('Unexpected server response while posting comment.')
  }
  return comment
}

export const deleteComment = async (commentId) => {
  const response = await apiClient.delete(ENDPOINTS.INTERACTIONS.DELETE_COMMENT(commentId))
  return response?.data?.data
}

export default {
  likeProject,
  unlikeProject,
  getComments,
  addComment,
  deleteComment,
}
