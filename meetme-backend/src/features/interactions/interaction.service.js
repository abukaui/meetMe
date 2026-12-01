import AppError from '../../utils/AppError.js'
import interactionRepo from './interaction.repo.js'
import pool from '../../config/db.js'
import notificationHelper from '../notifications/notification.helper.js'

const findProjectOrThrow = async (projectId, columns = 'id') => {
  const result = await pool.query(
    `SELECT ${columns} FROM projects WHERE id = $1`,
    [projectId]
  )
  if (!result.rows[0]) {
    throw new AppError('Project not found', 404)
  }
  return result.rows[0]
}

// LIKES

const likeProject = async (userId, projectId) => {
  const project = await findProjectOrThrow(projectId, 'id, developer_id')

  if (project.developer_id === userId) {
    throw new AppError('You cannot like your own project', 400)
  }

  const result = await interactionRepo.likeProject(userId, projectId)
  if (!result) {
    throw new AppError('You already liked this project', 409)
  }

  await notificationHelper.notifyLike(
    project.developer_id,
    userId,
    projectId
  ).catch(() => {})

  return result
}

const unlikeProject = async (userId, projectId) => {
  await interactionRepo.unlikeProject(userId, projectId)
}

// COMMENTS

const addComment = async (userId, projectId, content) => {
  if (typeof content !== 'string' || !content.trim()) {
    throw new AppError('Comment content is required', 400)
  }

  const project = await findProjectOrThrow(projectId, 'id, developer_id')

  const result = await interactionRepo.addComment(
    userId,
    projectId,
    content.trim()
  )

  await notificationHelper.notifyComment(
    project.developer_id,
    userId,
    projectId
  ).catch(() => {})

  return result
}

const deleteComment = async (userId, commentId) => {
  const comment = await interactionRepo.findCommentById(commentId)
  if (!comment) {
    throw new AppError('Comment not found', 404)
  }

  if (comment.user_id !== userId) {
    throw new AppError('You can only delete your own comments', 403)
  }

  await interactionRepo.deleteComment(commentId)
}

const getProjectComments = async (projectId) => {
  const results = await interactionRepo.getProjectComments(projectId)
  return results
}

// FOLLOWS

const followUser = async (followerId, followingId) => {
  if (followerId === followingId) {
    throw new AppError('You cannot follow yourself', 400)
  }

  const userResult = await pool.query(
    'SELECT id FROM users WHERE id = $1',
    [followingId]
  )
  if (!userResult.rows[0]) {
    throw new AppError('User not found', 404)
  }

  const result = await interactionRepo.followUser(followerId, followingId)
  if (!result) {
    throw new AppError('You are already following this user', 409)
  }

  await notificationHelper.notifyFollow(
    followingId,
    followerId
  ).catch(() => {})

  return result
}

const unfollowUser = async (followerId, followingId) => {
  await interactionRepo.unfollowUser(followerId, followingId)
}

// SAVED PROJECTS

const saveProject = async (userId, projectId) => {
  await findProjectOrThrow(projectId)

  const result = await interactionRepo.saveProject(userId, projectId)
  if (!result) {
    throw new AppError('You already saved this project', 409)
  }
  return result
}

const unsaveProject = async (userId, projectId) => {
  await interactionRepo.unsaveProject(userId, projectId)
}

export default {
  likeProject,
  unlikeProject,
  addComment,
  deleteComment,
  getProjectComments,
  followUser,
  unfollowUser,
  saveProject,
  unsaveProject
}
