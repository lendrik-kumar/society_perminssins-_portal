const resourceService = require('../services/resourceService')

async function createVenue(req, res) {
  try {
    const result = await resourceService.createVenue(req.body)
    return res.status(201).json(result)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
}

async function listVenues(req, res) {
  try {
    const venues = await resourceService.listVenues()
    return res.json(venues)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function createResource(req, res) {
  try {
    const result = await resourceService.createResource(req.body)
    return res.status(201).json(result)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
}

async function listResources(req, res) {
  try {
    const resources = await resourceService.listResources()
    return res.json(resources)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function allocateResource(req, res) {
  try {
    const result = await resourceService.allocateResource({
      ...req.body,
      eventId: Number(req.params.eventId),
    })
    return res.status(201).json(result)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
}

module.exports = {
  createVenue,
  listVenues,
  createResource,
  listResources,
  allocateResource,
}
