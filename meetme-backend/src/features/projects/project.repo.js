import pool from '../../config/db.js'

const createProject = async (data) => {
  const result = await pool.query(
    `INSERT INTO projects (developer_id, title, description, video_url, thumbnail_url, category)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      data.developerId,
      data.title,
      data.description,
      data.videoUrl,
      data.thumbnailUrl,
      data.category
    ]
  )
  return result.rows[0]
}

const findProjectById = async (id) => {
  const result = await pool.query(
    `SELECT p.*, u.username, u.avatar_url,
      u.full_name,
      COUNT(DISTINCT l.id)::int AS like_count,
      COUNT(DISTINCT c.id)::int AS comment_count
     FROM projects p
     JOIN users u ON u.id = p.developer_id
     LEFT JOIN likes l ON l.project_id = p.id
     LEFT JOIN comments c ON c.project_id = p.id
     WHERE p.id = $1
     GROUP BY p.id, u.username, u.avatar_url, u.full_name`,
    [id]
  )
  return result.rows[0] || null
}

const updateProject = async (id, data) => {
  const fieldMap = {
    title: 'title',
    description: 'description',
    thumbnailUrl: 'thumbnail_url',
    category: 'category',
    status: 'status'
  }

  const updates = []
  const values = [id]
  let paramIndex = 2

  for (const [key, column] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      updates.push(`${column} = $${paramIndex}`)
      values.push(data[key])
      paramIndex++
    }

    if (data.status === 'published') {
      fields.push(`published_at = CASE 
        WHEN published_at IS NULL 
        THEN NOW() 
        ELSE published_at END`)
    }
  }
  fields.push(`updated_at = NOW()`)
  values.push(id)

  updates.push('updated_at = NOW()')

  const result = await pool.query(
    `UPDATE projects
     SET ${updates.join(', ')}
     WHERE id = $1
     RETURNING *`,
    values
  )
  return result.rows[0]
}

const deleteProject = async (id) => {
  await pool.query('DELETE FROM projects WHERE id = $1', [id])
}

const findProjectsByDeveloper = async (developerId) => {
  const result = await pool.query(
    `SELECT p.*,
      COUNT(DISTINCT l.id)::int AS like_count,
      COUNT(DISTINCT c.id)::int AS comment_count
     FROM projects p
     LEFT JOIN likes l ON l.project_id = p.id
     LEFT JOIN comments c ON c.project_id = p.id
     WHERE p.developer_id = $1
     GROUP BY p.id
     ORDER BY p.created_at DESC`,
    [developerId]
  )
  return result.rows
}

export default {
  createProject,
  findProjectById,
  updateProject,
  deleteProject,
  findProjectsByDeveloper
}
