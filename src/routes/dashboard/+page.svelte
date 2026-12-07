<script lang="ts">
	let { data } = $props();
</script>

<svelte:head><title>Dashboard — Invite</title></svelte:head>

<main class="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 px-6 py-10">
	<header class="flex items-center justify-between">
		<h1 class="text-2xl font-bold">Dashboard</h1>
		<form method="POST" action="/auth/logout">
			<button class="rounded-lg border px-3 py-1 text-sm" type="submit">Keluar</button>
		</form>
	</header>
	<p class="text-sm text-neutral-600">Masuk sebagai {data.email}</p>
	{#if !data.emailVerified}
		<p class="rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
			Email belum terverifikasi — kamu sudah bisa membuat draft teks, tetapi upload dan publish
			menunggu verifikasi email.
		</p>
	{/if}
	<section>
		<h2 class="mb-2 font-semibold">Undanganku</h2>
		{#if data.invitations.length === 0}
			<p class="text-sm text-neutral-500">Belum ada undangan. Editor undangan hadir di M2.</p>
		{:else}
			<ul class="flex flex-col gap-2">
				{#each data.invitations as inv (inv.id)}
					<li class="rounded border px-3 py-2 text-sm">
						{inv.judul_internal ?? inv.slug} — {inv.status_publikasi}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</main>
