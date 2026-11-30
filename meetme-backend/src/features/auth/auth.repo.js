import pool from '../../config/db.js'

const findUserByEmail = async (email) => {
  const result = await pool.query(
    `SELECT id, email, username, password_hash,
     full_name, avatar_url, bio, role, is_active
     FROM users WHERE email = $1`,
    [email]
  )
  return result.rows[0] || null
}

const findUserByUsername = async (username) => {
  const result = await pool.query(
    'SELECT id FROM users WHERE username = $1',
    [username]
  )
  return result.rows[0] || null
}

const createUser = async (data) => {
  const result = await pool.query(
    `INSERT INTO users 
     (email, username, password_hash, full_name, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, email, username, full_name,
     role, avatar_url, bio, created_at`,
    [data.email, data.username, data.passwordHash,
     data.fullName, data.role]
  )
  return result.rows[0]
}

export default { findUserByEmail, findUserByUsername, createUser }
