<script lang="ts">
	import { page } from '$app/state'
	import SessionWrapper from '$lib/components/sessions/SessionWrapper.svelte'

	const sessionName = $derived(page.url.searchParams.get('session_name') ?? '')
</script>

{#if sessionName}
	{#key sessionName}
		<SessionWrapper {sessionName} />
	{/key}
{:else}
	<div class="p-8 text-secondary">No session selected — pick one in the sidebar.</div>
{/if}
