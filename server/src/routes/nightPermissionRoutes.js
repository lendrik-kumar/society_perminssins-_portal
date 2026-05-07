const express = require('express')
const nightPermissionController = require('../controllers/nightPermissionController')
const { authRequired, requireRole } = require('../middleware/auth')
const { approvalRateLimit } = require('../middleware/rateLimit')

const router = express.Router()

router.get('/', authRequired, nightPermissionController.listNightPermissions)
router.get('/:permissionId/approvals', authRequired, nightPermissionController.getNightPermissionApprovals)
router.post('/', authRequired, nightPermissionController.submitNightPermission)
router.post(
  '/:permissionId/approve',
  authRequired,
  approvalRateLimit,
  requireRole(['office_bearer', 'faculty_advisor']),
  nightPermissionController.approveNightPermission
)

module.exports = router
