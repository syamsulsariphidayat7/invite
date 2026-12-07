<script lang="ts">
	let { data } = $props();
</script>

<svelte:head><title>{data.title ?? 'Undangan'} — Invite</title></svelte:head>

<main
	class="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-4 px-6 text-center"
>
	{#if data.guestName}
		<p class="text-sm text-neutral-600">Kepada Yth. {data.guestName}</p>
	{/if}
	<h1 class="text-3xl font-bold">{data.title ?? 'Undangan'}</h1>
	{#if data.requiresAccessCode}
		<p class="text-neutral-600">
			Undangan ini dilindungi kode akses. Masukkan kode untuk membuka isinya.
		</p>
	{:else}
		<p class="text-neutral-600">Rendering seksi undangan lengkap hadir di M2/M4.</p>
	{/if}
</main>
