<script lang="ts">
	import { resolve } from '$app/paths';
	import { SITE } from '$lib/config/site';
</script>

<svelte:head>
	<title>{SITE.name} — Undangan Digital</title>
</svelte:head>

<main
	class="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-4 px-6 text-center"
>
	<h1 class="text-4xl font-bold">{SITE.name}</h1>
	<p class="text-neutral-600">
		Undangan digital untuk semua acara — pernikahan, ulang tahun, aqiqah, wisuda, kantor, dan
		lainnya.
	</p>
	<div class="flex gap-3">
		<a class="rounded-lg bg-black px-4 py-2 text-white" href={resolve('/auth/daftar')}
			>Buat Undangan</a
		>
		<a class="rounded-lg border px-4 py-2" href={resolve('/auth/login')}>Masuk</a>
	</div>
	<p class="text-sm text-neutral-500">Landing lengkap menyusul di M5.</p>
</main>
