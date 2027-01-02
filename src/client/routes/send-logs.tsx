import { Badge, Button, LayerCard, toast } from "@nocoo/basalt";
import { Banner } from "@nocoo/basalt/components/banner";
import { Collapsible, CollapsibleContent } from "@nocoo/basalt/components/collapsible";
import { Pagination } from "@nocoo/basalt/components/pagination";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@nocoo/basalt/components/select";
import { Loader2, Mail, X } from "@nocoo/basalt/icons";
import { Trigger as CollapsibleRowTrigger } from "@nocoo/basalt/primitives/collapsible";
import { useCallback, useEffect, useMemo, useState } from "react";

import { LogTableSkeleton } from "@/components/skeletons";
import { SortHeader } from "@/components/sort-header";

interface SendLog {
	id: string;
	project_id: string;
	idempotency_key: string | null;
	payload_hash: string | null;
	template_id: string | null;
	recipient_id: string | null;
	to_email: string;
	subject: string;
	status: "sending" | "sent" | "failed";
	resend_id: string | null;
	provider_id: string | null;
	provider_type: "resend" | "cloudflare" | "legacy" | null;
	provider_message_id: string | null;
	error_message: string | null;
	created_at: string;
	sent_at: string | null;
}

function providerMessageLabel(log: { provider_type: SendLog["provider_type"] }): string {
	switch (log.provider_type) {
		case "cloudflare":
			return "Cloudflare Message ID";
		case "resend":
		case "legacy":
			return "Resend ID";
		default:
			return "Provider Message ID";
	}
}

function providerMessageValue(log: SendLog): string | null {
	return log.provider_message_id ?? log.resend_id ?? null;
}

interface Project {
	id: string;
	name: string;
}

const PAGE_SIZE = 20;

function statusBadgeProps(status: string): {
	tone: "success" | "neutral" | "danger";
	variant: "soft" | "outline";
} {
	switch (status) {
		case "sent":
			return { tone: "success", variant: "soft" };
		case "sending":
			return { tone: "neutral", variant: "soft" };
		case "failed":
			return { tone: "danger", variant: "soft" };
		default:
			return { tone: "neutral", variant: "outline" };
	}
}

