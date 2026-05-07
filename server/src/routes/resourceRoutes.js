const express = require('express')
const resourceController = require('../controllers/resourceController')
const { authRequired, requireRole } = require('../middleware/auth')

const router = express.Router()

router.get('/venues', authRequired, resourceController.listVenues)
router.post('/venues', authRequired, requireRole(['admin']), resourceController.createVenue)

router.get('/resources', authRequired, resourceController.listResources)
router.post('/resources', authRequired, requireRole(['admin']), resourceController.createResource)

router.post('/events/:eventId/resources', authRequired, requireRole(['admin']), resourceController.allocateResource)

module.exports = router
