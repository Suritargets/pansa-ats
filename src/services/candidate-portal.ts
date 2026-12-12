'use server'

/**
 * candidate-portal.ts
 * WAT:    Server Actions voor de candidate-portal — een kandidaat mag alleen zijn eigen
 *         gegevens lezen/wijzigen, altijd gescoped op `session.candidateId`.
 */

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/auth'
import { candidates } from '../../drizzle/schema'

export async function updateOwnContactInfo(formData: FormData): Promise<void> {
  const session = await requireSession(['candidate'], '/candidate')
  if (!session.candidateId) redirect('/candidate')

  const email = String(formData.get('email') ?? '').trim().slice(0, 200)
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect('/candidate/profile?error=email')

  await db
    .update(candidates)
    .set({
      phone: String(formData.get('phone') ?? '').trim().slice(0, 50) || null,
      email: email || null,
      address: String(formData.get('address') ?? '').trim().slice(0, 500) || null,
      updatedAt: new Date(),
    })
    .where(eq(candidates.id, session.candidateId))

  revalidatePath('/candidate/profile')
  redirect('/candidate/profile?saved=1')
}
