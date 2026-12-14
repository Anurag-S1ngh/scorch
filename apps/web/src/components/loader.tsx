import { Loader2 } from "lucide-react";

export default function Loader({ label = "Loading" }: { label?: string }) {
	return (
		<div
			role="status"
			className="text-muted-foreground flex h-full items-center justify-center gap-2 pt-16 text-sm"
		>
			<Loader2
				aria-hidden
				className="size-5 animate-spin motion-reduce:animate-none"
			/>
			{label}…
		</div>
	);
}
