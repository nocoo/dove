import { LayerCard } from "@nocoo/basalt";
import { Skeleton } from "@nocoo/basalt/components/skeleton";
import { StatGrid } from "@nocoo/basalt/components/stat-card";

/**
 * Skeleton loading states for all pages.
 * Each mirrors the real page layout using Basalt LayerCard shells.
 */

// ---------------------------------------------------------------------------
// Reusable card skeleton shell
// ---------------------------------------------------------------------------

function CardSkeleton({ children }: { children: React.ReactNode }) {
	return (
		<LayerCard>
			<LayerCard.Header>
				<div className="space-y-2">
					<Skeleton width={112} height={16} />
					<Skeleton width={192} height={12} />
				</div>
			</LayerCard.Header>
			<LayerCard.Body>{children}</LayerCard.Body>
		</LayerCard>
	);
}

// ---------------------------------------------------------------------------
// Dashboard — 4 stat cards + chart area
// ---------------------------------------------------------------------------

export function DashboardSkeleton() {
	return (
		<>
			{/* Stat cards */}
			<StatGrid columns={4}>
				{(["s0", "s1", "s2", "s3"] as const).map((id) => (
					<LayerCard key={id}>
						<div className="space-y-3">
							<Skeleton width={80} height={12} />
							<Skeleton width={112} height={28} />
						</div>
					</LayerCard>
				))}
			</StatGrid>

			{/* Chart */}
			<LayerCard>
				<LayerCard.Header>
					<Skeleton width={96} height={16} />
				</LayerCard.Header>
				<LayerCard.Body>
					<Skeleton variant="block" height={224} />
				</LayerCard.Body>
			</LayerCard>
		</>
	);
}

// ---------------------------------------------------------------------------
// Projects list — 6 card grid
// ---------------------------------------------------------------------------

export function ProjectsListSkeleton() {
	return (
		<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
			{(["p0", "p1", "p2", "p3", "p4", "p5"] as const).map((id) => (
				<LayerCard key={id} className="min-w-0">
					<div className="flex items-center gap-3">
						<Skeleton variant="block" width={32} height={32} className="shrink-0" />
						<div className="space-y-2 flex-1 min-w-0">
							<Skeleton width={80} height={14} />
							<Skeleton width="80%" height={12} />
						</div>
					</div>
				</LayerCard>
			))}
		</div>
	);
}

// ---------------------------------------------------------------------------
// Project detail — Settings + Token + Recipients + Templates + Danger Zone
// ---------------------------------------------------------------------------

