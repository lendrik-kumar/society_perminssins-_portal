const express = require('express')
const adminController = require('../controllers/adminController')
const { authRequired, requireRole } = require('../middleware/auth')

const router = express.Router()

router.post('/sql', authRequired, requireRole(['admin']), adminController.runSql)

module.exports = router
