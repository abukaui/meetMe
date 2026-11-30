const { Pool } = require('pg')
const config = require('./env')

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

module.exports = pool
