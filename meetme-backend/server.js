import app from './src/app.js'
import config from './src/config/env.js'
import './src/config/db.js'

app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`)
})
