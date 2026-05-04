<script lang="ts">
	import FlowBuilder from '$lib/components/FlowBuilder.svelte'
	import { initFlow } from '$lib/components/flows/flowStore.svelte'
	import { FlowService, type Flow } from '$lib/gen'
	import { workspaceStore } from '$lib/stores'
	import { emptySchema, type StateStore } from '$lib/utils'
	import { untrack } from 'svelte'

	let { path }: { path: string } = $props()

	const flowStore: StateStore<Flow> = $state({
		val: {
			summary: '',
			value: { modules: [] },
			path: '',
			edited_at: '',
			edited_by: '',
			archived: false,
			extra_perms: {},
			schema: emptySchema()
		}
	})
	const flowStateStore = $state({ val: {} })

	let savedFlow:
		| (Flow & {
				draft?: Flow | undefined
		  })
		| undefined = $state(undefined)
	let loading = $state(true)
	let notFound = $state(false)
	let selectedId = $state('settings-metadata')

	async function loadFlow(workspace: string, flowPath: string) {
		loading = true
		notFound = false
		try {
			const result = await FlowService.getFlowByPathWithDraft({
				workspace,
				path: flowPath
			})
			savedFlow = result
			const flow: Flow = (result.draft as Flow | undefined) ?? (result as Flow)
			await initFlow(flow, flowStore, flowStateStore)
		} catch (err) {
			console.error('Failed to load flow', err)
			notFound = true
		} finally {
			loading = false
		}
	}

	$effect(() => {
		const ws = $workspaceStore
		if (ws && path) {
			untrack(() => loadFlow(ws, path))
		}
	})
</script>

{#if loading}
	<div class="p-4 text-secondary text-sm">Loading flow {path}…</div>
{:else if notFound}
	<div class="p-4 text-secondary text-sm">Flow not found at path {path}</div>
{:else}
	<FlowBuilder
		{flowStore}
		{flowStateStore}
		initialPath={path}
		newFlow={false}
		{selectedId}
		{loading}
		bind:savedFlow
	/>
{/if}
