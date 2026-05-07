import { useMemo, useState } from 'react'
import { adminApi } from '../api/index'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Database, Play, Trash2 } from 'lucide-react'

const SAMPLE_QUERIES = [
  'SELECT * FROM Society LIMIT 10;',
  'SELECT event_id, event_name, current_status FROM Event ORDER BY submission_date DESC LIMIT 10;',
  "UPDATE Member SET status = 'inactive' WHERE member_id = 1;",
  'SHOW TABLES;',
]

function ResultTable({ title, result }) {
  const columns = result?.columns || []
  const rows = result?.rows || []

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{title}</p>
        <span className="text-xs font-sans text-inkMuted">{rows.length} rows</span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="min-w-full text-xs font-sans">
          <thead>
            <tr className="border-b border-line bg-surfaceStrong text-inkMuted">
              {columns.map((col) => (
                <th key={col} className="px-3 py-2 text-left font-semibold">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index} className="border-b border-line/50 last:border-0 hover:bg-accentSoft/30 transition-colors">
                {columns.map((col) => (
                  <td key={col} className="px-3 py-2 text-inkMuted">
                    {row?.[col] === null || row?.[col] === undefined ? '—' : String(row[col])}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={Math.max(columns.length, 1)} className="px-3 py-6 text-center text-inkMuted">
                  No rows returned.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function WriteSummary({ result }) {
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3 text-sm font-sans">
      <div className="flex flex-wrap items-center gap-4">
        <span className="font-semibold">Write result</span>
        <span className="text-inkMuted">Affected: {result?.affectedRows ?? 0}</span>
        {result?.insertId ? <span className="text-inkMuted">Insert ID: {result.insertId}</span> : null}
        {result?.message ? <span className="text-inkMuted">{result.message}</span> : null}
      </div>
    </div>
  )
}

export default function SqlRunnerTab() {
  const [sql, setSql] = useState('')
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])

  const canRun = sql.trim().length > 0
  const lastRun = history[0]

  const warnings = useMemo(() => {
    const text = sql.trim().toLowerCase()
    if (!text) return []
    const flags = []
    if (text.startsWith('drop ') || text.startsWith('truncate ')) {
      flags.push('Destructive statement detected. Double-check before running.')
    }
    if (text.startsWith('delete ') || text.startsWith('update ')) {
      flags.push('Write operation detected. Ensure WHERE clause is correct.')
    }
    return flags
  }, [sql])

  const handleRun = async () => {
    setRunning(true)
    setError('')
    try {
      const res = await adminApi.runSql(sql)
      setResult(res.data)
      setHistory((prev) => [{ sql: sql.trim(), ranAt: new Date().toISOString(), result: res.data }, ...prev].slice(0, 8))
    } catch (err) {
      setError(err.response?.data?.error || 'SQL execution failed')
    } finally {
      setRunning(false)
    }
  }

  const handleClear = () => {
    setSql('')
    setResult(null)
    setError('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">SQL Runner</h2>
          <p className="text-sm font-sans text-inkMuted">Direct database access for admin maintenance and debugging.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-sans text-inkMuted">
          <Database className="w-4 h-4" />
          {lastRun ? `Last run ${new Date(lastRun.ranAt).toLocaleString()}` : 'No runs yet'}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-1">
          <CardTitle className="text-base">Query Editor</CardTitle>
          <CardDescription className="font-sans text-xs">Execute SQL statements against the live database.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {SAMPLE_QUERIES.map((q) => (
              <button
                key={q}
                type="button"
                className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-sans text-inkMuted hover:text-ink hover:border-accent/40 transition-colors"
                onClick={() => setSql(q)}
              >
                {q.slice(0, 36)}{q.length > 36 ? '…' : ''}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-line bg-surfaceStrong/60 p-3">
            <textarea
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              rows={8}
              placeholder="Write SQL here..."
              className="w-full resize-none bg-transparent text-sm font-sans text-ink focus:outline-none"
            />
          </div>

          {warnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-sans text-amber-800">
              {warnings.map((warning) => (
                <p key={warning}>{warning}</p>
              ))}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-sans text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-sans text-inkMuted">
              {result ? `Last query: ${result.statementType.toUpperCase()} · ${result.durationMs}ms` : 'Ready to run'}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={handleClear} id="btn-sql-clear">
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </Button>
              <Button size="sm" onClick={handleRun} disabled={!canRun || running} id="btn-sql-run">
                <Play className="w-3.5 h-3.5" /> {running ? 'Running…' : 'Run SQL'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Result</CardTitle>
            <CardDescription className="font-sans text-xs">{result.statementType.toUpperCase()} · {result.durationMs}ms</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {result.type === 'write' && <WriteSummary result={result} />}
            {result.type === 'rows' && <ResultTable title="Rows" result={result} />}
            {result.type === 'result_sets' && (
              <div className="space-y-4">
                {result.resultSets.map((set, index) => (
                  <ResultTable key={index} title={`Result set ${index + 1}`} result={set} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Queries</CardTitle>
            <CardDescription className="font-sans text-xs">Last {history.length} statements executed.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {history.map((item) => (
              <button
                key={item.ranAt}
                type="button"
                onClick={() => setSql(item.sql)}
                className="w-full rounded-xl border border-line bg-white px-4 py-2 text-left text-xs font-sans text-inkMuted hover:text-ink hover:border-accent/40 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-semibold text-ink">{item.sql.slice(0, 90)}{item.sql.length > 90 ? '…' : ''}</span>
                  <span>{new Date(item.ranAt).toLocaleString()}</span>
                </div>
              </button>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
