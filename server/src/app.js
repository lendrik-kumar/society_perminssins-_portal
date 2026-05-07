const express = require('express')
const cors = require('cors')
const env = require('./config/env')
const logger = require('./logger')
const requestLogger = require('./middleware/requestLogger')
const securityHeaders = require('./middleware/securityHeaders')

const authRoutes = require('./routes/authRoutes')
const societyRoutes = require('./routes/societyRoutes')
const eventRoutes = require('./routes/eventRoutes')
const nightPermissionRoutes = require('./routes/nightPermissionRoutes')
const resourceRoutes = require('./routes/resourceRoutes')
const reportRoutes = require('./routes/reportRoutes')
const healthRoutes = require('./routes/healthRoutes')
const memberRoutes = require('./routes/memberRoutes')
const adminRoutes = require('./routes/adminRoutes')

const app = express()
const hasCorsAllowlist = env.corsAllowedOrigins.length > 0
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true)
      if (!hasCorsAllowlist) {
        return callback(null, env.nodeEnv !== 'production')
      }
      return callback(null, env.corsAllowedOrigins.includes(origin))
    },
  })
)
app.use(express.json({ limit: env.jsonBodyLimit }))
app.use(securityHeaders)
app.use(requestLogger)

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/societies', societyRoutes)
app.use('/api/events', eventRoutes)
app.use('/api/night-permissions', nightPermissionRoutes)
app.use('/api/resources', resourceRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/members', memberRoutes)
app.use('/api/admin', adminRoutes)

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

app.use((err, req, res, next) => {
  req.log?.error({ err }, 'Unhandled server error')
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(env.port, () => {
  logger.info({ port: env.port }, 'Server started')
})
