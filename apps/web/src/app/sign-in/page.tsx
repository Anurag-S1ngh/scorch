import { buttonVariants } from "@scorch/ui/components/button";
import { Input } from "@scorch/ui/components/input";
import { cn } from "@scorch/ui/lib/utils";
import { withAuth } from "@workos-inc/authkit-nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LogoMark } from "@/components/logo";

export const metadata: Metadata = {
	title: "Sign in · Scorch",
};

/* Brand marks, drawn inline (no external requests). */
function GoogleIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden className="size-[18px]">
			<path
				fill="#4285F4"
				d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.57-5.17 3.57-8.8Z"
			/>
			<path
				fill="#34A853"
				d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24Z"
			/>
			<path
				fill="#FBBC05"
				d="M5.29 14.28a7.2 7.2 0 0 1 0-4.56V6.61H1.28a12 12 0 0 0 0 10.78l4.01-3.11Z"
			/>
			<path
				fill="#EA4335"
				d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.97 11.97 0 0 0 1.28 6.61l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77Z"
			/>
		</svg>
	);
}

function AppleIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden className="size-[18px] fill-current">
			<path d="M16.37 12.67c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.93.94-.81 0-2.06-.92-3.39-.89-1.74.03-3.35 1.01-4.25 2.57-1.81 3.14-.46 7.79 1.3 10.34.86 1.25 1.89 2.65 3.23 2.6 1.3-.05 1.79-.84 3.36-.84 1.57 0 2.01.84 3.38.81 1.4-.02 2.28-1.27 3.13-2.52.99-1.45 1.4-2.85 1.42-2.92-.03-.01-2.72-1.04-2.71-4.14ZM13.79 5.04c.71-.86 1.2-2.06 1.06-3.25-1.03.04-2.27.68-3.01 1.54-.66.76-1.24 1.98-1.08 3.15 1.14.09 2.31-.58 3.03-1.44Z" />
		</svg>
	);
}

function GitHubIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden className="size-[18px] fill-current">
			<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8" />
		</svg>
	);
}

function MicrosoftIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden className="size-[18px]">
			<path fill="#F25022" d="M1 1h10.5v10.5H1z" />
			<path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z" />
			<path fill="#00A4EF" d="M1 12.5h10.5V23H1z" />
			<path fill="#FFB900" d="M12.5 12.5H23V23H12.5z" />
		</svg>
	);
}

/** White bordered tile with the shared spring press. */
const providerButton =
	"bg-background text-ink hover:bg-tint border-input focus-visible:ring-ring flex h-12 items-center justify-center gap-2 rounded-[12px] border text-[15px] font-medium outline-none transition-[background-color,scale] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:ring-2 focus-visible:ring-offset-2 active:scale-x-[1.03] active:scale-y-[0.94] active:duration-100 motion-reduce:active:scale-100 dark:bg-input/30 dark:hover:bg-input/50";

const PROVIDERS = [
	{ id: "google", label: "Google", Icon: GoogleIcon },
	{ id: "apple", label: "Apple", Icon: AppleIcon },
	{ id: "github", label: "GitHub", Icon: GitHubIcon },
] as const;

export default async function SignInPage() {
	const { user } = await withAuth();
	if (user) redirect("/practice");

	return (
		<main className="mx-auto grid min-h-svh w-full max-w-[432px] content-center px-6 py-12">
			{/* No site header here, so the mark is the way back home */}
			<Link
				href="/"
				aria-label="Scorch home"
				className="bg-beige text-ink hover:bg-beige-hover focus-visible:ring-ring mx-auto grid size-14 place-items-center rounded-[18px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
			>
				<LogoMark className="size-6" />
			</Link>
			<h1 className="mt-5 text-center text-[32px] leading-[1.15] font-medium tracking-[-0.02em] sm:text-[36px]">
				Sign in to Scorch
			</h1>

			{/* plain <a>, not <Link>: prefetching must not start a sign-in */}
			<div className="mt-8 grid grid-cols-3 gap-2">
				{PROVIDERS.map(({ id, label, Icon }) => (
					<a
						key={id}
						href={`/sign-in/start?provider=${id}`}
						className={providerButton}
					>
						<Icon />
						{label}
					</a>
				))}
			</div>
			<a
				href="/sign-in/start?provider=microsoft"
				className={cn(providerButton, "mt-2")}
			>
				<MicrosoftIcon />
				Continue with Microsoft
			</a>

			<div
				className="text-muted-foreground my-7 flex items-center gap-4 text-[13px] font-medium tracking-[0.04em]"
				aria-hidden
			>
				<span className="bg-border h-px flex-1" />
				OR
				<span className="bg-border h-px flex-1" />
			</div>

			<form action="/sign-in/start" method="get" className="grid">
				<label htmlFor="email" className="text-ink text-[15px] font-medium">
					Email
				</label>
				<Input
					id="email"
					name="email"
					type="email"
					autoComplete="email"
					inputMode="email"
					required
					className="mt-2 h-12 rounded-[12px] px-4"
				/>
				<button
					type="submit"
					className={cn(buttonVariants(), "mt-6 h-12 w-full rounded-[12px]")}
				>
					Continue with email
				</button>
			</form>

			<p className="text-muted-foreground mt-6 text-center text-[15px]">
				Don&apos;t have an account?{" "}
				<a
					href="/sign-in/start?screen=sign-up"
					className="text-fam-blue-text font-medium hover:underline"
				>
					Sign up
				</a>
			</p>
		</main>
	);
}
