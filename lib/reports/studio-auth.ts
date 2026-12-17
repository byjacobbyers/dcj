import 'server-only'

/**
 * Gate for the reports data endpoint, which serves payment-adjacent data.
 * The Studio Reports tool sends the signed-in editor's Sanity token; we
 * verify it against this project's `users/me` endpoint, which only resolves
 * a user with a role for tokens that belong to a member of this project.
 * Verified tokens are cached briefly to avoid a Sanity round trip per click.
 */

type SanityMe = {
  id?: string | null
  role?: string | null
  roles?: Array<unknown>
}

const verified = new Map<string, number>()
const TTL_MS = 5 * 60 * 1000

export async function isStudioMember(token: string | null | undefined): Promise<boolean> {
  if (!token) return false
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  if (!projectId) return false

  const now = Date.now()
  const until = verified.get(token)
  if (until && until > now) return true

  let user: SanityMe | null = null
  try {
    const res = await fetch(`https://${projectId}.api.sanity.io/v2021-06-07/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
    if (!res.ok) return false
    user = (await res.json()) as SanityMe
  } catch {
    return false
  }

  const hasRole = Boolean(user?.role) || (Array.isArray(user?.roles) && user.roles.length > 0)
  const ok = Boolean(user?.id) && hasRole
  if (ok) {
    for (const [key, expiry] of verified) {
      if (expiry <= now) verified.delete(key)
    }
    verified.set(token, now + TTL_MS)
  }
  return ok
}
