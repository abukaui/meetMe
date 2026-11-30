const pool = require('../../config/db')

const findUserByEmail = async (email) => {
  const query = `
    SELECT id, email, username, password_hash, full_name, avatar_url, bio, role, is_active
    FROM users
    WHERE email = $1
  `
  const result = await pool.query(query, [email])
  return result.rows[0] || null
}

const findUserByUsername = async (username) => {
  const query = `
    SELECT id
    FROM users
    WHERE username = $1
  `
  const result = await pool.query(query, [username])
  return result.rows[0] || null
}

const createUser = async (data) => {
  const { email, username, password_hash, full_name, role } = data
  const query = `
    INSERT INTO users (email, username, password_hash, full_name, role)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, email, username, full_name, role, avatar_url, bio, created_at
  `
  const result = await pool.query(query, [email, username, password_hash, full_name, role])
  return result.rows[0]
}

module.exports = {
  findUserByEmail,
  findUserByUsername,
  createUser
}
