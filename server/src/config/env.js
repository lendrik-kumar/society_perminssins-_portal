const env = process.env

const nodeEnv = env.NODE_ENV || 'development'
const isTest = nodeEnv === 'test'

if (!isTest && !env.JWT_SECRET) {
  throw new Error('JWT_SECRET is required')
}

if (!isTest && (!env.DB_HOST || !env.DB_USER || !env.DB_PASSWORD || !env.DB_NAME)) {
  throw new Error('DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME are required')
}

module.exports = {
  port: Number(env.PORT || 4000),
  jwtSecret: env.JWT_SECRET || 'test_only_secret',
  nodeEnv,
  dbHost: env.DB_HOST || 'localhost',
  dbUser: env.DB_USER || 'root',
  dbPassword: env.DB_PASSWORD || '',
  dbName: env.DB_NAME || 'society_portal',
  dbPort: Number(env.DB_PORT || 3306),
  jsonBodyLimit: env.JSON_BODY_LIMIT || '100kb',
  corsAllowedOrigins: env.CORS_ALLOWED_ORIGINS
    ? env.CORS_ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
    : [],
  authRateLimitWindowMs: Number(env.AUTH_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  authRateLimitMax: Number(env.AUTH_RATE_LIMIT_MAX || 30),
  approvalRateLimitWindowMs: Number(env.APPROVAL_RATE_LIMIT_WINDOW_MS || 5 * 60 * 1000),
  approvalRateLimitMax: Number(env.APPROVAL_RATE_LIMIT_MAX || 60),
}
