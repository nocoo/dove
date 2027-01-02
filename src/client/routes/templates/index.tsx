import { Button, LayerCard, toast } from "@nocoo/basalt";
import { Banner } from "@nocoo/basalt/components/banner";
import { FileText, Plus } from "@nocoo/basalt/icons";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";

import { TemplatesListSkeleton } from "@/components/skeletons";

interface Template {
	id: string;
	project_id: string;
	slug: string;
	name: string;
	subject: string;
	body_markdown: string;
	variables: string | null;
	created_at: string;
	updated_at: string;
}

interface Project {
	id: string;
	name: string;
}

export function TemplatesPage() {
	const navigate = useNavigate();
	const [templates, setTemplates] = useState<Template[] | null>(null);
	const [projects, setProjects] = useState<Project[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const fetchData = useCallback(async () => {
		try {
			setLoading(true);
			setError(null);
			const [templatesRes, projectsRes] = await Promise.all([
				fetch("/api/templates"),
				fetch("/api/projects"),
			]);

			if (templatesRes.ok) setTemplates((await templatesRes.json()) as Template[]);
			if (projectsRes.ok) setProjects((await projectsRes.json()) as Project[]);
		} catch {
			setError("Failed to load templates");
			toast.danger("Failed to load templates");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchData();
	}, [fetchData]);

	// Group templates by project
	const projectMap = new Map(projects.map((p) => [p.id, p.name]));
	const grouped = new Map<string, Template[]>();
	if (templates) {
		for (const t of templates) {
			const list = grouped.get(t.project_id) ?? [];
			list.push(t);
			grouped.set(t.project_id, list);
		}
	}

	return (
		<div className="flex flex-col gap-6">
			{/* Header */}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="min-w-0">
					<h1 className="text-basalt-xl md:text-basalt-3xl font-semibold">Templates</h1>
					<p className="text-basalt-sm text-basalt-muted-foreground mt-1">
						Email templates across all projects.
					</p>
				</div>
				<Button size="sm" icon={<Plus />} onClick={() => void navigate("/templates/new")}>
					New Template
				</Button>
			</div>

			{/* Content */}
			{loading && !templates ? (
				<TemplatesListSkeleton />
			) : error && !templates ? (
				<Banner
					tone="danger"
					title={error}
					action={
						<Banner.Action variant="secondary" onClick={() => void fetchData()}>
							Retry
						</Banner.Action>
					}
				/>
			) : templates && templates.length === 0 ? (
				<LayerCard>
					<LayerCard.Empty
						icon={<FileText />}
						title="No templates yet"
						description="Create a template to define reusable email content."
						action={
							<Button size="sm" icon={<Plus />} onClick={() => void navigate("/templates/new")}>
								Create Template
							</Button>
						}
					/>
				</LayerCard>
			) : (
				<div className="flex flex-col gap-6">
					{Array.from(grouped.entries()).map(([projectId, tmps]) => (
						<div key={projectId}>
							<h2 className="text-basalt-sm font-medium text-basalt-muted-foreground uppercase tracking-wide mb-3">
								{projectMap.get(projectId) ?? "Unknown Project"}
							</h2>
							<LayerCard padding="none">
								<div className="divide-y divide-basalt-border/50">
									{tmps.map((t) => (
										<Link
											key={t.id}
											to={`/templates/${t.id}`}
											className="flex items-center gap-3 px-4 py-3 hover:bg-basalt-hover/50 transition-colors duration-150"
										>
											<div className="min-w-0 flex-1">
												<p className="text-basalt-sm font-medium text-basalt-foreground truncate">
													{t.name}
												</p>
												<p className="text-basalt-xs text-basalt-muted-foreground mt-1 truncate">
													<span className="font-mono">{t.slug}</span>
													<span className="mx-2 text-basalt-border">·</span>
													<span>{t.subject}</span>
												</p>
											</div>
											<time className="hidden sm:block text-basalt-xs text-basalt-muted-foreground tabular-nums shrink-0">
												{new Date(t.updated_at).toLocaleDateString(undefined, {
													month: "short",
													day: "numeric",
												})}
											</time>
										</Link>
									))}
								</div>
							</LayerCard>
						</div>
					))}
				</div>
			)}
		</div>
	);
}
