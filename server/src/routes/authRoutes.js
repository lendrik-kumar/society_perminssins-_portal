const express = require('express')
const authController = require('../controllers/authController')
const { authRateLimit } = require('../middleware/rateLimit')
const { authRequired, requireRole } = require('../middleware/auth')

const router = express.Router()

router.post('/register', authRateLimit, authController.register)
router.post('/login', authRateLimit, authController.login)
router.post('/admin/create-user', authRequired, requireRole(['admin']), authRateLimit, authController.createUserByAdmin)

module.exports = router
