import pool from '../../config/db.js'

const createAnnouncement = async (data) => {
  const result = await pool.query(
    `INSERT INTO announcements (investor_id, title, description, objectives, requirements, category)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      data.investorId,
      data.title,
      data.description,
      data.objectives,
      data.requirements,
      data.category
    ]
  )
  return result.rows[0]
}

const findAnnouncementById = async (id) => {
  const result = await pool.query(
    `SELECT a.*, u.username, u.avatar_url, u.full_name
     FROM announcements a
     JOIN users u ON u.id = a.investor_id
     WHERE a.id = $1`,
    [id]
  )
  return result.rows[0] || null
}

const updateAnnouncement = async (id, data) => {
  const fieldMap = {
    title: 'title',
    description: 'description',
    objectives: 'objectives',
    requirements: 'requirements',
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
  }

  updates.push('updated_at = NOW()')

  const result = await pool.query(
    `UPDATE announcements
     SET ${updates.join(', ')}
     WHERE id = $1
     RETURNING *`,
    values
  )
  return result.rows[0]
}

const deleteAnnouncement = async (id) => {
  await pool.query('DELETE FROM announcements WHERE id = $1', [id])
}

const findAnnouncementsByInvestor = async (investorId) => {
  const result = await pool.query(
    `SELECT * FROM announcements
     WHERE investor_id = $1
     ORDER BY created_at DESC`,
    [investorId]
  )
  return result.rows
}

const findOpenAnnouncements = async (limit) => {
  const result = await pool.query(
    `SELECT a.*, u.username, u.avatar_url, u.full_name
     FROM announcements a
     JOIN users u ON u.id = a.investor_id
     WHERE a.status = 'open'
     ORDER BY a.created_at DESC, a.id DESC
     LIMIT $1`,
    [limit]
  )
  return result.rows
}

export default {
  createAnnouncement,
  findAnnouncementById,
  updateAnnouncement,
  deleteAnnouncement,
  findAnnouncementsByInvestor,
  findOpenAnnouncements
}
