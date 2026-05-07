const env = require('../config/env')

const buckets = new Map()

function nowMs() {
  return Date.now()
}

function getClientKey(req) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown-ip'
  return `${ip}:${req.baseUrl}${req.path}`
}

function createRateLimiter({ windowMs, maxRequests, message }) {
  return function rateLimiter(req, res, next) {
    const key = getClientKey(req)
    const current = nowMs()

    const bucket = buckets.get(key)
    if (!bucket || current > bucket.resetAt) {
      buckets.set(key, { count: 1, resetAt: current + windowMs })
      return next()
    }

    if (bucket.count >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - current) / 1000))
      res.setHeader('Retry-After', String(retryAfterSeconds))
      return res.status(429).json({ error: message })
    }

    bucket.count += 1
    return next()
  }
}

const authRateLimit = createRateLimiter({
  windowMs: env.authRateLimitWindowMs,
  maxRequests: env.authRateLimitMax,
  message: 'Too many authentication requests. Please try again later.',
})

const approvalRateLimit = createRateLimiter({
  windowMs: env.approvalRateLimitWindowMs,
  maxRequests: env.approvalRateLimitMax,
  message: 'Too many approval requests. Please try again later.',
})

module.exports = {
  createRateLimiter,
  authRateLimit,
  approvalRateLimit,
}
