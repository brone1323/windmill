import { createLongHash } from '$lib/editorLangUtils'

export type SessionTarget = { kind: 'flow'; path: string }

export type Session = {
	id: string
	name: string
	chatId?: string
	target?: SessionTarget
	summary?: string
	createdAt: number
}

const now = Date.now()

// Step 1: in-memory only, seeded with 2 hardcoded flows for testing.
export const sessionState = $state<{
	sessions: Session[]
	currentSessionId: string | undefined
	seeded: boolean
}>({
	sessions: [
		{
			id: createLongHash(),
			name: 'session-1',
			summary: 'testing_flow',
			target: { kind: 'flow', path: 'u/guilhempw/testing_flow' },
			createdAt: now
		},
		{
			id: createLongHash(),
			name: 'session-2',
			summary: 'demo_groups',
			target: { kind: 'flow', path: 'u/guilhempw/demo_groups' },
			createdAt: now
		}
	],
	currentSessionId: undefined,
	seeded: true
})

export function findSessionByName(name: string): Session | undefined {
	return sessionState.sessions.find((s) => s.name === name)
}

export function createSession(): Session {
	const session: Session = {
		id: createLongHash(),
		name: `session-${sessionState.sessions.length + 1}`,
		createdAt: Date.now()
	}
	sessionState.sessions = [session, ...sessionState.sessions]
	sessionState.currentSessionId = session.id
	return session
}

export function selectSession(id: string) {
	sessionState.currentSessionId = id
}

// Kept as a no-op so existing callers (SessionPicker, /sessions/+page.svelte) don't break.
// Sessions are now hardcoded; nothing to fetch.
export async function seedFromWorkspace(_workspace: string) {
	// no-op
}
