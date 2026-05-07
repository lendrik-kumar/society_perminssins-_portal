const mysql = require('mysql2/promise')
const env = require('../config/env')
const logger = require('../logger')

const pool = mysql.createPool({
  host: env.dbHost,
  user: env.dbUser,
  password: env.dbPassword,
  database: env.dbName,
  port: env.dbPort,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
})

function logQuery(type, sql, values) {
  const query = typeof sql === 'string' ? sql : sql?.sql
  const cleanedQuery = query?.replace(/\s+/g, ' ').trim()
  const bindCount = Array.isArray(values) ? values.length : 0
  logger.debug({ type, query: cleanedQuery, bindCount }, 'SQL executed')
}

const originalQuery = pool.query
pool.query = async function (sql, values) {
  logQuery('pool.query', sql, values)
  return originalQuery.apply(this, arguments)
}

const originalExecute = pool.execute
pool.execute = async function (sql, values) {
  logQuery('pool.execute', sql, values)
  return originalExecute.apply(this, arguments)
}

const originalGetConnection = pool.getConnection
pool.getConnection = async function () {
  const connection = await originalGetConnection.apply(this, arguments)

  if (!connection._isPatchedForLogging) {
    const originalConnQuery = connection.query
    connection.query = async function (sql, values) {
      logQuery('connection.query', sql, values)
      return originalConnQuery.apply(this, arguments)
    }

    const originalConnExecute = connection.execute
    connection.execute = async function (sql, values) {
      logQuery('connection.execute', sql, values)
      return originalConnExecute.apply(this, arguments)
    }

    connection._isPatchedForLogging = true
  }

  return connection
}

module.exports = pool
