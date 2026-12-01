export type PresenceUser = {
  userId: string
  name: string
  email: string
  roleName: string
  lastSeen: number
}

const ONLINE_THRESHOLD_MS = 2 * 60 * 1000

const presenceStore = new Map<string, PresenceUser>()

function pruneStale(now: number) {
  for (const [userId, entry] of presenceStore) {
    if (now - entry.lastSeen > ONLINE_THRESHOLD_MS) {
      presenceStore.delete(userId)
    }
  }
}

export function touchPresence(user: Omit<PresenceUser, "lastSeen">) {
  const now = Date.now()
  presenceStore.set(user.userId, { ...user, lastSeen: now })
  pruneStale(now)
}

export function getOnlineUsers(): PresenceUser[] {
  const now = Date.now()
  pruneStale(now)
  return Array.from(presenceStore.values())
    .filter((entry) => now - entry.lastSeen <= ONLINE_THRESHOLD_MS)
    .sort((a, b) => a.name.localeCompare(b.name, "es"))
}
