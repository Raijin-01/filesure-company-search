import { useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import type { Company } from '../data/companies'
import type { Filters } from '../search/match'
import { normalize } from '../search/normalize'
import { createSearch, maxQueryLength } from '../search/search'
import { Results } from './Results'

const pageSize = 10

function Filter<T extends string>({ label, options, value, onChange }: {
  label: 'State' | 'Status'
  options: T[]
  value?: T
  onChange: (value?: T) => void
}) {
  return <div className="filter">
    <select aria-label={label} value={value ?? ''}
      onChange={e => onChange(options.find(option => option === e.target.value))}>
      <option value="">All {label === 'State' ? 'states' : 'statuses'}</option>
      {options.map(option => <option key={option}>{option}</option>)}
    </select>
    <ChevronDown size={16} />
  </div>
}

export function Directory({ companies }: { companies: Company[] }) {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<Filters>({})
  const [page, setPage] = useState(1)
  const input = useRef<HTMLInputElement>(null)
  const summary = useRef<HTMLHeadingElement>(null)
  const search = useMemo(() => createSearch(companies), [companies])
  const states = useMemo(() => [...new Set(companies.map(c => c.state))].sort(), [companies])
  const statuses = useMemo(() => [...new Set(companies.map(c => c.status))].sort(), [companies])
  const hits = useMemo(() => search(query, filters), [search, query, filters])
  const filtered = Boolean(filters.state || filters.status)
  const long = normalize(query).length > maxQueryLength
  const restricted = !hits.length && filtered && search(query).length > 0
  const pages = Math.ceil(hits.length / pageSize)
  const start = (page - 1) * pageSize

  function updateQuery(value: string) {
    setQuery(value)
    setPage(1)
  }

  function clear() {
    updateQuery('')
    input.current?.focus()
  }

  function updateFilters(next: Filters) {
    setFilters(next)
    setPage(1)
  }

  function reset() {
    updateFilters({})
    input.current?.focus()
  }

  function go(next: number) {
    setPage(next)
    summary.current?.focus({ preventScroll: true })
    summary.current?.scrollIntoView({ block: 'start' })
  }

  return <>
    <div role="search" className="controls">
      <div className="query">
        <Search size={22} />
        <input ref={input} type="search" aria-label="Company name or CIN"
          placeholder="Search by company name or CIN" autoComplete="off" spellCheck={false}
          value={query} onChange={e => updateQuery(e.target.value)}
          onKeyDown={e => { if (e.key === 'Escape') clear() }} />
        {query && <button aria-label="Clear search" onClick={clear}><X size={18} /></button>}
      </div>
      <Filter label="State" options={states} value={filters.state}
        onChange={state => updateFilters({ ...filters, state })} />
      <Filter label="Status" options={statuses} value={filters.status}
        onChange={status => updateFilters({ ...filters, status })} />
    </div>
    <div className="summary">
      <h2 ref={summary} tabIndex={-1} aria-live="polite" aria-atomic="true">
        {hits.length} {hits.length === 1 ? 'company' : 'companies'}
        {pages > 1 && <span className="sr">, page {page} of {pages}</span>}
      </h2>
      {filtered && <button className="reset" onClick={reset}>Reset filters</button>}
      {!!hits.length && <span className="order">{query.trim() ? 'Sorted by relevance' : 'Sorted by name'}</span>}
    </div>
    {hits.length ? <Results key={JSON.stringify([query, filters, page])} hits={hits.slice(start, start + pageSize)} /> :
      <section className="notice" role="status">
        <h2>{long ? 'Search text is too long' : restricted ? 'No companies match these filters' : 'No matching companies'}</h2>
        <p>{long ? 'Use up to ' + maxQueryLength + ' characters for a company name or CIN.'
          : restricted ? 'Reset the state and status to see matching companies.'
          : 'Check the spelling or try a shorter company name or a full CIN.'}</p>
        <button onClick={restricted ? reset : clear}>{restricted ? 'Show all matches' : 'Clear search'}</button>
      </section>}
    {pages > 1 && <nav aria-label="Results pages">
      <button disabled={page === 1} onClick={() => go(page - 1)}><ChevronLeft size={16} />Previous</button>
      <span>Page {page} of {pages}</span>
      <button disabled={page === pages} onClick={() => go(page + 1)}>Next<ChevronRight size={16} /></button>
    </nav>}
  </>
}
