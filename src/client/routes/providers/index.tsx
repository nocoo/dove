import { Button, LayerCard, toast } from "@nocoo/basalt";
import { Banner } from "@nocoo/basalt/components/banner";
import {
	AlertCircle,
	ArrowRight,
	CheckCircle2,
	Loader2,
	Plus,
	Server,
	XCircle,
} from "@nocoo/basalt/icons";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";

import { ProjectsListSkeleton } from "@/components/skeletons";

interface ProviderSummary {
	id: string;
	name: string;
	type: "resend" | "cloudflare";
	domain: string;
	config: Record<string, string>;
	created_at: string;
	updated_at: string;
}

interface HealthStatus {
	healthy: boolean;
	configValid: boolean;
	configError: string | null;
	reachable: boolean | null;
	reachableError: string | null;
	checkedAt: string;
}

function HealthBadge({ loading, health }: { loading: boolean; health: HealthStatus | null }) {
	if (loading) {
		return (
			<span className="inline-flex items-center gap-1 text-basalt-xs text-basalt-muted-foreground">
				<Loader2 className="h-3 w-3 animate-spin" />
				Checking…
			</span>
		);
	}
	if (!health) {
		return (
			<span className="inline-flex items-center gap-1 text-basalt-xs text-basalt-muted-foreground">
				<AlertCircle className="h-3 w-3" strokeWidth={1.5} />
				Unknown
			</span>
		);
	}
	if (!health.configValid) {
		return (
			<span
				className="inline-flex items-center gap-1 text-basalt-xs text-basalt-danger"
				title={health.configError ?? "Invalid config"}
			>
				<XCircle className="h-3 w-3" strokeWidth={1.5} />
				Invalid config
			</span>
		);
	}
	if (health.reachable === false) {
		return (
			<span
				className="inline-flex items-center gap-1 text-basalt-xs text-basalt-warning"
				title={health.reachableError ?? "Unreachable"}
			>
				<AlertCircle className="h-3 w-3" strokeWidth={1.5} />
				Unreachable
			</span>
		);
	}
	return (
		<span className="inline-flex items-center gap-1 text-basalt-xs text-basalt-success">
			<CheckCircle2 className="h-3 w-3" strokeWidth={1.5} />
			Healthy
		</span>
	);
}

export function ProvidersPage() {
	const navigate = useNavigate();
	const [providers, setProviders] = useState<ProviderSummary[] | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [healthById, setHealthById] = useState<Record<string, HealthStatus>>({});
	const [healthLoadingById, setHealthLoadingById] = useState<Record<string, boolean>>({});

	const fetchProviders = useCallback(async () => {
		try {
			setLoading(true);
			setError(null);
			const res = await fetch("/api/providers");
			if (!res.ok) throw new Error("Failed to fetch providers");
			setProviders((await res.json()) as ProviderSummary[]);
		} catch {
			setError("Failed to load providers");
			toast.danger("Failed to load providers");
		} finally {
			setLoading(false);
		}
	}, []);

	const fetchHealth = useCallback(async (id: string) => {
		setHealthLoadingById((m) => ({ ...m, [id]: true }));
		try {
			const res = await fetch(`/api/providers/${id}/health`);
			if (!res.ok) return;
			const h = (await res.json()) as HealthStatus;
			setHealthById((m) => ({ ...m, [id]: h }));
		} catch {
			// leave as unknown
		} finally {
			setHealthLoadingById((m) => ({ ...m, [id]: false }));
		}
	}, []);

	useEffect(() => {
		void fetchProviders();
	}, [fetchProviders]);

	useEffect(() => {
		if (!providers) return;
		for (const p of providers) {
			void fetchHealth(p.id);
		}
	}, [providers, fetchHealth]);

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="min-w-0">
					<h1 className="text-basalt-xl md:text-basalt-3xl font-semibold">Providers</h1>
					<p className="text-basalt-sm text-basalt-muted-foreground mt-1">
						Outbound email backends. Each project picks one; health here is a cheap probe, not a
						guarantee of delivery.
					</p>
				</div>
				<Button size="sm" icon={<Plus />} onClick={() => void navigate("/providers/new")}>
					New Provider
				</Button>
			</div>

			{loading && !providers ? (
				<ProjectsListSkeleton />
			) : error && !providers ? (
				<Banner
					tone="danger"
					title={error}
					action={
						<Banner.Action variant="secondary" onClick={() => void fetchProviders()}>
							Retry
						</Banner.Action>
					}
				/>
			) : providers && providers.length === 0 ? (
				<LayerCard>
					<LayerCard.Empty
						icon={<Server />}
						title="No providers configured"
						description="Add a Resend or Cloudflare provider to start sending emails."
						action={
							<Button size="sm" icon={<Plus />} onClick={() => void navigate("/providers/new")}>
								Create Provider
							</Button>
						}
					/>
				</LayerCard>
			) : (
				<div className="relative">
					{loading && providers && (
						<div className="absolute inset-0 flex items-center justify-center bg-basalt-background/50 rounded-basalt-card z-10">
							<Loader2 className="h-5 w-5 animate-spin text-basalt-muted-foreground" />
						</div>
					)}
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
						{providers?.map((p) => (
							<LayerCard key={p.id} asChild>
								<Link
									to={`/providers/${p.id}`}
									className="group block min-w-0 transition-colors hover:bg-basalt-hover/60"
								>
									<div className="flex items-center justify-between gap-2">
										<div className="flex items-center gap-3 min-w-0">
											<div className="shrink-0 rounded-basalt-sm bg-basalt-card p-2">
												<Server
													className="h-4 w-4 text-basalt-muted-foreground"
													strokeWidth={1.5}
												/>
											</div>
											<div className="min-w-0">
												<p className="text-basalt-sm font-medium text-basalt-foreground truncate">
													{p.name}
												</p>
												<p className="text-basalt-xs text-basalt-muted-foreground truncate">
													{p.type} · {p.domain}
												</p>
											</div>
										</div>
										<ArrowRight
											className="shrink-0 h-3.5 w-3.5 text-basalt-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-200"
											strokeWidth={1.5}
										/>
									</div>
									<div className="ps-11 mt-2">
										<HealthBadge
											loading={healthLoadingById[p.id] ?? false}
											health={healthById[p.id] ?? null}
										/>
									</div>
								</Link>
							</LayerCard>
						))}
					</div>
				</div>
			)}
		</div>
	);
}
