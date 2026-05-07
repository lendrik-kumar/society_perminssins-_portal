function toPositiveInt(value, fieldName) {
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${fieldName} must be a positive integer`)
  }
  return parsed
}

function toNonNegativeNumber(value, fieldName) {
  const parsed = Number(value)
  if (Number.isNaN(parsed) || parsed < 0) {
    throw new Error(`${fieldName} must be a non-negative number`)
  }
  return parsed
}

function requireFields(body, fields) {
  for (const field of fields) {
    if (body?.[field] === undefined || body?.[field] === null || body?.[field] === '') {
      throw new Error(`${field} is required`)
    }
  }
}

module.exports = {
  toPositiveInt,
  toNonNegativeNumber,
  requireFields,
}
