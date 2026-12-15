'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { endAdminSession, isAdmin, startAdminSession } from '@/lib/portfolio-admin'
import { getStore } from '@/lib/portfolio-store'

export async function login(form: FormData) {
  redirect(await startAdminSession(form.get('password')) ? '/admin' : '/admin?error=1')
}

export async function logout() {
  await endAdminSession()
  redirect('/admin')
}

export async function moderate(form: FormData) {
  if (!await isAdmin()) redirect('/admin')
  const id = Number(form.get('id'))
  const action = form.get('action')
  if (!Number.isSafeInteger(id) || id < 1) return
  const db = getStore()
  if (action === 'approve') db?.prepare('UPDATE comments SET approved = 1 WHERE id = ?').run(id)
  if (action === 'delete') db?.prepare('DELETE FROM comments WHERE id = ?').run(id)
  revalidatePath('/admin')
}
