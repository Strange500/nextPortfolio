import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cookies } from 'next/headers'
import { stateDirectory } from './portfolio-store'

const maxAge = 8 * 60 * 60
const cookie = 'portfolio-admin'
const cookieOptions = {
  path: '/admin',
  secure: process.env.NODE_ENV === 'production',
  httpOnly: true,
  sameSite: 'strict' as const
}

export function adminSecret() {
  const directory = process.env.CREDENTIALS_DIRECTORY
  const fromEnvironment = process.env.PORTFOLIO_ADMIN_PASSWORD
  if (fromEnvironment) return fromEnvironment.length >= 24 ? fromEnvironment : null
  const state = stateDirectory()
  const configuredFile = process.env.PORTFOLIO_ADMIN_PASSWORD_FILE
  const files = configuredFile ? [configuredFile] : [
    directory && join(directory, 'portfolio-admin-password'),
    state && join(state, 'admin-password')
  ]
  for (const file of files) {
    if (!file) continue
    try {
      const secret = readFileSync(file, 'utf8').trimEnd()
      return secret.length >= 24 ? secret : null
    } catch {
      // On a Home Manager service, the password can live with its private state.
    }
  }
  return null
}

function digest(value: string) {
  return createHash('sha256').update(value).digest()
}

function signature(expires: string, secret: string) {
  return createHmac('sha256', secret).update(`portfolio-admin:${expires}`).digest('hex')
}

export async function isAdmin() {
  const secret = adminSecret()
  if (!secret) return false
  const token = (await cookies()).get(cookie)?.value
  const parts = token && /^(\d{10})\.([a-f0-9]{64})$/.exec(token)
  return Boolean(parts && Number(parts[1]) > Math.floor(Date.now() / 1000) &&
    timingSafeEqual(Buffer.from(parts[2], 'hex'), Buffer.from(signature(parts[1], secret), 'hex')))
}

export async function startAdminSession(password: unknown) {
  const secret = adminSecret()
  if (!secret || typeof password !== 'string' || password.length > 1024 ||
      !timingSafeEqual(digest(password), digest(secret))) return false

  const expires = String(Math.floor(Date.now() / 1000) + maxAge)
  const jar = await cookies()
  jar.set(cookie, `${expires}.${signature(expires, secret)}`, {
    ...cookieOptions,
    maxAge
  })
  return true
}

export async function endAdminSession() {
  const jar = await cookies()
  jar.set(cookie, '', { ...cookieOptions, maxAge: 0 })
}
