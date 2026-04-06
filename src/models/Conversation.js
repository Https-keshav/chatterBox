import pool from '../config/db.js';

const ConversationModel = {
  async getForUser(userId) {
    const sql = `
      SELECT c.id, c.name, c.is_group,
        m.content   AS last_message,
        m.created_at AS last_message_at,
        u.username   AS last_sender,
        COUNT(msg2.id) FILTER (
          WHERE msg2.created_at > COALESCE(p.last_read_at, '1970-01-01')
            AND msg2.sender_id != $1
        ) AS unread_count
      FROM conversations c
      JOIN participants p ON p.conversation_id = c.id AND p.user_id = $1
      LEFT JOIN LATERAL (
        SELECT content, created_at, sender_id
        FROM messages
        WHERE conversation_id = c.id AND is_deleted = FALSE
        ORDER BY created_at DESC LIMIT 1
      ) m ON TRUE
      LEFT JOIN users u ON u.id = m.sender_id
      LEFT JOIN messages msg2
        ON msg2.conversation_id = c.id AND msg2.is_deleted = FALSE
      GROUP BY c.id, m.content, m.created_at, m.sender_id, u.username, p.last_read_at
      ORDER BY last_message_at DESC NULLS LAST
    `;
    const { rows } = await pool.query(sql, [userId]);
    return rows;
  },

  async findOrCreateDM(userAId, userBId) {
    const { rows } = await pool.query(
      `SELECT c.id FROM conversations c
       JOIN participants p1 ON p1.conversation_id = c.id AND p1.user_id = $1
       JOIN participants p2 ON p2.conversation_id = c.id AND p2.user_id = $2
       WHERE c.is_group = FALSE LIMIT 1`,
      [userAId, userBId]
    );
    if (rows[0]) return rows[0];

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const {
        rows: [conv],
      } = await client.query(
        'INSERT INTO conversations(is_group) VALUES(FALSE) RETURNING *'
      );
      await client.query(
        'INSERT INTO participants(conversation_id, user_id) VALUES($1,$2),($1,$3)',
        [conv.id, userAId, userBId]
      );
      await client.query('COMMIT');
      return conv;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  },

  async createGroup(name, creatorId, participantIds) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const {
        rows: [conv],
      } = await client.query(
        'INSERT INTO conversations(name, is_group, created_by) VALUES($1, TRUE, $2) RETURNING *',
        [name, creatorId]
      );
      const allIds = [creatorId, ...participantIds.filter(id => id !== creatorId)];
      for (const uid of allIds) {
        await client.query(
          'INSERT INTO participants(conversation_id, user_id, role) VALUES($1, $2, $3)',
          [conv.id, uid, uid === creatorId ? 'admin' : 'member']
        );
      }
      await client.query('COMMIT');
      return conv;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  },

  async isParticipant(conversationId, userId) {
    const { rows } = await pool.query(
      'SELECT id FROM participants WHERE conversation_id = $1 AND user_id = $2',
      [conversationId, userId]
    );
    return rows.length > 0;
  },

  async updateLastRead(conversationId, userId) {
    await pool.query(
      'UPDATE participants SET last_read_at = NOW() WHERE conversation_id = $1 AND user_id = $2',
      [conversationId, userId]
    );
  },

  async getParticipants(conversationId) {
    const { rows } = await pool.query(
      `SELECT u.id, u.username, u.avatar_url, u.is_online
       FROM participants p
       JOIN users u ON u.id = p.user_id
       WHERE p.conversation_id = $1`,
      [conversationId]
    );
    return rows;
  },

  async getDMPartner(conversationId, userId) {
    const { rows } = await pool.query(
      `SELECT u.id, u.username, u.avatar_url, u.is_online
       FROM participants p
       JOIN users u ON u.id = p.user_id
       WHERE p.conversation_id = $1 AND p.user_id != $2
       LIMIT 1`,
      [conversationId, userId]
    );
    return rows[0] ?? null;
  },
};

export default ConversationModel;