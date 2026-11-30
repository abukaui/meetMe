import pg from 'pg'
import config from './env.js'

const { Pool } = pg

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: { rejectUnauthorized: false }
})

pool.query('SELECT NOW()')
  .then(() => console.log('Database connected successfully'))
  .catch((err) => {
    console.error('Database connection failed:', err.message)
    process.exit(1)
  })

export default pool
