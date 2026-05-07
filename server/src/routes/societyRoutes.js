const express = require('express')
const societyController = require('../controllers/societyController')
const { authRequired, requireRole } = require('../middleware/auth')

const router = express.Router()

router.get('/', authRequired, societyController.listSocieties)
router.get('/:societyId', authRequired, societyController.getSociety)
router.post('/', authRequired, requireRole(['admin']), societyController.createSociety)

module.exports = router
