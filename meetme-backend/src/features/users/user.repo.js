import pool from '../../config/db.js'

const buildUpdateSet = (data, fieldMap, startIndex = 2) => {
  const updates = []
  const values = []
  let paramIndex = startIndex

  for (const [key, column] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      updates.push(`${column} = $${paramIndex}`)
      values.push(data[key])
      paramIndex++
    }
  }

  return { updates, values }
}

const findUserById = async (id, currentUserId = null) => {
  const params = [id]
  let isFollowingSelect = 'false AS is_following'

  if (currentUserId) {
    params.push(currentUserId)
    isFollowingSelect = `EXISTS (
      SELECT 1 FROM follows
      WHERE follower_id = $2 AND following_id = u.id
    ) AS is_following`
  }

  const result = await pool.query(
    `SELECT
       u.id,
       u.email,
       u.username,
       u.full_name,
       u.avatar_url,
       u.bio,
       u.role,
       u.is_active,
       u.created_at,
       u.updated_at,
       (SELECT COUNT(*)::int FROM follows WHERE following_id = u.id) AS follower_count,
       (SELECT COUNT(*)::int FROM follows WHERE follower_id = u.id) AS following_count,
       ${isFollowingSelect}
     FROM users u
     WHERE u.id = $1`,
    params
  )
  return result.rows[0] || null
}

const isUsernameTakenByOther = async (username, userId) => {
  const result = await pool.query(
    'SELECT id FROM users WHERE username = $1 AND id != $2',
    [username, userId]
  )
  return result.rows.length > 0
}

const updateUser = async (id, data) => {
  const fieldMap = {
    fullName: 'full_name',
    username: 'username',
    bio: 'bio',
    avatarUrl: 'avatar_url'
  }

  const { updates, values } = buildUpdateSet(data, fieldMap)
  if (updates.length === 0) {
    return findUserById(id, id)
  }

  updates.push('updated_at = NOW()')

  const result = await pool.query(
    `UPDATE users
     SET ${updates.join(', ')}
     WHERE id = $1
     RETURNING id, email, username, full_name, avatar_url, bio, role, is_active, created_at, updated_at`,
    [id, ...values]
  )
  return result.rows[0]
}

const upsertRoleProfile = async (table, userId, data, fieldMap) => {
  const existing = await pool.query(
    `SELECT id FROM ${table} WHERE user_id = $1`,
    [userId]
  )

  if (existing.rows.length === 0) {
    const columns = ['user_id']
    const placeholders = ['$1']
    const values = [userId]

    for (const [key, column] of Object.entries(fieldMap)) {
      if (data[key] !== undefined) {
        columns.push(column)
        values.push(data[key])
        placeholders.push(`$${values.length}`)
      }
    }

    const result = await pool.query(
      `INSERT INTO ${table} (${columns.join(', ')})
       VALUES (${placeholders.join(', ')})
       RETURNING *`,
      values
    )
    return result.rows[0]
  }

  const { updates, values } = buildUpdateSet(data, fieldMap)
  if (updates.length === 0) {
    const result = await pool.query(
      `SELECT * FROM ${table} WHERE user_id = $1`,
      [userId]
    )
    return result.rows[0]
  }

  updates.push('updated_at = NOW()')

  const result = await pool.query(
    `UPDATE ${table}
     SET ${updates.join(', ')}
     WHERE user_id = $1
     RETURNING *`,
    [userId, ...values]
  )
  return result.rows[0]
}

const findDeveloperProfile = async (userId) => {
  const result = await pool.query(
    'SELECT * FROM developer_profiles WHERE user_id = $1',
    [userId]
  )
  return result.rows[0] || null
}

const upsertDeveloperProfile = async (userId, data) => {
  return upsertRoleProfile('developer_profiles', userId, data, {
    headline: 'headline',
    skills: 'skills',
    experience: 'experience',
    portfolioUrl: 'portfolio_url',
    githubUrl: 'github_url'
  })
}

const findInvestorProfile = async (userId) => {
  const result = await pool.query(
    'SELECT * FROM investor_profiles WHERE user_id = $1',
    [userId]
  )
  return result.rows[0] || null
}

const upsertInvestorProfile = async (userId, data) => {
  return upsertRoleProfile('investor_profiles', userId, data, {
    organization: 'organization',
    professionalBio: 'professional_bio',
    focusAreas: 'focus_areas',
    fundingLimit: 'funding_limit'
  })
}

const findFollowers = async (userId) => {
  const result = await pool.query(
    `SELECT u.id, u.username, u.full_name, u.avatar_url, u.bio, u.role
     FROM follows f
     JOIN users u ON u.id = f.follower_id
     WHERE f.following_id = $1
     ORDER BY f.created_at DESC`,
    [userId]
  )
  return result.rows
}

const findFollowing = async (userId) => {
  const result = await pool.query(
    `SELECT u.id, u.username, u.full_name, u.avatar_url, u.bio, u.role
     FROM follows f
     JOIN users u ON u.id = f.following_id
     WHERE f.follower_id = $1
     ORDER BY f.created_at DESC`,
    [userId]
  )
  return result.rows
}

const findSavedProjects = async (userId) => {
  const result = await pool.query(
    `SELECT
       p.*,
       u.username,
       u.full_name,
       u.avatar_url,
       sp.created_at AS saved_at
     FROM saved_projects sp
     JOIN projects p ON p.id = sp.project_id
     JOIN users u ON u.id = p.developer_id
     WHERE sp.user_id = $1
     ORDER BY sp.created_at DESC`,
    [userId]
  )
  return result.rows
}

export default {
  findUserById,
  isUsernameTakenByOther,
  updateUser,
  findDeveloperProfile,
  upsertDeveloperProfile,
  findInvestorProfile,
  upsertInvestorProfile,
  findFollowers,
  findFollowing,
  findSavedProjects
}
