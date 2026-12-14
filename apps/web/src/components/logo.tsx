import { cn } from "@scorch/ui/lib/utils";

/** Scorch mark: a sun disc inside a rounded tile, drawn in currentColor. */
export function LogoMark({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 20 20"
			aria-hidden
			className={cn("size-[18px]", className)}
			fill="none"
		>
			<rect
				x="1.25"
				y="1.25"
				width="17.5"
				height="17.5"
				rx="5"
				stroke="currentColor"
				strokeWidth="2.5"
			/>
			<circle cx="10" cy="10" r="3.4" fill="currentColor" />
		</svg>
	);
}

export function Logo({ className }: { className?: string }) {
	return (
		<span
			className={cn(
				// Wordmark keeps its original face and colour
				"inline-flex items-center gap-[7px] font-[family-name:var(--font-logo)] text-[17px] font-semibold tracking-[-0.03em] text-[#121212] dark:text-[#f6f4ef]",
				className,
			)}
		>
			<LogoMark />
			Scorch
		</span>
	);
}
