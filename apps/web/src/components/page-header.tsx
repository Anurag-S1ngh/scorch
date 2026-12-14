import { cn } from "@scorch/ui/lib/utils";

/** Inner-page title block: small coloured eyebrow, tight display heading. */
export function PageHeader({
	eyebrow,
	title,
	children,
	actions,
	width = "max-w-[67rem]",
}: {
	eyebrow?: string;
	title: React.ReactNode;
	children?: React.ReactNode;
	actions?: React.ReactNode;
	width?: string;
}) {
	return (
		<div>
			<div
				className={cn(
					"mx-auto flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-5 pt-6 pb-8 min-[721px]:px-6 sm:pt-10 sm:pb-10 print:px-0 print:pt-0 print:pb-4",
					width,
				)}
			>
				<div className="grid min-w-0 gap-2">
					{eyebrow && (
						<p className="text-fam-blue-text text-[15px] leading-[1.5] font-semibold">
							{eyebrow}
						</p>
					)}
					<h1 className="font-display text-[32px] leading-[1.12] font-medium tracking-[-0.02em] sm:text-[44px] sm:leading-[1.1]">
						{title}
					</h1>
					{children && (
						<div className="text-muted-foreground text-[15px] leading-[1.5] text-pretty">
							{children}
						</div>
					)}
				</div>
				{actions && (
					<div className="flex items-center gap-2 print:hidden">{actions}</div>
				)}
			</div>
		</div>
	);
}

/** Tinted card with a display heading, used across the inner pages. */
export function SectionCard({
	title,
	children,
	className,
}: {
	title: React.ReactNode;
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn(
				"bg-tint text-card-foreground grid gap-3 rounded-[24px] p-5 sm:p-6",
				className,
			)}
		>
			<h2 className="font-display text-ink text-[19px] leading-[1.3] font-medium tracking-[-0.02em]">
				{title}
			</h2>
			{children}
		</section>
	);
}

/** Native <select> styled like <Input>: 44px tall, 16px text on phones (no iOS zoom). */
export const selectClass =
	"h-11 w-full rounded-lg border border-input bg-card px-3 text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 sm:text-sm dark:bg-input/30";
