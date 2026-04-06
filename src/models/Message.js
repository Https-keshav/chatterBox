import pool from '../config/db.js';

const MessageModel = {
  async create({ conversationId, senderId, content }) {
    const { rows } = await pool.query(
      `INSERT INTO messages(conversation_id, sender_id, content)
       VALUES($1, $2, $3)
       RETURNING id, conversation_id, sender_id, content, created_at`,
      [conversationId, senderId, content]
    );
    return rows[0];
  },

  async getForConversation(conversationId, limit = 50, page = 1) {
    const offset = (page - 1) * limit;
    const { rows } = await pool.query(
      `SELECT m.id, m.content, m.created_at, m.sender_id,
              u.username AS sender_username, u.avatar_url AS sender_avatar
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = $1 AND m.is_deleted = FALSE
       ORDER BY m.created_at DESC
       LIMIT $2 OFFSET $3`,
      [conversationId, limit, offset]
    );
    return rows.reverse();
  },

  async markRead(messageId, userId) {
    const { rows } = await pool.query(
      `INSERT INTO read_receipts(message_id, user_id) VALUES($1, $2)
       ON CONFLICT(message_id, user_id) DO NOTHING
       RETURNING *`,
      [messageId, userId]
    );
    return rows[0];
  },
};

export default MessageModel;