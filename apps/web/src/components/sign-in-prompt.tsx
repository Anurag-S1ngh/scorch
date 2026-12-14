import { buttonVariants } from "@scorch/ui/components/button";
import { cn } from "@scorch/ui/lib/utils";
import { Sun } from "lucide-react";

export function SignInPrompt({ what }: { what: string }) {
	return (
		<main className="mx-auto grid w-full max-w-md justify-items-center gap-4 px-4 py-16 text-center">
			<span
				aria-hidden
				className="bg-sun text-sun-ink grid size-14 place-items-center rounded-full"
			>
				<Sun className="size-6" />
			</span>
			<p className="font-serif text-2xl leading-snug tracking-[-0.02em]">
				Sign in to {what}.
			</p>
			{/* plain <a>, not <Link>: prefetching must not start a sign-in */}
			<a
				href="/sign-in"
				className={cn(buttonVariants({ size: "lg" }), "min-w-56")}
			>
				Sign in
			</a>
		</main>
	);
}
