import pool from '../../config/db.js'

// LIKES

const likeProject = async (userId, projectId) => {
  const result = await pool.query(
    `INSERT INTO likes (user_id, project_id)
     VALUES ($1, $2)
     ON CONFLICT (user_id, project_id) DO NOTHING
     RETURNING *`,
    [userId, projectId]
  )
  return result.rows[0] || null
}

const unlikeProject = async (userId, projectId) => {
  await pool.query(
    `DELETE FROM likes
     WHERE user_id = $1 AND project_id = $2`,
    [userId, projectId]
  )
}

// COMMENTS

const addComment = async (userId, projectId, content) => {
  const result = await pool.query(
    `INSERT INTO comments (user_id, project_id, content)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [userId, projectId, content]
  )
  return result.rows[0]
}

const deleteComment = async (commentId) => {
  await pool.query('DELETE FROM comments WHERE id = $1', [commentId])
}

const findCommentById = async (commentId) => {
  const result = await pool.query(
    'SELECT * FROM comments WHERE id = $1',
    [commentId]
  )
  return result.rows[0] || null
}

const getProjectComments = async (projectId) => {
  const result = await pool.query(
    `SELECT c.*, u.username, u.avatar_url
     FROM comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.project_id = $1
     ORDER BY c.created_at ASC`,
    [projectId]
  )
  return result.rows
}

// FOLLOWS

const followUser = async (followerId, followingId) => {
  const result = await pool.query(
    `INSERT INTO follows (follower_id, following_id)
     VALUES ($1, $2)
     ON CONFLICT (follower_id, following_id) DO NOTHING
     RETURNING *`,
    [followerId, followingId]
  )
  return result.rows[0] || null
}

const unfollowUser = async (followerId, followingId) => {
  await pool.query(
    `DELETE FROM follows
     WHERE follower_id = $1 AND following_id = $2`,
    [followerId, followingId]
  )
}

// SAVED PROJECTS

const saveProject = async (userId, projectId) => {
  const result = await pool.query(
    `INSERT INTO saved_projects (user_id, project_id)
     VALUES ($1, $2)
     ON CONFLICT (user_id, project_id) DO NOTHING
     RETURNING *`,
    [userId, projectId]
  )
  return result.rows[0] || null
}

const unsaveProject = async (userId, projectId) => {
  await pool.query(
    `DELETE FROM saved_projects
     WHERE user_id = $1 AND project_id = $2`,
    [userId, projectId]
  )
}

export default {
  likeProject,
  unlikeProject,
  addComment,
  deleteComment,
  findCommentById,
  getProjectComments,
  followUser,
  unfollowUser,
  saveProject,
  unsaveProject
}
