const reportService = require('../services/reportService')

async function eventStats(req, res) {
  try {
    const result = await reportService.getEventStatsBySociety()
    return res.json(result)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function approvalStats(req, res) {
  try {
    const result = await reportService.getApprovalStatsByLevel()
    return res.json(result)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function monthlyReport(req, res) {
  try {
    const { societyId } = req.params
    const { month } = req.query
    if (!month) return res.status(400).json({ error: 'month is required (YYYY-MM)' })
    const result = await reportService.getMonthlyEventReport({ societyId, month })
    return res.json(result)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function dashboardStats(req, res) {
  try {
    const result = await reportService.getDashboardStats()
    return res.json(result)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function recentActivity(req, res) {
  try {
    const result = await reportService.getRecentActivity()
    return res.json(result)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function approvalTimeStats(req, res) {
  try {
    const result = await reportService.getApprovalTimeStats()
    return res.json(result)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function topSocieties(req, res) {
  try {
    const minEvents = Number(req.query.minEvents) || 1
    const result = await reportService.getTopSocietiesByEvents(minEvents)
    return res.json(result)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

module.exports = {
  eventStats,
  approvalStats,
  monthlyReport,
  dashboardStats,
  recentActivity,
  approvalTimeStats,
  topSocieties,
}
