import pg from 'pg';
import 'dotenv/config';

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  ssl: {
    rejectUnauthorized: false, // 🔥 REQUIRED for Render
  },
});

pool.query('SELECT NOW()')
  .then(() => console.log('✓ PostgreSQL connected'))
  .catch(err => {
    console.error('DB connection failed:', err.message);
    process.exit(1);
  });

export default pool;