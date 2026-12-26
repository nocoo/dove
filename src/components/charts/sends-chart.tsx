import { LayerCard } from "@nocoo/basalt";
import {
	ANIMATION_PROPS,
	AXIS_CONFIG,
	BAR_RADIUS,
	CHART_PLOT_MARGIN,
	CHART_TOOLTIP_CURSOR_BAR,
	ChartFrame,
	ChartLegend,
	ChartTooltipContent,
	getChartColor,
	GRID_PROPS,
} from "@nocoo/basalt/components/chart";
import {
	Table,
	TableBody,
	TableCaption,
	TableCell,
	TableHead,
	TableRow,
} from "@nocoo/basalt/components/table";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface ChartPoint {
	date: string;
	sent: number;
	failed: number;
}

export function SendsChart({ data }: { data: ChartPoint[] }) {
	const chartData = data.map((point) => ({
		...point,
		label: `${point.date.slice(5, 7)}/${point.date.slice(8, 10)}`,
	}));
	const totalSent = data.reduce((sum, point) => sum + point.sent, 0);
	const totalFailed = data.reduce((sum, point) => sum + point.failed, 0);
	const sentColor = getChartColor(0);
	const failedColor = "hsl(var(--basalt-danger-solid))";

	return (
		<LayerCard>
			<LayerCard.Header>
				<LayerCard.Title asChild>
					<h2>Sends Over Time</h2>
				</LayerCard.Title>
			</LayerCard.Header>
			{data.length === 0 ? (
				<LayerCard.Empty title="No data available" />
			) : (
				<LayerCard.Body>
					<ChartFrame
						ariaLabel="Email sends over time"
						size="md"
						summary={`${totalSent} sent and ${totalFailed} failed across ${data.length} days.`}
						dataAlternative={
							<Table className="sr-only">
								<TableCaption>Email sends by date</TableCaption>
								<TableBody>
									{data.map((point) => (
										<TableRow key={point.date}>
											<TableHead scope="row">{point.date}</TableHead>
											<TableCell>{point.sent} sent</TableCell>
											<TableCell>{point.failed} failed</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						}
						legend={
							<ChartLegend
								items={[
									{ key: "sent", label: `Sent: ${totalSent}`, color: sentColor },
									{ key: "failed", label: `Failed: ${totalFailed}`, color: failedColor },
								]}
								shape="bar"
							/>
						}
					>
						<ResponsiveContainer width="100%" height="100%">
							<BarChart data={chartData} margin={CHART_PLOT_MARGIN}>
								<CartesianGrid {...GRID_PROPS} />
								<XAxis dataKey="label" {...AXIS_CONFIG} interval="preserveStartEnd" />
								<YAxis {...AXIS_CONFIG} allowDecimals={false} />
								<Tooltip
									content={<ChartTooltipContent formatter={(value) => String(value)} />}
									cursor={CHART_TOOLTIP_CURSOR_BAR}
									{...ANIMATION_PROPS}
								/>
								<Bar
									dataKey="sent"
									name="Sent"
									fill={sentColor}
									radius={BAR_RADIUS.vertical}
									stackId="sends"
								/>
								<Bar
									dataKey="failed"
									name="Failed"
									fill={failedColor}
									radius={BAR_RADIUS.vertical}
									stackId="sends"
								/>
							</BarChart>
						</ResponsiveContainer>
					</ChartFrame>
				</LayerCard.Body>
			)}
		</LayerCard>
	);
}
