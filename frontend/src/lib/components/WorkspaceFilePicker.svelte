<script lang="ts" module>
	export type FilePick = { kind: 'flow'; path: string; summary?: string }
</script>

<script lang="ts">
	import Dropdown from '$lib/components/DropdownV2.svelte'
	import { FlowService } from '$lib/gen'
	import { workspaceStore } from '$lib/stores'
	import { Folder, Workflow } from 'lucide-svelte'
	import type { Item } from '$lib/utils'
	import type { Snippet } from 'svelte'

	interface Props {
		onPick: (pick: FilePick) => void
		trigger?: Snippet
		selected?: FilePick
	}

	let { onPick, trigger, selected }: Props = $props()

	let flows = $state<Array<{ path: string; summary?: string }>>([])
	let loading = $state(false)
	let loadOnce = false

	async function ensureLoaded() {
		if (loadOnce) return
		loadOnce = true
		const ws = $workspaceStore
		if (!ws) {
			loadOnce = false
			return
		}
		loading = true
		try {
			const res = await FlowService.listFlows({ workspace: ws, perPage: 200, page: 1 })
			flows = res.map((f) => ({ path: f.path, summary: f.summary }))
		} catch (e) {
			console.error('WorkspaceFilePicker: listFlows failed', e)
			loadOnce = false
		} finally {
			loading = false
		}
	}

	const folders = $derived.by(() => {
		const s = new Set<string>()
		for (const f of flows) {
			const parts = f.path.split('/').filter(Boolean)
			if (parts.length > 1) s.add(parts.slice(0, -1).join('/'))
		}
		return [...s].sort()
	})

	const items = $derived<Item[]>(
		folders.length === 0
			? [
					{
						displayName: loading ? 'Loading…' : 'No flows in workspace',
						disabled: true
					}
				]
			: folders.map((folder) => ({
					displayName: folder,
					icon: Folder,
					submenuItems: flows
						.filter((f) => f.path.startsWith(folder + '/'))
						.map((f) => ({
							displayName: f.summary || f.path.split('/').pop() || f.path,
							action: () => onPick({ kind: 'flow', path: f.path, summary: f.summary })
						}))
				}))
	)
</script>

<span role="none" onpointerenter={ensureLoaded} onfocusin={ensureLoaded}>
	<Dropdown {items} placement="bottom-start" fixedHeight={false} class="!justify-start">
		{#snippet buttonReplacement()}
			{#if trigger}
				{@render trigger()}
			{:else}
				<span
					class="flex flex-row items-center gap-1.5 px-1.5 py-0.5 rounded-md hover:bg-surface-hover text-xs"
				>
					<Workflow class="w-3.5 h-3.5 text-secondary" />
					<span class="text-secondary">Flows</span>
					{#if selected}
						<span class="text-secondary opacity-60">/</span>
						<span class="font-medium text-primary truncate">
							{selected.summary || selected.path.split('/').pop()}
						</span>
					{/if}
				</span>
			{/if}
		{/snippet}
	</Dropdown>
</span>
