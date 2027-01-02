import { Button, LayerCard, toast } from "@nocoo/basalt";
import { Banner } from "@nocoo/basalt/components/banner";
import { ArrowRight, FolderKanban, Loader2, Mail, Plus } from "@nocoo/basalt/icons";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";

import { ProjectsListSkeleton } from "@/components/skeletons";

interface ProjectSummary {
	id: string;
	name: string;
	description: string | null;
	email_prefix: string;
	from_name: string;
	quota_daily: number;
	quota_monthly: number;
	created_at: string;
	updated_at: string;
}

export function ProjectsPage() {
	const navigate = useNavigate();
	const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const fetchProjects = useCallback(async () => {
		try {
			setLoading(true);
			setError(null);
			const res = await fetch("/api/projects");
			if (!res.ok) throw new Error("Failed to fetch projects");
			setProjects((await res.json()) as ProjectSummary[]);
		} catch {
			setError("Failed to load projects");
			toast.danger("Failed to load projects");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchProjects();
	}, [fetchProjects]);

	return (
		<div className="flex flex-col gap-6">
			{/* Header */}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="min-w-0">
					<h1 className="text-basalt-xl md:text-basalt-3xl font-semibold">Projects</h1>
					<p className="text-basalt-sm text-basalt-muted-foreground mt-1">
						Manage email relay projects, quotas, and webhook tokens.
					</p>
				</div>
				<Button size="sm" icon={<Plus />} onClick={() => void navigate("/projects/new")}>
					New Project
				</Button>
			</div>

			{/* Content */}
			{loading && !projects ? (
				<ProjectsListSkeleton />
			) : error && !projects ? (
				<Banner
					tone="danger"
					title={error}
					action={
						<Banner.Action variant="secondary" onClick={() => void fetchProjects()}>
							Retry
						</Banner.Action>
					}
				/>
			) : projects && projects.length === 0 ? (
				<LayerCard>
					<LayerCard.Empty
						icon={<FolderKanban />}
						title="No projects yet"
						description="Create your first project to start sending emails."
						action={
							<Button size="sm" icon={<Plus />} onClick={() => void navigate("/projects/new")}>
								Create Project
							</Button>
						}
					/>
				</LayerCard>
			) : (
				<div className="relative">
					{/* Loading overlay for refetches */}
					{loading && projects && (
						<div className="absolute inset-0 flex items-center justify-center bg-basalt-background/50 rounded-basalt-card z-10">
							<Loader2 className="h-5 w-5 animate-spin text-basalt-muted-foreground" />
						</div>
					)}

					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
						{projects?.map((project) => (
							<LayerCard key={project.id} asChild>
								<Link
									to={`/projects/${project.id}`}
									className="group block min-w-0 transition-colors hover:bg-basalt-hover/60"
								>
									<div className="flex items-center justify-between gap-2">
										<div className="flex items-center gap-3 min-w-0">
											<div className="shrink-0 rounded-basalt-sm bg-basalt-card p-2">
												<Mail className="h-4 w-4 text-basalt-muted-foreground" strokeWidth={1.5} />
											</div>
											<div className="min-w-0">
												<p className="text-basalt-sm font-medium text-basalt-foreground truncate">
													{project.name}
												</p>
												<p className="text-basalt-xs text-basalt-muted-foreground truncate">
													{project.from_name} · {project.email_prefix} · {project.quota_daily}/day ·{" "}
													{project.quota_monthly}/mo
												</p>
											</div>
										</div>
										<ArrowRight
											className="shrink-0 h-3.5 w-3.5 text-basalt-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-200"
											strokeWidth={1.5}
										/>
									</div>

									{project.description && (
										<p className="text-basalt-xs text-basalt-muted-foreground mt-2 line-clamp-1 ps-11">
											{project.description}
										</p>
									)}
								</Link>
							</LayerCard>
						))}
					</div>
				</div>
			)}
		</div>
	);
}
