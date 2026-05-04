<script lang="ts">
	import { onDestroy, onMount, setContext, untrack } from 'svelte'
	import { Pane, Splitpanes } from 'svelte-splitpanes'
	import AIChat from '$lib/components/copilot/chat/AIChat.svelte'
	import { AIChatManager } from '$lib/components/copilot/chat/AIChatManager.svelte'
	import { workspaceStore } from '$lib/stores'
	import { loadCopilot } from '$lib/aiStore'
	import FlowEditorEmbed from './FlowEditorEmbed.svelte'
	import { ensureChatIdsSeeded, findSessionByName } from './sessionState.svelte'

	let { sessionName }: { sessionName: string } = $props()

	const session = $derived(findSessionByName(sessionName))

	const manager = new AIChatManager()
	setContext<AIChatManager>('aiChatManager', manager)

	onMount(async () => {
		await manager.historyManager.init()
		await ensureChatIdsSeeded(manager.historyManager)

		const s = untrack(() => session)
		if (!s) return
		if (s.chatId) {
			manager.historyManager.setCurrentChatId(s.chatId)
			await manager.loadPastChat(s.chatId)
		} else {
			s.chatId = manager.historyManager.getCurrentChatId()
		}
	})

	$effect(() => {
		if ($workspaceStore) {
			loadCopilot($workspaceStore)
		}
	})

	onDestroy(() => {
		manager.cancel('SessionWrapper destroyed')
		manager.historyManager.close()
	})
</script>

<Splitpanes horizontal={false} class="flex-1 min-h-0 splitter-hidden">
	<Pane size={50} minSize={20} class="flex flex-col min-h-0 pr-2 pb-2">
		<header class="flex flex-row items-center gap-2 px-4 py-2 shrink-0">
			<p class="text-sm font-semibold truncate">
				{session?.summary ?? sessionName}
			</p>
		</header>
		<div class="flex-1 min-h-0 w-full max-w-3xl mx-auto flex flex-col">
			<div class="flex-1 min-h-0">
				<AIChat hideInputBorder hideHeader />
			</div>
		</div>
	</Pane>
	<Pane size={50} minSize={20} class="flex flex-col min-h-0 p-2 pl-0">
		<div class="flex-1 min-h-0 rounded-md border border-light overflow-hidden">
			{#if !session}
				<div class="text-secondary text-sm">Session not found: {sessionName}</div>
			{:else if session.target?.kind === 'flow'}
				<FlowEditorEmbed path={session.target.path} />
			{:else}
				<div class="text-secondary text-sm">Unsupported session target</div>
			{/if}
		</div>
	</Pane>
</Splitpanes>

<style>
	:global(.splitter-hidden .splitpanes__splitter) {
		background-color: transparent !important;
		border: none !important;
		opacity: 0 !important;
	}
</style>
