<script lang="ts">
	import { onDestroy, onMount, setContext, untrack } from 'svelte'
	import { Pane, Splitpanes } from 'svelte-splitpanes'
	import AIChat from '$lib/components/copilot/chat/AIChat.svelte'
	import EditableInput from '$lib/components/common/EditableInput.svelte'
	import { Button } from '$lib/components/common'
	import { AIChatManager, AIMode } from '$lib/components/copilot/chat/AIChatManager.svelte'
	import { workspaceStore } from '$lib/stores'
	import { loadCopilot } from '$lib/aiStore'
	import { PanelRightOpen } from 'lucide-svelte'
	import WorkspaceFilePicker from '$lib/components/WorkspaceFilePicker.svelte'
	import FlowEditorEmbed from './FlowEditorEmbed.svelte'
	import {
		ensureChatIdsSeeded,
		findSessionByName,
		persistSessions,
		setSessionChatId
	} from './sessionState.svelte'

	let { sessionName }: { sessionName: string } = $props()

	const session = $derived(findSessionByName(sessionName))

	const manager = new AIChatManager()
	manager.disabledModes = { navigator: true }
	manager.mode = AIMode.API
	setContext<AIChatManager>('aiChatManager', manager)

	let initialModeUpgraded = false
	$effect(() => {
		if (initialModeUpgraded) return
		const s = session
		if (s?.target?.kind === 'flow' && manager.allowedModes.flow) {
			manager.mode = AIMode.FLOW
			initialModeUpgraded = true
		}
	})

	onMount(async () => {
		await manager.historyManager.init()
		await ensureChatIdsSeeded(manager.historyManager)

		const s = untrack(() => session)
		if (!s) return
		if (s.chatId) {
			manager.historyManager.setCurrentChatId(s.chatId)
			await manager.loadPastChat(s.chatId)
		} else {
			setSessionChatId(s.id, manager.historyManager.getCurrentChatId())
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

{#if !session}
	<div class="p-8 text-secondary text-sm">Session not found: {sessionName}</div>
{:else}
	{@const hasEditor = session.target?.kind === 'flow'}

	{#snippet sessionEmptyHint()}
		{#if !hasEditor}
			<span
				class="text-2xs text-tertiary text-center px-4 my-2 inline-flex items-center justify-center gap-1 flex-wrap"
			>
				Open an editor on the top right
				<PanelRightOpen class="inline-block w-3.5 h-3.5" />
				to work on a flow
			</span>
		{/if}
	{/snippet}

	<Splitpanes horizontal={false} class="flex-1 min-h-0 splitter-hidden">
		<Pane
			size={hasEditor ? 50 : 100}
			minSize={20}
			class="flex flex-col min-h-0 pb-2 {hasEditor ? 'pr-2' : ''}"
		>
			<header class="flex flex-row items-center gap-2 px-4 py-2 shrink-0">
				<EditableInput
					value={session.summary ?? ''}
					placeholder="Untitled session"
					onSave={(v) => {
						session.summary = v
						persistSessions()
					}}
					class="text-sm font-semibold"
					inputClass="!text-sm !font-semibold"
				/>
				{#if !session.target}
					<div class="ml-auto">
						<WorkspaceFilePicker
							onPick={(pick) => {
								if (!session) return
								session.target = { kind: pick.kind, path: pick.path }
								if (!session.summary && pick.summary) session.summary = pick.summary
								persistSessions()
							}}
						>
							{#snippet trigger()}
								<Button variant="default" unifiedSize="xs" startIcon={{ icon: PanelRightOpen }}>
									Open editor
								</Button>
							{/snippet}
						</WorkspaceFilePicker>
					</div>
				{/if}
			</header>
			<div class="flex-1 min-h-0 w-full max-w-3xl mx-auto flex flex-col">
				<div class="flex-1 min-h-0">
					<AIChat hideInputBorder hideHeader emptyHint={sessionEmptyHint} />
				</div>
			</div>
		</Pane>
		{#if session.target?.kind === 'flow'}
			<Pane size={50} minSize={20} class="flex flex-col min-h-0 p-2 pl-0">
				<div class="flex-1 min-h-0 rounded-md border border-light overflow-hidden">
					<FlowEditorEmbed path={session.target.path} />
				</div>
			</Pane>
		{/if}
	</Splitpanes>
{/if}

<style>
	:global(.splitter-hidden .splitpanes__splitter) {
		background-color: transparent !important;
		border: none !important;
		opacity: 0 !important;
	}
</style>
