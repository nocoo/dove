import { TableSortableHeader, type TableTextAlign } from "@nocoo/basalt/components/table";

import { cn } from "@/lib/utils";

interface SortHeaderProps {
	label: string;
	sortKey: string;
	currentSort: string;
	currentDir: "asc" | "desc";
	onSort: (key: string) => void;
	textAlign?: TableTextAlign;
	className?: string;
}

export function SortHeader({
	label,
	sortKey,
	currentSort,
	currentDir,
	onSort,
	textAlign = "start",
	className,
}: SortHeaderProps) {
	const isActive = currentSort === sortKey;

	return (
		<div className={className}>
			<TableSortableHeader
				{...(isActive ? { sorted: currentDir } : {})}
				textAlign={textAlign}
				onClick={() => onSort(sortKey)}
				aria-pressed={isActive}
				aria-label={`Sort by ${label}${isActive ? `, ${currentDir === "asc" ? "ascending" : "descending"}` : ""}`}
				className={cn(isActive && "text-basalt-foreground")}
			>
				{label}
			</TableSortableHeader>
		</div>
	);
}