export function ProjectDetailSkeleton() {
	return (
		<div className="flex flex-col gap-6 max-w-2xl">
			{/* Settings card */}
			<CardSkeleton>
				<div className="flex flex-col gap-4">
					<div className="space-y-2">
						<Skeleton width={40} height={12} />
						<Skeleton variant="block" height={36} />
					</div>
					<div className="space-y-2">
						<Skeleton width={64} height={12} />
						<Skeleton variant="block" height={64} />
					</div>
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<div className="min-w-0 space-y-2">
							<Skeleton width={80} height={12} />
							<Skeleton variant="block" height={36} />
						</div>
						<div className="min-w-0 space-y-2">
							<Skeleton width={80} height={12} />
							<Skeleton variant="block" height={36} />
						</div>
					</div>
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div className="min-w-0 space-y-2">
							<Skeleton width={80} height={12} />
							<Skeleton variant="block" height={36} />
						</div>
						<div className="min-w-0 space-y-2">
							<Skeleton width={96} height={12} />
							<Skeleton variant="block" height={36} />
						</div>
					</div>
				</div>
			</CardSkeleton>

			{/* Token card */}
			<CardSkeleton>
				<div className="flex flex-col gap-3">
					<Skeleton variant="block" height={36} />
					<Skeleton variant="block" width={144} height={32} />
				</div>
			</CardSkeleton>

			{/* Recipients card */}
			<LayerCard>
				<LayerCard.Header>
					<div className="space-y-2">
						<Skeleton width={112} height={16} />
						<Skeleton width={192} height={12} />
					</div>
				</LayerCard.Header>
				<LayerCard.Well>
					<div className="divide-y divide-basalt-border/50">
						{(["rc0", "rc1"] as const).map((id) => (
							<div key={id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
								<div className="space-y-1">
									<Skeleton width={96} height={16} />
									<Skeleton width={144} height={12} />
								</div>
								<Skeleton variant="block" width={32} height={32} />
							</div>
						))}
					</div>
				</LayerCard.Well>
			</LayerCard>

			{/* Templates card */}
			<LayerCard>
				<LayerCard.Header>
					<div className="space-y-2">
						<Skeleton width={112} height={16} />
						<Skeleton width={192} height={12} />
					</div>
				</LayerCard.Header>
				<LayerCard.Well>
					<div className="divide-y divide-basalt-border/50">
						{(["tp0", "tp1"] as const).map((id) => (
							<div key={id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
								<div className="space-y-1">
									<Skeleton width={112} height={16} />
									<Skeleton width={80} height={12} />
								</div>
								<Skeleton width={128} height={12} />
							</div>
						))}
					</div>
				</LayerCard.Well>
			</LayerCard>
		</div>
	);
}

// ---------------------------------------------------------------------------
// Template detail — two-column: editor left, preview right
// ---------------------------------------------------------------------------

export function TemplateDetailSkeleton() {
	return (
		<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
			{/* Left: editor */}
			<div className="flex min-w-0 flex-col gap-6">
				{/* Settings */}
				<CardSkeleton>
					<div className="flex flex-col gap-4">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="min-w-0 space-y-2">
								<Skeleton width={40} height={12} />
								<Skeleton variant="block" height={36} />
							</div>
							<div className="min-w-0 space-y-2">
								<Skeleton width={40} height={12} />
								<Skeleton variant="block" height={36} />
							</div>
						</div>
						<div className="space-y-2">
							<Skeleton width={56} height={12} />
							<Skeleton variant="block" height={36} />
						</div>
					</div>
				</CardSkeleton>

				{/* Body */}
				<CardSkeleton>
					<Skeleton variant="block" height={320} />
				</CardSkeleton>

				{/* Variables */}
				<CardSkeleton>
					<div className="space-y-2">
						{(["v0", "v1"] as const).map((id) => (
							<Skeleton key={id} variant="block" height={40} />
						))}
					</div>
				</CardSkeleton>
			</div>

			{/* Right: preview */}
			<div className="min-w-0">
				<CardSkeleton>
					<Skeleton variant="block" height={400} />
				</CardSkeleton>
			</div>
		</div>
	);
}

// ---------------------------------------------------------------------------
// New template form skeleton (Suspense fallback)
// ---------------------------------------------------------------------------

export function NewTemplateFormSkeleton() {
	return (
		<div className="flex flex-col gap-6 max-w-2xl">
			{/* Project selector */}
			<div className="space-y-2">
				<Skeleton width={56} height={12} />
				<Skeleton variant="block" height={36} />
			</div>
			{/* Name + Slug */}
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div className="min-w-0 space-y-2">
					<Skeleton width={40} height={12} />
					<Skeleton variant="block" height={36} />
				</div>
				<div className="min-w-0 space-y-2">
					<Skeleton width={40} height={12} />
					<Skeleton variant="block" height={36} />
				</div>
			</div>
			{/* Subject */}
			<div className="space-y-2">
				<Skeleton width={56} height={12} />
				<Skeleton variant="block" height={36} />
			</div>
			{/* Body */}
			<div className="space-y-2">
				<Skeleton width={96} height={12} />
				<Skeleton variant="block" height={200} />
			</div>
			{/* Buttons */}
			<div className="flex items-center gap-3 pt-1">
				<Skeleton variant="block" width={128} height={36} />
				<Skeleton variant="block" width={80} height={36} />
			</div>
		</div>
	);
}

// ---------------------------------------------------------------------------
// Login page skeleton (Suspense fallback)
// ---------------------------------------------------------------------------

export function LoginSkeleton() {
	return (
		<div className="flex min-h-dvh items-center justify-center bg-basalt-background">
			<div className="w-full max-w-sm space-y-6 px-6">
				<div className="flex flex-col items-center gap-3">
					<Skeleton variant="block" width={80} height={80} className="rounded-basalt-xl" />
					<Skeleton width={96} height={24} />
					<Skeleton width={192} height={16} />
				</div>
				<Skeleton variant="block" height={40} />
			</div>
		</div>
	);
}

// ---------------------------------------------------------------------------
// Templates list — grouped sections with row skeletons
// ---------------------------------------------------------------------------

export function TemplatesListSkeleton() {
	return (
		<div className="flex flex-col gap-6">
			{(["g0", "g1"] as const).map((gid) => (
				<div key={gid}>
					<Skeleton width={112} height={12} className="mb-3" />
					<LayerCard padding="none">
						<div className="divide-y divide-basalt-border/50">
							{(["r0", "r1", "r2"] as const).map((rid) => (
								<div key={rid} className="flex items-center gap-3 px-4 py-3">
									<div className="flex-1 min-w-0 space-y-2">
										<Skeleton width={112} height={16} />
										<Skeleton width={192} height={12} />
									</div>
									<Skeleton width={56} height={12} className="hidden sm:block shrink-0" />
								</div>
							))}
						</div>
					</LayerCard>
				</div>
			))}
		</div>
	);
}

// ---------------------------------------------------------------------------
// Log table — header + rows (reusable for send-logs and webhook-logs)
// ---------------------------------------------------------------------------

export function LogTableSkeleton({ columns = 5 }: { columns?: number }) {
	const widths = ["w-14", "w-28", "w-20", "w-24", "w-16", "w-20"];
	const colIds = Array.from({ length: columns }, (_, i) => `col-${i}`);
	const rowIds = Array.from({ length: 8 }, (_, i) => `row-${i}`);

	return (
		<>
			{/* Filter bar */}
			<div className="flex flex-wrap gap-2">
				<Skeleton variant="block" width={176} height={34} />
				<Skeleton variant="block" width={144} height={34} />
			</div>

			{/* Table */}
			<LayerCard padding="none">
				<div className="hidden md:flex items-center gap-3 px-4 py-3 border-b border-basalt-border">
					{colIds.map((id, i) => (
						<Skeleton key={id} height={12} className={widths[i % widths.length]} />
					))}
				</div>

				{/* Table rows */}
				<div className="divide-y divide-basalt-border">
					{rowIds.map((rowId) => (
						<div
							key={rowId}
							className="flex flex-col gap-1 md:flex-row md:items-center md:gap-3 px-4 py-3"
						>
							{colIds.map((colId, ci) => (
								<Skeleton key={colId} height={16} className={widths[ci % widths.length]} />
							))}
						</div>
					))}
				</div>
			</LayerCard>
		</>
	);
}
