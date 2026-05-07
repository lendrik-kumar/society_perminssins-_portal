const db = require('../db/database')

function getColumnsFromRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return []
  const first = rows[0]
  if (!first || typeof first !== 'object' || Array.isArray(first)) return []
  return Object.keys(first)
}

function getColumns(fields, rows) {
  if (Array.isArray(fields) && fields.length > 0) {
    return fields.map((field) => field.name)
  }
  return getColumnsFromRows(rows)
}

function formatResult(rows, fields) {
  if (Array.isArray(rows)) {
    const hasResultSets = rows.some((set) => Array.isArray(set))
    if (hasResultSets) {
      const resultSets = rows
        .map((set, index) => {
          if (!Array.isArray(set)) return null
          const fieldSet = Array.isArray(fields?.[index]) ? fields[index] : fields
          return {
            columns: getColumns(fieldSet, set),
            rows: set,
            rowCount: set.length,
          }
        })
        .filter(Boolean)

      return {
        type: 'result_sets',
        resultSets,
        resultSetCount: resultSets.length,
        rowCount: resultSets.reduce((sum, set) => sum + (set?.rowCount || 0), 0),
      }
    }

    return {
      type: 'rows',
      columns: getColumns(fields, rows),
      rows,
      rowCount: rows.length,
    }
  }

  return {
    type: 'write',
    affectedRows: rows?.affectedRows ?? 0,
    insertId: rows?.insertId ?? null,
    warningStatus: rows?.warningStatus ?? 0,
    message: rows?.message || null,
  }
}

function getStatementType(sql) {
  const keyword = String(sql).trim().split(/\s+/)[0]?.toLowerCase()
  return keyword || 'unknown'
}

async function runSql(sql) {
  const startedAt = Date.now()
  const [rows, fields] = await db.query(sql)
  const durationMs = Date.now() - startedAt
  return {
    sql,
    statementType: getStatementType(sql),
    durationMs,
    ...formatResult(rows, fields),
  }
}

module.exports = {
  runSql,
}
