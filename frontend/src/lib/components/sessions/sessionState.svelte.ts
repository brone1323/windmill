import { BROWSER } from 'esm-env'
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

const STORAGE_KEY = 'windmill_sessions'

const now = Date.now()
const defaultSessions: Session[] = [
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
]

function loadSessions(): Session[] {
	if (!BROWSER) return defaultSessions
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		if (raw) {
			const parsed = JSON.parse(raw)
			if (Array.isArray(parsed) && parsed.length > 0) return parsed as Session[]
		}
	} catch (e) {
		console.error('Failed to load sessions from localStorage', e)
	}
	return defaultSessions
}

export const sessionState = $state<{
	sessions: Session[]
	currentSessionId: string | undefined
}>({
	sessions: loadSessions(),
	currentSessionId: undefined
})

export function persistSessions() {
	if (!BROWSER) return
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify($state.snapshot(sessionState.sessions)))
	} catch (e) {
		console.error('Failed to persist sessions', e)
	}
}

export function findSessionByName(name: string): Session | undefined {
	return sessionState.sessions.find((s) => s.name === name)
}

export function createSession(): Session {
	const existingNumbers = sessionState.sessions
		.map((s) => /^session-(\d+)$/.exec(s.name)?.[1])
		.map((n) => (n ? parseInt(n, 10) : 0))
	const next = (existingNumbers.length ? Math.max(...existingNumbers) : 0) + 1
	const session: Session = {
		id: createLongHash(),
		name: `session-${next}`,
		createdAt: Date.now()
	}
	sessionState.sessions = [session, ...sessionState.sessions]
	sessionState.currentSessionId = session.id
	persistSessions()
	return session
}

export function selectSession(id: string) {
	sessionState.currentSessionId = id
}

export function setSessionChatId(sessionId: string, chatId: string) {
	const s = sessionState.sessions.find((x) => x.id === sessionId)
	if (s && s.chatId !== chatId) {
		s.chatId = chatId
		persistSessions()
	}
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
				let mutated = false
				for (let i = 0; i < Math.min(sessionState.sessions.length, pastChats.length); i++) {
					if (!sessionState.sessions[i].chatId) {
						sessionState.sessions[i].chatId = pastChats[i].id
						mutated = true
					}
				}
				if (mutated) persistSessions()
			} catch (e) {
				console.error('Failed to seed chat ids from history', e)
			}
		})()
	}
	return seedPromise
}
