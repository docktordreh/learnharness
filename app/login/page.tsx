import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

function safeNext(value: unknown): string {
	return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
	const { next } = await searchParams;
	return (
		<main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
			<LoginForm nextPath={safeNext(next)} />
		</main>
	);
}
