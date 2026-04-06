import pool from '../config/db.js';

const UserModel = {
  async create({ username, email, password }) {
    const { rows } = await pool.query(
      `INSERT INTO users (username, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at`,
      [username, email, password]
    );
    return rows[0];
  },

  async findByEmail(email) {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return rows[0] ?? null;
  },

  async findById(id) {
    const { rows } = await pool.query(
      'SELECT id, username, email, avatar_url, bio, is_online, last_seen FROM users WHERE id = $1',
      [id]
    );
    return rows[0] ?? null;
  },

  async updateOnlineStatus(id, isOnline) {
    await pool.query(
      'UPDATE users SET is_online = $1, updated_at = NOW() WHERE id = $2',
      [isOnline, id]
    );
  },

  async setLastSeen(id, ts) {
    await pool.query(
      'UPDATE users SET last_seen = $1, is_online = FALSE WHERE id = $2',
      [ts, id]
    );
  },

  async searchByUsername(query, excludeId) {
    const { rows } = await pool.query(
      `SELECT id, username, avatar_url, is_online FROM users
       WHERE username ILIKE $1 AND id != $2
       LIMIT 20`,
      [`%${query}%`, excludeId]
    );
    return rows;
  },
};

export default UserModel;