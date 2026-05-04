import { createLongHash } from '$lib/editorLangUtils'
import type HistoryManager from '$lib/components/copilot/chat/HistoryManager.svelte'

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
// Chat IDs are paired from the user's existing saved chats on first mount.
export const sessionState = $state<{
	sessions: Session[]
	currentSessionId: string | undefined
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
	currentSessionId: undefined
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

let seedPromise: Promise<void> | undefined

// One-shot pairing of the user's two most-recently-modified saved chats with
// the two seeded sessions. Idempotent across all callers / SessionWrappers.
export function ensureChatIdsSeeded(historyManager: HistoryManager): Promise<void> {
	if (!seedPromise) {
		seedPromise = (async () => {
			try {
				await historyManager.init()
				const pastChats = historyManager.getPastChats()
				for (let i = 0; i < Math.min(sessionState.sessions.length, pastChats.length); i++) {
					if (!sessionState.sessions[i].chatId) {
						sessionState.sessions[i].chatId = pastChats[i].id
					}
				}
			} catch (e) {
				console.error('Failed to seed chat ids from history', e)
			}
		})()
	}
	return seedPromise
}
