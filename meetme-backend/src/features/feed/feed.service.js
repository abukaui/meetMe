import pool from '../../config/db.js'

const PAGE_SIZE = 20

const buildFeedQuery = (userId, cursor) => {
  const params = [PAGE_SIZE]
  let isLikedSelect = 'false AS is_liked'

  if (userId) {
    params.push(userId)
    isLikedSelect = `EXISTS (
      SELECT 1 FROM likes
      WHERE likes.project_id = p.id
      AND likes.user_id = $${params.length}
    ) AS is_liked`
  }

  let cursorFilter = ''
  if (cursor && cursor.publishedAt !== undefined && cursor.id !== undefined) {
    params.push(cursor.publishedAt, cursor.id)
    cursorFilter = `AND (p.published_at, p.id) < ($${params.length - 1}, $${params.length})`
  }

  const query = `
    SELECT
      p.id,
      p.title,
      p.description,
      p.video_url,
      p.thumbnail_url,
      p.category,
      p.status,
      p.published_at,
      p.created_at,
      u.id AS developer_id,
      u.username,
      u.full_name,
      u.avatar_url,
      COUNT(DISTINCT l.id)::int AS like_count,
      COUNT(DISTINCT c.id)::int AS comment_count,
      ${isLikedSelect}
    FROM projects p
    JOIN users u ON u.id = p.developer_id
    LEFT JOIN likes l ON l.project_id = p.id
    LEFT JOIN comments c ON c.project_id = p.id
    WHERE p.status = 'published'
    ${cursorFilter}
    GROUP BY p.id, u.id
    ORDER BY p.published_at DESC, p.id DESC
    LIMIT $1
  `

  return { query, params }
}

const getFeed = async (userId, cursor) => {
  const { query, params } = buildFeedQuery(userId, cursor)
  const result = await pool.query(query, params)
  const results = result.rows

  let nextCursor = null
  let hasMore = false

  if (results.length === PAGE_SIZE) {
    const lastItem = results[results.length - 1]
    nextCursor = Buffer.from(
      JSON.stringify({
        publishedAt: lastItem.published_at,
        id: lastItem.id
      })
    ).toString('base64')
    hasMore = true
  }

  return {
    projects: results,
    pagination: {
      nextCursor,
      hasMore
    }
  }
}

export default { getFeed }
