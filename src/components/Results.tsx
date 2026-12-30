import { useEffect, useState } from 'react'
import { Check, ChevronRight, Copy } from 'lucide-react'
import type { Hit } from '../search/rank'

const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

function capital(amount: number) {
  if (amount >= 1_00_00_000) return '₹' + amount / 1_00_00_000 + ' Cr'
  return '₹' + amount / 1_00_000 + ' L'
}

function CopyCin({ cin }: { cin: string }) {
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2400)
    return () => clearTimeout(timer)
  }, [message])

  async function copy() {
    try {
      await navigator.clipboard.writeText(cin)
      setMessage('Copied')
    } catch {
      setMessage('Select the CIN to copy it manually')
    }
  }

  return <div className="cin">
    <span>{cin}</span>
    <button onClick={copy} aria-label={'Copy CIN ' + cin} title="Copy CIN">
      {message === 'Copied' ? <Check size={16} /> : <Copy size={15} />}
    </button>
    <span className="feedback" role="status">{message}</span>
  </div>
}

function CompanyRow({ hit }: { hit: Hit }) {
  const [open, setOpen] = useState(false)
  const { name, oldName, companyNumber, state, incorporated, status, paidUpCapitalInr } = hit.company
  const detailsId = 'details-' + companyNumber
  return <>
    <tr className="company">
      <td className="identity">
        <button className="disclose" aria-expanded={open} aria-controls={open ? detailsId : undefined}
          onClick={() => setOpen(!open)}>
          {name}<span className="sr">, details for {companyNumber}</span>
          <ChevronRight size={17} />
        </button>
        <CopyCin cin={companyNumber} />
        {hit.approximate && <div className="reason">{hit.kind === 'suggestion' ? 'Approximate CIN match' : 'Approximate name match'}</div>}
        {hit.field === 'oldName' && <div className="reason">Formerly {hit.matchedValue}</div>}
      </td>
      <td className="state">{state}</td>
      <td className="date"><time dateTime={incorporated}>{date.format(new Date(incorporated))}</time></td>
      <td className="status"><span className="badge" data-status={status}>{status}</span></td>
      <td className="capital">{capital(paidUpCapitalInr)}</td>
    </tr>
    {open && <tr className="details" id={detailsId}><td colSpan={5}>
      <dl>
        <div><dt>Registered name</dt><dd>{name}</dd></div>
        <div><dt>Former name</dt><dd>{oldName ?? 'None recorded'}</dd></div>
        <div><dt>Paid-up capital</dt><dd>{rupees.format(paidUpCapitalInr)}</dd></div>
      </dl>
    </td></tr>}
  </>
}

export function Results({ hits }: { hits: Hit[] }) {
  return <table aria-label="Company search results">
    <thead><tr>
      <th scope="col">Company and CIN</th>
      <th scope="col">State</th>
      <th scope="col">Incorporated</th>
      <th scope="col">Status</th>
      <th scope="col">Paid-up capital</th>
    </tr></thead>
    <tbody>{hits.map(hit => <CompanyRow key={hit.company.companyNumber} hit={hit} />)}</tbody>
  </table>
}
