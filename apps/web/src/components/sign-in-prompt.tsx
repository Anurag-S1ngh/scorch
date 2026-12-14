import { buttonVariants } from "@scorch/ui/components/button";

export function SignInPrompt({ what }: { what: string }) {
	return (
		<main className="container mx-auto grid max-w-md gap-3 px-4 py-16 text-center">
			<p className="text-muted-foreground text-sm">Sign in to {what}.</p>
			{/* plain <a>, not <Link>: prefetching must not start a sign-in */}
			<a
				href="/sign-in"
				className={buttonVariants({ className: "justify-self-center" })}
			>
				Sign in
			</a>
		</main>
	);
}
