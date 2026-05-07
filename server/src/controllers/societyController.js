const societyService = require('../services/societyService')

async function createSociety(req, res) {
  try {
    const result = await societyService.createSociety(req.body)
    return res.status(201).json(result)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
}

async function listSocieties(req, res) {
  try {
    const societies = await societyService.listSocieties()
    return res.json(societies)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function getSociety(req, res) {
  try {
    const society = await societyService.getSociety(req.params.societyId)
    if (!society) {
      return res.status(404).json({ error: 'Society not found' })
    }
    return res.json(society)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

module.exports = {
  createSociety,
  listSocieties,
  getSociety,
}
