'use client'

import { useEffect, useState } from 'react'

type Deployment = { revision: string; deployedAt: string }
let deploymentRequest: Promise<Deployment | null> | undefined

export default function DeploymentInfo({ lang }: { lang: string }) {
  const [deployment, setDeployment] = useState<Deployment | null>(null)
  useEffect(() => {
    let active = true
    deploymentRequest ??= fetch('/api/deployment', { cache: 'no-store' })
      .then(response => response.ok ? response.json() as Promise<Deployment | null> : null)
      .catch(() => null)
    void deploymentRequest.then(data => {
      if (active) setDeployment(data)
    })
    return () => { active = false }
  }, [])

  if (!deployment) return null
  const fr = lang === 'fr'
  const date = new Intl.DateTimeFormat(fr ? 'fr-FR' : 'en-GB', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Paris'
  }).format(new Date(deployment.deployedAt))

  return (
    <small className='portfolio-deployment'>
      {fr ? 'Déployé le ' : 'Deployed '}
      <time dateTime={deployment.deployedAt}>{date} (Paris)</time>{' · '}
      <a href={`https://github.com/Strange500/nextPortfolio/commit/${deployment.revision}`}>
        <code>{deployment.revision.slice(0, 7)}</code> ↗
      </a>
    </small>
  )
}
