import pool from '../../config/db.js'

const createNotification = async (data) => {
  const result = await pool.query(
    `INSERT INTO notifications
     (user_id, type, title, body, entity_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      data.userId,
      data.type,
      data.title,
      data.body,
      data.entityId || null
    ]
  )
  return result.rows[0]
}

const getUserNotifications = async (userId) => {
  const result = await pool.query(
    `SELECT * FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 50`,
    [userId]
  )
  return result.rows
}

const markAsRead = async (notificationId, userId) => {
  const result = await pool.query(
    `UPDATE notifications
     SET is_read = true
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [notificationId, userId]
  )
  return result.rows[0] || null
}

const markAllAsRead = async (userId) => {
  await pool.query(
    `UPDATE notifications
     SET is_read = true
     WHERE user_id = $1 AND is_read = false`,
    [userId]
  )
}

const getUnreadCount = async (userId) => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM notifications
     WHERE user_id = $1 AND is_read = false`,
    [userId]
  )
  return result.rows[0].count
}

const findUsernameById = async (userId) => {
  const result = await pool.query(
    'SELECT username FROM users WHERE id = $1',
    [userId]
  )
  return result.rows[0]?.username || null
}

export default {
  createNotification,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  findUsernameById
}
