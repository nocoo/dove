import { ArrowDown, ArrowUp, ArrowUpDown } from "@nocoo/basalt/icons";

import { cn } from "@/lib/utils";

interface SortHeaderProps {
	label: string;
	sortKey: string;
	currentSort: string;
	currentDir: "asc" | "desc";
	onSort: (key: string) => void;
	className?: string;
}

export function SortHeader({
	label,
	sortKey,
	currentSort,
	currentDir,
	onSort,
	className,
}: SortHeaderProps) {
	const isActive = currentSort === sortKey;
	const Icon = isActive ? (currentDir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;

	return (
		<div className={className}>
			<button
				type="button"
				onClick={() => onSort(sortKey)}
				aria-pressed={isActive}
				aria-label={`Sort by ${label}${isActive ? `, ${currentDir === "asc" ? "ascending" : "descending"}` : ""}`}
				className={cn(
					"inline-flex items-center gap-1 hover:text-basalt-foreground transition-colors",
					isActive && "text-basalt-foreground",
				)}
			>
				{label}
				<Icon className="h-3 w-3" strokeWidth={1.5} />
			</button>
		</div>
	);
}
