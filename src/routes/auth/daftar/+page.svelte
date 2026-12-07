<script lang="ts">
	import { resolve } from '$app/paths';
	let { form } = $props();
</script>

<svelte:head><title>Daftar — Invite</title></svelte:head>

<main class="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-6">
	<h1 class="text-2xl font-bold">Daftar</h1>
	{#if form?.error}
		<p class="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{form.error}</p>
	{/if}
	{#if form?.sent}
		<p class="rounded bg-green-50 px-3 py-2 text-sm text-green-700">
			Cek email kamu untuk verifikasi. Setelah terverifikasi kamu bisa upload dan publish; draft
			teks sudah bisa dibuat dari sekarang.
		</p>
	{:else}
		<form method="POST" class="flex flex-col gap-3">
			<label class="flex flex-col gap-1 text-sm">
				Nama
				<input
					class="rounded border px-3 py-2"
					type="text"
					name="nama"
					required
					autocomplete="name"
				/>
			</label>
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
					minlength="8"
					autocomplete="new-password"
				/>
			</label>
			<button class="rounded-lg bg-black px-4 py-2 text-white" type="submit">Daftar</button>
		</form>
	{/if}
	<p class="text-sm text-neutral-600">
		Sudah punya akun? <a class="underline" href={resolve('/auth/login')}>Masuk</a>
	</p>
</main>
