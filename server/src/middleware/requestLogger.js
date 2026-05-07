const pinoHttp = require('pino-http')
const logger = require('../logger')

const requestLogger = pinoHttp({
  logger,
  customLogLevel(req, res, err) {
    if (err || res.statusCode >= 500) return 'error'
    if (res.statusCode >= 400) return 'warn'
    return 'info'
  },
  serializers: {
    req(req) {
      return {
        method: req.method,
        url: req.url,
        id: req.id,
      }
    },
    res(res) {
      return {
        statusCode: res.statusCode,
      }
    },
  },
})

module.exports = requestLogger
