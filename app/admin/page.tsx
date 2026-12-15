import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { adminSecret, isAdmin } from '@/lib/portfolio-admin'
import { getStore, type Comment } from '@/lib/portfolio-store'
import { getPostBySlug } from '@/lib/blog'
import { login, logout, moderate } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Administration du portfolio',
  robots: { index: false, follow: false }
}

type DailyRow = { day: string; views: number }
type PageRow = { path: string; views: number; reads: number }
type SourceRow = { source: string; views: number }

const number = new Intl.NumberFormat('fr-FR')

function articleLabel(path: string) {
  const [, lang, , slug] = path.split('/')
  return getPostBySlug(slug, lang)?.title || path
}

export default async function AdminPage({
  searchParams
}: { searchParams: Promise<{ error?: string; days?: string; comments?: string; page?: string }> }) {
  if (!adminSecret()) notFound()
  const params = await searchParams
  if (!await isAdmin()) return (
    <main className='portfolio-admin' lang='fr'>
      <h1>Administration</h1>
      <form className='portfolio-form' action={login}>
        <label>Mot de passe<input type='password' name='password' required autoComplete='current-password' /></label>
        {params.error && <p role='alert'>Mot de passe incorrect.</p>}
        <div><button type='submit'>Se connecter</button></div>
      </form>
    </main>
  )

  const db = getStore()
  const days = params.days === '7' ? 7 : params.days === '90' ? 90 : 30
  const start = new Date()
  start.setUTCDate(start.getUTCDate() - days + 1)
  const since = start.toISOString().slice(0, 10)
  const pages = db?.prepare(`
    SELECT path, SUM(views) AS views, SUM(reads) AS reads FROM traffic
    WHERE day >= ? GROUP BY path ORDER BY views DESC, path
  `).all(since) as PageRow[] | undefined
  const dailyRows = db?.prepare(`
    SELECT day, SUM(views) AS views FROM traffic
    WHERE day >= ? GROUP BY day ORDER BY day
  `).all(since) as DailyRow[] | undefined
  const sources = db?.prepare(`
    SELECT source, SUM(views) AS views FROM traffic
    WHERE day >= ? AND views > 0 GROUP BY source ORDER BY views DESC LIMIT 10
  `).all(since) as SourceRow[] | undefined
  const approved = params.comments === 'approved'
  const count = Number(db?.prepare('SELECT COUNT(*) AS count FROM comments WHERE approved = ?')
    .get(Number(approved))?.count ?? 0)
  const pageSize = 25
  const lastPage = Math.max(1, Math.ceil(count / pageSize))
  const currentPage = Math.min(lastPage, Math.max(1, Number.parseInt(params.page || '1', 10) || 1))
  const comments = db?.prepare(`
    SELECT * FROM comments WHERE approved = ? ORDER BY id DESC LIMIT ? OFFSET ?
  `).all(Number(approved), pageSize, (currentPage - 1) * pageSize) as Comment[] | undefined
  const pendingCount = Number(db?.prepare('SELECT COUNT(*) AS count FROM comments WHERE approved = 0')
    .get()?.count ?? 0)
  const total = dailyRows?.reduce((sum, day) => sum + day.views, 0) ?? 0
  const maximum = Math.max(1, ...(dailyRows?.map(day => day.views) || []))
  const articlePages = pages?.filter(page => /^\/(en|fr)\/blog\//.test(page.path))
  const daysWithViews = new Map(dailyRows?.map(row => [row.day, row.views]))
  const query = `?days=${days}`
  const commentPage = (page: number) => `${query}${approved ? '&comments=approved' : ''}&page=${page}`

  return (
    <main className='portfolio-admin' lang='fr'>
      <header className='portfolio-admin-header'>
        <h1>Administration</h1>
        <form action={logout}><button type='submit'>Se déconnecter</button></form>
      </header>
      {!db && <p role='status'>Le stockage persistant du portfolio doit être configuré sur le serveur.</p>}
      <nav className='portfolio-admin-tabs' aria-label='Période'>
        {[7, 30, 90].map(period => (
          <Link key={period} href={`?days=${period}`} aria-current={period === days ? 'true' : undefined}>
            {period} jours
          </Link>
        ))}
      </nav>
      <section>
        <h2>Trafic</h2>
        <p><strong>{number.format(total)}</strong> vues sur {days} jours</p>
        <p className='portfolio-muted'>Comptage agrégé, en jours UTC. Une vue correspond à une ouverture de page.</p>
        {total > 0 && (
          <div className='portfolio-chart' role='img' aria-label='Vues quotidiennes sur la période'>
            {Array.from({ length: days }, (_, index) => {
              const date = new Date(start)
              date.setUTCDate(date.getUTCDate() + index)
              const key = date.toISOString().slice(0, 10)
              const views = daysWithViews.get(key) ?? 0
              return <span key={key} title={`${key} · ${views} vues`} style={{ height: `${Math.max(1, views / maximum * 100)}%` }} />
            })}
          </div>
        )}
        {pages?.length ? (
          <div className='portfolio-table'>
            <table><caption>Pages les plus consultées</caption>
              <thead><tr><th>Page</th><th>Vues</th></tr></thead>
              <tbody>{pages.slice(0, 10).map(page => (
                <tr key={page.path}><td><Link href={page.path}>{page.path}</Link></td><td>{number.format(page.views)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p>Aucune vue sur cette période.</p>}
        {sources?.length ? (
          <div className='portfolio-table'>
            <table><caption>Principales sources</caption>
              <thead><tr><th>Source</th><th>Vues</th></tr></thead>
              <tbody>{sources.map(({ source, views }) => (
                <tr key={source}><td>{source === 'internal' ? 'Navigation interne' : source === 'direct' ? 'Directe ou inconnue' : source}</td><td>{number.format(views)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : null}
      </section>
      <section>
        <h2>Articles</h2>
        <p className='portfolio-muted'>La fin de lecture indique que le bas de l’article est entré dans l’écran.</p>
        {articlePages?.length ? (
          <div className='portfolio-table'>
            <table>
              <thead><tr><th>Article</th><th>Langue</th><th>Vues</th><th>Fin de lecture</th></tr></thead>
              <tbody>{articlePages.map(page => (
                <tr key={page.path}>
                  <td><Link href={page.path}>{articleLabel(page.path)}</Link></td>
                  <td>{page.path.split('/')[1].toUpperCase()}</td>
                  <td>{number.format(page.views)}</td>
                  <td>{page.views ? `${Math.min(100, Math.round(100 * page.reads / page.views))} %` : '—'}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p>Aucune lecture sur cette période.</p>}
      </section>
      <section>
        <h2>Commentaires</h2>
        <nav className='portfolio-admin-tabs' aria-label='Statut des commentaires'>
          <Link href={query} aria-current={approved ? undefined : 'true'}>En attente ({pendingCount})</Link>
          <Link href={`${query}&comments=approved`} aria-current={approved ? 'true' : undefined}>Publiés</Link>
        </nav>
        {comments?.length ? (
          <ul className='portfolio-comments-list'>
            {comments.map(comment => (
              <li key={comment.id}>
                <Link href={comment.path}>{articleLabel(comment.path)}</Link>
                <p><strong>{comment.author}</strong> · <time dateTime={comment.created_at}>
                  {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'Europe/Paris' })
                    .format(new Date(comment.created_at))}
                </time></p>
                <p>{comment.body}</p>
                <form action={moderate}>
                  <input type='hidden' name='id' value={comment.id} />
                  {comment.approved === 0 && <button name='action' value='approve'>Approuver</button>}
                  <button name='action' value='delete'>Supprimer</button>
                </form>
              </li>
            ))}
          </ul>
        ) : <p>Aucun commentaire {approved ? 'publié' : 'en attente'}.</p>}
        {lastPage > 1 && <nav className='portfolio-admin-tabs' aria-label='Pages de commentaires'>
          {currentPage > 1 && <Link href={commentPage(currentPage - 1)}>Page précédente</Link>}
          <span>{currentPage} / {lastPage}</span>
          {currentPage < lastPage && <Link href={commentPage(currentPage + 1)}>Page suivante</Link>}
        </nav>}
      </section>
    </main>
  )
}
