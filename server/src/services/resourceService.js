const db = require('../db/database')

async function createVenue(payload) {
  const [result] = await db.query(
    `INSERT INTO Venue (venue_name, location, capacity, facilities, availability_status)
     VALUES (?, ?, ?, ?, ?)`,
    [
      payload.venueName,
      payload.location,
      payload.capacity,
      payload.facilities || null,
      payload.availabilityStatus || 'available'
    ]
  )
  return { venueId: result.insertId }
}

async function listVenues() {
  const [rows] = await db.query('SELECT * FROM Venue ORDER BY venue_name ASC')
  return rows
}

async function createResource(payload) {
  const [result] = await db.query(
    `INSERT INTO Resource (resource_name, resource_type, quantity_available, status)
     VALUES (?, ?, ?, ?)`,
    [
      payload.resourceName,
      payload.resourceType,
      payload.quantityAvailable,
      payload.status || 'available'
    ]
  )
  return { resourceId: result.insertId }
}

async function listResources() {
  const [rows] = await db.query('SELECT * FROM Resource ORDER BY resource_name ASC')
  return rows
}

async function allocateResource(payload) {
  const [result] = await db.query(
    `CALL sp_allocate_resources(?, ?, ?)`,
    [payload.eventId, payload.resourceId, payload.quantityAllocated]
  )
  return { success: true }
}

module.exports = {
  createVenue,
  listVenues,
  createResource,
  listResources,
  allocateResource,
}
