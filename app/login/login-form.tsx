"use client";

import { useState } from "react";

export function LoginForm({ nextPath }: { nextPath: string }) {
	const [error, setError] = useState("");
	const [pending, setPending] = useState(false);

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		setPending(true);
		const form = new FormData(event.currentTarget);
		try {
			const response = await fetch("/api/auth/login", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
			});
			if (!response.ok) {
				const result = await response.json().catch(() => ({}));
				setError(typeof result.error === "string" ? result.error : "Sign-in failed.");
				return;
			}
			window.location.assign(nextPath);
		} catch {
			setError("Could not reach LearnHarness. Try again.");
		} finally {
			setPending(false);
		}
	}

	return (
		<form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
			<div>
				<h1 className="text-xl font-semibold">Sign in to LearnHarness</h1>
				<p className="mt-1 text-sm text-muted-foreground">Your learning workspace is private.</p>
			</div>
			<label className="block space-y-1 text-sm">
				<span>Username</span>
				<input name="username" autoComplete="username" required className="w-full rounded-md border border-border bg-background px-3 py-2" />
			</label>
			<label className="block space-y-1 text-sm">
				<span>Password</span>
				<input name="password" type="password" autoComplete="current-password" required className="w-full rounded-md border border-border bg-background px-3 py-2" />
			</label>
			{error && <p role="alert" className="text-sm text-destructive">{error}</p>}
			<button disabled={pending} className="w-full rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground disabled:opacity-60">
				{pending ? "Signing in…" : "Sign in"}
			</button>
		</form>
	);
}
