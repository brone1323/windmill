<script lang="ts">
	import { Button } from '$lib/components/common'
	import { Plus } from 'lucide-svelte'
	import { twMerge } from 'tailwind-merge'
	import { goto } from '$lib/navigation'
	import { createSession, selectSession, sessionState, type Session } from './sessionState.svelte'

	interface Props {
		isCollapsed?: boolean
	}

	let { isCollapsed = false }: Props = $props()

	async function activate(session: Session) {
		selectSession(session.id)
		await goto(`/sessions?session_name=${encodeURIComponent(session.name)}`)
	}

	async function createAndOpen() {
		await activate(createSession())
	}
</script>

{#if !isCollapsed}
	<div class="px-2 pt-3 pb-2 flex flex-col gap-1 border-b border-light dark:border-gray-700">
		<div class="flex flex-row items-center justify-between pl-1 pr-0.5">
			<div class="text-secondary text-[0.5rem] uppercase">Sessions</div>
			<Button
				variant="subtle"
				size="xs2"
				iconOnly
				startIcon={{ icon: Plus }}
				on:click={createAndOpen}
				title="New session"
			/>
		</div>
		<div class="flex flex-col gap-0.5">
			{#each sessionState.sessions as session (session.id)}
				<button
					type="button"
					onclick={() => activate(session)}
					class={twMerge(
						'text-left text-xs text-secondary hover:bg-surface-hover rounded px-2 py-1 truncate',
						session.id === sessionState.currentSessionId ? 'bg-surface-hover text-primary' : ''
					)}
				>
					{session.summary ?? 'Untitled session'}
				</button>
			{/each}
		</div>
	</div>
{/if}
