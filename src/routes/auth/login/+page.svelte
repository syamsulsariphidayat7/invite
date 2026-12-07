<script lang="ts">
	import { resolve } from '$app/paths';
	let { form } = $props();
</script>

<svelte:head><title>Masuk — Invite</title></svelte:head>

<main class="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-6">
	<h1 class="text-2xl font-bold">Masuk</h1>
	{#if form?.error}
		<p class="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{form.error}</p>
	{/if}
	<form method="POST" action="?/email" class="flex flex-col gap-3">
		<label class="flex flex-col gap-1 text-sm">
			Email
			<input
				class="rounded border px-3 py-2"
				type="email"
				name="email"
				required
				autocomplete="email"
			/>
		</label>
		<label class="flex flex-col gap-1 text-sm">
			Kata sandi
			<input
				class="rounded border px-3 py-2"
				type="password"
				name="password"
				required
				autocomplete="current-password"
			/>
		</label>
		<button class="rounded-lg bg-black px-4 py-2 text-white" type="submit">Masuk</button>
	</form>
	<form method="POST" action="?/google">
		<button class="w-full rounded-lg border px-4 py-2" type="submit">Masuk dengan Google</button>
	</form>
	<p class="text-sm text-neutral-600">
		Belum punya akun? <a class="underline" href={resolve('/auth/daftar')}>Daftar</a>
	</p>
</main>
