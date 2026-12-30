import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { loadCompanies, type Company } from './data/companies'
import { Directory } from './components/Directory'
import logo from './logo.svg'
import '@fontsource-variable/inter'
import './style.css'

function App() {
  const [companies, setCompanies] = useState<Company[]>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    loadCompanies().then(setCompanies).catch(() => setFailed(true))
  }, [])

  return <>
    <header>
      <strong><img src={logo} alt="" width="30" height="30" />FileSure</strong>
      <span>Company directory</span>
      {companies && <small>{companies.length} records</small>}
    </header>
    <main>
      <h1>Company search</h1>
      {companies ? <Directory companies={companies} /> : failed ?
        <div className="notice" role="alert">
          <h2>Couldn’t open the directory</h2>
          <p>The company data couldn’t be loaded or verified. Reload the page to try again.</p>
          <button onClick={() => location.reload()}>Reload directory</button>
        </div> : <p role="status">Loading company records…</p>}
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