function formatDate(iso: string): string {
	const d = new Date(iso);
	return d.toLocaleString(undefined, {
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function SendLogsPage() {
	const [logs, setLogs] = useState<SendLog[] | null>(null);
	const [projects, setProjects] = useState<Project[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	// Filters
	const [filterProject, setFilterProject] = useState("all");
	const [filterStatus, setFilterStatus] = useState("all");
	const [page, setPage] = useState(1);
	const [total, setTotal] = useState(0);
	const [expandedId, setExpandedId] = useState<string | null>(null);

	// Sort state
	const [sortKey, setSortKey] = useState("created_at");
	const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

	function handleSort(key: string) {
		if (key === sortKey) {
			setSortDir((d) => (d === "asc" ? "desc" : "asc"));
		} else {
			setSortKey(key);
			setSortDir("desc");
		}
	}

	const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	const hasFilters = filterProject !== "all" || filterStatus !== "all";

	const fetchData = useCallback(async () => {
		try {
			setLoading(true);
			setError(null);

			const params = new URLSearchParams();
			params.set("limit", String(PAGE_SIZE));
			params.set("offset", String((page - 1) * PAGE_SIZE));
			if (filterProject !== "all") params.set("projectId", filterProject);
			if (filterStatus !== "all") params.set("status", filterStatus);

			const [logsRes, projectsRes] = await Promise.all([
				fetch(`/api/send-logs?${params.toString()}`),
				fetch("/api/projects"),
			]);

			if (logsRes.ok) {
				const data = (await logsRes.json()) as SendLog[];
				setLogs(data);
				setTotal(
					data.length < PAGE_SIZE ? (page - 1) * PAGE_SIZE + data.length : (page + 1) * PAGE_SIZE,
				);
			}
			if (projectsRes.ok) setProjects((await projectsRes.json()) as Project[]);
		} catch {
			setError("Failed to load send logs");
			toast.danger("Failed to load send logs");
		} finally {
			setLoading(false);
		}
	}, [page, filterProject, filterStatus]);

	useEffect(() => {
		void fetchData();
	}, [fetchData]);

	const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

	const sortedLogs = useMemo(() => {
		if (!logs) return null;
		return [...logs].sort((a, b) => {
			let aVal: string | number;
			let bVal: string | number;

			switch (sortKey) {
				case "status":
					aVal = a.status;
					bVal = b.status;
					break;
				case "to_email":
					aVal = a.to_email.toLowerCase();
					bVal = b.to_email.toLowerCase();
					break;
				case "subject":
					aVal = a.subject.toLowerCase();
					bVal = b.subject.toLowerCase();
					break;
				case "project":
					aVal = (projectMap.get(a.project_id) ?? a.project_id).toLowerCase();
					bVal = (projectMap.get(b.project_id) ?? b.project_id).toLowerCase();
					break;
				default:
					aVal = a.created_at;
					bVal = b.created_at;
					break;
			}

			if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
			if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
			return 0;
		});
	}, [logs, sortKey, sortDir, projectMap]);

	function clearFilters() {
		setFilterProject("all");
		setFilterStatus("all");
		setPage(1);
	}

	return (
		<div className="flex flex-col gap-6">
			<div>
				<h1 className="text-basalt-xl md:text-basalt-3xl font-semibold">Send Logs</h1>
				<p className="text-basalt-sm text-basalt-muted-foreground mt-1">
					Authoritative email send history.
				</p>
			</div>

			{/* Filters */}
			<div className="flex flex-wrap items-center gap-2">
				<Select
					value={filterProject}
					onValueChange={(v: string) => {
						setFilterProject(v);
						setPage(1);
					}}
				>
					<SelectTrigger className="w-44">
						<SelectValue placeholder="All Projects" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Projects</SelectItem>
						{projects.map((p) => (
							<SelectItem key={p.id} value={p.id}>
								{p.name}
							</SelectItem>
						))}
					</SelectContent>
				</Select>

				<Select
					value={filterStatus}
					onValueChange={(v: string) => {
						setFilterStatus(v);
						setPage(1);
					}}
				>
					<SelectTrigger className="w-36">
						<SelectValue placeholder="All Statuses" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Statuses</SelectItem>
						<SelectItem value="sent">Sent</SelectItem>
						<SelectItem value="sending">Sending</SelectItem>
						<SelectItem value="failed">Failed</SelectItem>
					</SelectContent>
				</Select>

				{hasFilters && (
					<Button variant="ghost" size="sm" icon={<X />} onClick={clearFilters}>
						Clear filters
					</Button>
				)}
			</div>

			{/* Content */}
			{loading && !logs ? (
				<LogTableSkeleton columns={5} />
			) : error && !logs ? (
				<Banner
					tone="danger"
					title={error}
					action={
						<Banner.Action variant="secondary" onClick={() => void fetchData()}>
							Retry
						</Banner.Action>
					}
				/>
			) : logs && logs.length === 0 ? (
				<LayerCard>
					<LayerCard.Empty
						icon={<Mail />}
						title={hasFilters ? "No logs match your filters" : "No send logs yet"}
						description={
							hasFilters
								? "Try adjusting your filters."
								: "Send logs will appear here when emails are sent via webhooks."
						}
						action={
							hasFilters ? (
								<Button variant="outline" size="sm" onClick={clearFilters}>
									Clear filters
								</Button>
							) : undefined
						}
					/>
				</LayerCard>
			) : (
				<div className="relative flex flex-col gap-3">
					{loading && logs && (
						<div className="absolute inset-0 flex items-center justify-center bg-basalt-background/50 rounded-basalt-card z-10">
							<Loader2 className="h-5 w-5 animate-spin text-basalt-muted-foreground" />
						</div>
					)}

					<LayerCard padding="none">
						{/* Table header — desktop */}
						<div className="hidden md:flex items-center gap-3 px-4 py-2 text-basalt-sm text-basalt-muted-foreground border-b border-basalt-border">
							<SortHeader
								label="Status"
								sortKey="status"
								currentSort={sortKey}
								currentDir={sortDir}
								onSort={handleSort}
								className="w-20 shrink-0"
							/>
							<SortHeader
								label="Recipient"
								sortKey="to_email"
								currentSort={sortKey}
								currentDir={sortDir}
								onSort={handleSort}
								className="flex-1 min-w-0"
							/>
							<SortHeader
								label="Subject"
								sortKey="subject"
								currentSort={sortKey}
								currentDir={sortDir}
								onSort={handleSort}
								className="w-48 shrink-0"
							/>
							<SortHeader
								label="Project"
								sortKey="project"
								currentSort={sortKey}
								currentDir={sortDir}
								onSort={handleSort}
								className="w-32 shrink-0"
							/>
							<SortHeader
								label="Date"
								sortKey="created_at"
								currentSort={sortKey}
								currentDir={sortDir}
								onSort={handleSort}
								className="w-32 shrink-0"
							/>
						</div>

						<div className="flex flex-col divide-y divide-basalt-border">
							{sortedLogs?.map((log) => (
								<Collapsible
									key={log.id}
									open={expandedId === log.id}
									onOpenChange={(open) => setExpandedId(open ? log.id : null)}
								>
									<CollapsibleRowTrigger className="basalt-focus basalt-focus-inset w-full flex flex-col gap-1 md:flex-row md:items-center md:gap-3 px-4 py-3 text-left hover:bg-basalt-hover/50 transition-colors cursor-pointer">
										<span className="md:w-20 md:shrink-0">
											<Badge {...statusBadgeProps(log.status)}>{log.status}</Badge>
										</span>
										<span className="w-full min-w-0 truncate text-basalt-sm text-basalt-foreground md:w-auto md:flex-1">
											{log.to_email}
										</span>
										<span className="w-full min-w-0 truncate text-basalt-xs text-basalt-muted-foreground md:w-48 md:shrink-0">
											{log.subject}
										</span>
										<span className="w-full min-w-0 truncate text-basalt-xs text-basalt-muted-foreground md:w-32 md:shrink-0">
											{projectMap.get(log.project_id) ?? log.project_id.slice(0, 8)}
										</span>
										<span className="text-basalt-xs text-basalt-muted-foreground md:w-32 md:shrink-0">
											{formatDate(log.created_at)}
										</span>
									</CollapsibleRowTrigger>

									<CollapsibleContent unstyled>
										<div className="mx-4 mb-3 rounded-b-basalt-md border border-t-0 border-basalt-border bg-basalt-card px-4 py-3">
											<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
												<div className="min-w-0">
													<span className="text-basalt-xs text-basalt-muted-foreground block mb-1">
														ID
													</span>
													<span className="text-basalt-xs font-mono text-basalt-foreground break-all">
														{log.id}
													</span>
												</div>
												{providerMessageValue(log) && (
													<div className="min-w-0">
														<span className="text-basalt-xs text-basalt-muted-foreground block mb-1">
															{providerMessageLabel(log)}
														</span>
														<span className="text-basalt-xs font-mono text-basalt-foreground break-all">
															{providerMessageValue(log)}
														</span>
													</div>
												)}
												{log.idempotency_key && (
													<div className="min-w-0">
														<span className="text-basalt-xs text-basalt-muted-foreground block mb-1">
															Idempotency Key
														</span>
														<span className="text-basalt-xs font-mono text-basalt-foreground break-all">
															{log.idempotency_key}
														</span>
													</div>
												)}
												{log.error_message && (
													<div className="min-w-0 md:col-span-2">
														<span className="text-basalt-xs text-basalt-muted-foreground block mb-1">
															Error
														</span>
														<span className="text-basalt-xs text-basalt-danger break-all">
															{log.error_message}
														</span>
													</div>
												)}
												{log.sent_at && (
													<div className="min-w-0">
														<span className="text-basalt-xs text-basalt-muted-foreground block mb-1">
															Sent At
														</span>
														<span className="text-basalt-xs text-basalt-foreground">
															{formatDate(log.sent_at)}
														</span>
													</div>
												)}
												<div className="min-w-0">
													<span className="text-basalt-xs text-basalt-muted-foreground block mb-1">
														Created
													</span>
													<span className="text-basalt-xs text-basalt-foreground">
														{formatDate(log.created_at)}
													</span>
												</div>
											</div>
										</div>
									</CollapsibleContent>
								</Collapsible>
							))}
						</div>
					</LayerCard>

					{/* Pagination */}
					{totalPages > 1 && (
						<div className="flex flex-wrap items-center justify-between gap-2 pt-1">
							<span className="text-basalt-xs text-basalt-muted-foreground">
								Page {page} of {totalPages}
							</span>
							<Pagination
								page={page}
								pageCount={totalPages}
								onPageChange={setPage}
								showPageNumbers
							/>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
