import type { Zone } from "@scorch/api/uil";
import { cn } from "@scorch/ui/lib/utils";
import {
	Ban,
	CircleCheck,
	Flame,
	OctagonAlert,
	TriangleAlert,
} from "lucide-react";

// Color is never the only signal: every zone also has a name and an icon.
export const ZONE_STYLE: Record<
	Zone,
	{ label: string; className: string; Icon: typeof Flame }
> = {
	green: {
		label: "Green",
		className: "bg-green-600 text-white",
		Icon: CircleCheck,
	},
	yellow: {
		label: "Yellow",
		className: "bg-yellow-400 text-black",
		Icon: TriangleAlert,
	},
	orange: {
		label: "Orange",
		className: "bg-orange-500 text-black",
		Icon: Flame,
	},
	red: { label: "Red", className: "bg-red-600 text-white", Icon: OctagonAlert },
	black: {
		label: "Black",
		className: "bg-black text-white ring-2 ring-red-600",
		Icon: Ban,
	},
};

export function ZoneChip({
	zone,
	className,
}: {
	zone: Zone;
	className?: string;
}) {
	const { label, className: color, Icon } = ZONE_STYLE[zone];
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1 rounded-full px-2 py-0.5 align-middle text-xs font-medium",
				color,
				className,
			)}
		>
			<Icon aria-hidden className="size-3.5" />
			{label}
		</span>
	);
}
