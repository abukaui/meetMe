import pool from '../../config/db.js'

const withTransaction = async (fn) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

const findExistingConversation = async (userAId, userBId) => {
  const result = await pool.query(
    `SELECT cp1.conversation_id
     FROM conversation_participants cp1
     JOIN conversation_participants cp2
       ON cp1.conversation_id = cp2.conversation_id
     WHERE cp1.user_id = $1
       AND cp2.user_id = $2
     LIMIT 1`,
    [userAId, userBId]
  )
  return result.rows[0] || null
}

const createConversation = async (userAId, userBId) => {
  return withTransaction(async (client) => {
    const convResult = await client.query(
      'INSERT INTO conversations DEFAULT VALUES RETURNING id'
    )
    const conversationId = convResult.rows[0].id

    await client.query(
      `INSERT INTO conversation_participants (conversation_id, user_id)
       VALUES ($1, $2)`,
      [conversationId, userAId]
    )
    await client.query(
      `INSERT INTO conversation_participants (conversation_id, user_id)
       VALUES ($1, $2)`,
      [conversationId, userBId]
    )

    return conversationId
  })
}

const findConversationById = async (conversationId) => {
  const result = await pool.query(
    'SELECT * FROM conversations WHERE id = $1',
    [conversationId]
  )
  return result.rows[0] || null
}

const isParticipant = async (conversationId, userId) => {
  const result = await pool.query(
    `SELECT 1 FROM conversation_participants
     WHERE conversation_id = $1 AND user_id = $2`,
    [conversationId, userId]
  )
  return result.rows.length > 0
}

const getUserConversations = async (userId) => {
  const result = await pool.query(
    `SELECT
       c.id,
       c.created_at,
       c.updated_at,
       u.id AS other_user_id,
       u.username AS other_username,
       u.avatar_url AS other_avatar_url,
       u.full_name AS other_full_name,
       m.content AS last_message,
       m.created_at AS last_message_at
     FROM conversations c
     JOIN conversation_participants cp
       ON cp.conversation_id = c.id
       AND cp.user_id = $1
     JOIN conversation_participants cp2
       ON cp2.conversation_id = c.id
       AND cp2.user_id != $1
     JOIN users u ON u.id = cp2.user_id
     LEFT JOIN LATERAL (
       SELECT content, created_at
       FROM messages
       WHERE conversation_id = c.id
       ORDER BY created_at DESC
       LIMIT 1
     ) m ON true
     ORDER BY c.updated_at DESC`,
    [userId]
  )
  return result.rows
}

const getConversationMessages = async (conversationId) => {
  const result = await pool.query(
    `SELECT
       m.*,
       u.username,
       u.avatar_url
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.conversation_id = $1
     ORDER BY m.created_at ASC`,
    [conversationId]
  )
  return result.rows
}

const sendMessage = async (conversationId, senderId, content) => {
  return withTransaction(async (client) => {
    const msgResult = await client.query(
      `INSERT INTO messages (conversation_id, sender_id, content)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [conversationId, senderId, content]
    )
    const message = msgResult.rows[0]

    await client.query(
      `UPDATE conversations
       SET updated_at = NOW()
       WHERE id = $1`,
      [conversationId]
    )

    return message
  })
}

export default {
  findExistingConversation,
  createConversation,
  findConversationById,
  isParticipant,
  getUserConversations,
  getConversationMessages,
  sendMessage
}
