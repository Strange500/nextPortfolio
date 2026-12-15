export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' ||
      process.env.NEXT_PHASE === 'phase-production-build') return
  const { recordDeployment } = await import('./lib/portfolio-store')
  try {
    recordDeployment()
  } catch (error) {
    console.error('Cannot record the portfolio activation:', error)
  }
}
