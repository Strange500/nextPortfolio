'use client'

import { useEffect, useState, type FormEvent } from 'react'

type PublicComment = { id: number; author: string; body: string; created_at: string }

export default function ArticleComments({ lang, slug }: { lang: string; slug: string }) {
  const fr = lang === 'fr'
  const endpoint = `/api/comments/${lang}/${slug}`
  const [comments, setComments] = useState<PublicComment[] | null>(null)
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'rejected' | 'error'>('idle')

  useEffect(() => {
    const controller = new AbortController()
    void fetch(endpoint, { signal: controller.signal, cache: 'no-store' })
      .then(response => response.ok ? response.json() as Promise<PublicComment[]> : null)
      .then(items => { if (!controller.signal.aborted) setComments(items) })
      .catch(() => undefined)
    return () => controller.abort()
  }, [endpoint])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setStatus('sending')
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      if (response.status === 202) {
        form.reset()
        setStatus('sent')
      } else {
        setStatus(response.status === 429 ? 'rejected' : 'error')
      }
    } catch {
      setStatus('error')
    }
  }

  if (!comments) return null
  return (
    <section className='portfolio-comments' aria-labelledby='comments-title'>
      <h2 id='comments-title'>{fr ? 'Commentaires' : 'Comments'}</h2>
      {comments.length > 0 && (
        <ul className='portfolio-comments-list'>
          {comments.map(comment => (
            <li key={comment.id}>
              <strong>{comment.author}</strong>{' · '}
              <time dateTime={comment.created_at}>
                {new Intl.DateTimeFormat(fr ? 'fr-FR' : 'en-GB', {
                  dateStyle: 'medium', timeZone: 'Europe/Paris'
                }).format(new Date(comment.created_at))}
              </time>
              <p>{comment.body}</p>
            </li>
          ))}
        </ul>
      )}
      <form className='portfolio-form' onSubmit={submit}>
        <label>
          {fr ? 'Prénom ou pseudonyme' : 'Name or nickname'}
          <input name='author' required maxLength={40} autoComplete='nickname' />
        </label>
        <label>
          {fr ? 'Votre commentaire' : 'Your comment'}
          <textarea name='body' required maxLength={2000} rows={4} />
        </label>
        <div hidden>
          <label>Website<input name='website' tabIndex={-1} autoComplete='off' /></label>
        </div>
        <p className='portfolio-muted'>
          {fr
            ? 'Les commentaires approuvés sont publics. Évitez les informations personnelles.'
            : 'Approved comments are public. Please leave out personal information.'}
        </p>
        <div>
          <button type='submit' disabled={status === 'sending'}>
            {fr ? 'Envoyer pour modération' : 'Submit for moderation'}
          </button>
        </div>
        <p role='status'>
          {status === 'sent' && (fr ? 'Commentaire envoyé pour modération.' : 'Comment submitted for moderation.')}
          {status === 'rejected' && (fr ? 'Commentaire déjà envoyé ou limite atteinte.' : 'Comment already submitted or submission limit reached.')}
          {status === 'error' && (fr ? 'Envoi impossible. Réessayez plus tard.' : 'Could not submit. Try again later.')}
        </p>
      </form>
    </section>
  )
}
