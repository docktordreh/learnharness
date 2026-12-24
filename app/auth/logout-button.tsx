"use client";

export function LogoutButton() {
	async function logout() {
		await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
		window.location.assign("/login");
	}

	return (
		<button
			type="button"
			onClick={logout}
			className="fixed right-4 top-4 z-[100] rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground shadow-sm"
		>
			Sign out
		</button>
	);
}
