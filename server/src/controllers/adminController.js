const adminService = require('../services/adminService')

async function runSql(req, res) {
  try {
    const sql = req.body?.sql
    if (!sql || typeof sql !== 'string' || !sql.trim()) {
      return res.status(400).json({ error: 'sql is required' })
    }

    const result = await adminService.runSql(sql)
    return res.json(result)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
}

module.exports = {
  runSql,
}
