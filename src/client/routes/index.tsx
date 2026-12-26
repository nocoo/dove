import { toast } from "@nocoo/basalt";
import { StatCard, StatGrid } from "@nocoo/basalt/components/stat-card";
import { AlertTriangle, CalendarDays, FolderKanban, Mail } from "@nocoo/basalt/icons";
import { useCallback, useEffect, useState } from "react";

import { SendsChart } from "@/components/charts/sends-chart";
import { DashboardSkeleton } from "@/components/skeletons";

interface DashboardStats {
	total_projects: number;
	total_sends_today: number;
	total_sends_month: number;
	total_failed_today: number;
}

interface ChartPoint {
	date: string;
	sent: number;
	failed: number;
}

export function Dashboard() {
	const [stats, setStats] = useState<DashboardStats | null>(null);
	const [chartData, setChartData] = useState<ChartPoint[] | null>(null);
	const [loading, setLoading] = useState(true);

	const fetchData = useCallback(async () => {
		try {
			setLoading(true);
			const [statsRes, chartsRes] = await Promise.all([
				fetch("/api/stats"),
				fetch("/api/stats/charts"),
			]);

			if (statsRes.ok) {
				setStats((await statsRes.json()) as DashboardStats);
			}
			if (chartsRes.ok) {
				setChartData((await chartsRes.json()) as ChartPoint[]);
			}
		} catch {
			toast.danger("Failed to load dashboard data");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchData();
	}, [fetchData]);

	return (
		<div className="space-y-4 md:space-y-6">
			<div>
				<h1 className="text-basalt-xl md:text-basalt-3xl font-semibold">Dashboard</h1>
				<p className="text-basalt-sm text-basalt-muted-foreground mt-1">
					Email relay overview and send activity.
				</p>
			</div>

			{loading && !stats ? (
				<DashboardSkeleton />
			) : (
				<>
					{/* Stats cards */}
					<StatGrid columns={4}>
						<StatCard title="Projects" value={stats?.total_projects ?? 0} icon={<FolderKanban />} />
						<StatCard title="Sent Today" value={stats?.total_sends_today ?? 0} icon={<Mail />} />
						<StatCard
							title="Sent This Month"
							value={stats?.total_sends_month ?? 0}
							icon={<CalendarDays />}
						/>
						<StatCard
							title="Failed Today"
							value={stats?.total_failed_today ?? 0}
							icon={<AlertTriangle />}
							iconColor="text-basalt-danger"
						/>
					</StatGrid>

					{/* Chart */}
					<SendsChart data={chartData ?? []} />
				</>
			)}
		</div>
	);
}
