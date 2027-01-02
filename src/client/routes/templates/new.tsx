import { Button, Input, Label, toast } from "@nocoo/basalt";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@nocoo/basalt/components/select";
import { Textarea } from "@nocoo/basalt/components/textarea";
import { Plus, Trash2 } from "@nocoo/basalt/icons";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

interface Project {
	id: string;
	name: string;
}

interface Variable {
	name: string;
	type: "string" | "number" | "boolean";
	required: boolean;
	default?: string | undefined;
}

/** Client-only row id for React keys; never persisted to the API. */
interface EditorVariable extends Variable {
	uid: string;
}

function withUid(v: Variable): EditorVariable {
	return { ...v, uid: crypto.randomUUID() };
}

function stripUid(v: EditorVariable): Variable {
	const { uid: _, ...rest } = v;
	void _;
	return rest;
}

export function NewTemplatePage() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const preselectedProjectId = searchParams.get("projectId");

	const [projects, setProjects] = useState<Project[]>([]);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const [projectId, setProjectId] = useState(preselectedProjectId ?? "");
	const [name, setName] = useState("");
	const [slug, setSlug] = useState("");
	const [subject, setSubject] = useState("");
	const [bodyMarkdown, setBodyMarkdown] = useState("");
	const [variables, setVariables] = useState<EditorVariable[]>([]);

	const fetchProjects = useCallback(async () => {
		try {
			const res = await fetch("/api/projects");
			if (res.ok) setProjects((await res.json()) as Project[]);
		} catch {
			// ignore
		}
	}, []);

	useEffect(() => {
		void fetchProjects();
	}, [fetchProjects]);

	function handleNameChange(value: string) {
		setName(value);
		if (!slug || slug === nameToSlug(name)) {
			setSlug(nameToSlug(value));
		}
	}

	function nameToSlug(n: string): string {
		return n
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-|-$/g, "")
			.slice(0, 64);
	}

	function addVariable() {
		setVariables([...variables, withUid({ name: "", type: "string", required: true })]);
	}

	function updateVariable(index: number, updates: Partial<Variable>) {
		setVariables((prev) => prev.map((v, i) => (i === index ? { ...v, ...updates } : v)));
	}

	function removeVariable(index: number) {
		setVariables((prev) => prev.filter((_, i) => i !== index));
	}

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError(null);

		try {
			setSaving(true);
			const res = await fetch("/api/templates", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					project_id: projectId,
					name: name.trim(),
					slug: slug.trim(),
					subject: subject.trim(),
					body_markdown: bodyMarkdown,
					variables: variables.length > 0 ? variables.map(stripUid) : undefined,
				}),
			});

			if (!res.ok) {
				const data = (await res.json()) as { error?: string };
				throw new Error(data.error ?? "Failed to create template");
			}

			const template = (await res.json()) as { id: string };
			toast.success("Template created");
			void navigate(`/templates/${template.id}`);
		} catch (err) {
			const message = err instanceof Error ? err.message : "Failed to create template";
			setError(message);
			toast.danger(message);
		} finally {
			setSaving(false);
		}
	}

	const canSubmit =
		Boolean(projectId && name.trim() && slug.trim() && subject.trim() && bodyMarkdown.trim()) &&
		!saving;

	return (
		<div className="flex flex-col gap-6 max-w-2xl">
			<div>
				<h1 className="text-basalt-xl md:text-basalt-3xl font-semibold">New Template</h1>
				<p className="text-basalt-sm text-basalt-muted-foreground mt-1">
					Create a Markdown email template with optional variables.
				</p>
			</div>

			<form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
				<div className="flex flex-col gap-2">
					<Label htmlFor="project">Project</Label>
					<Select value={projectId} onValueChange={setProjectId}>
						<SelectTrigger id="project">
							<SelectValue placeholder="Select a project" />
						</SelectTrigger>
						<SelectContent>
							{projects.map((p) => (
								<SelectItem key={p.id} value={p.id}>
									{p.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
					<div className="flex min-w-0 flex-col gap-2">
						<Label htmlFor="name">Name</Label>
						<Input
							id="name"
							value={name}
							onChange={(e) => handleNameChange(e.target.value)}
							placeholder="Welcome Email"
							maxLength={128}
							disabled={saving}
						/>
					</div>
					<div className="flex min-w-0 flex-col gap-2">
						<Label htmlFor="slug">Slug</Label>
						<Input
							id="slug"
							value={slug}
							onChange={(e) => setSlug(e.target.value)}
							placeholder="welcome-email"
							maxLength={64}
							disabled={saving}
							className="font-mono"
						/>
					</div>
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor="subject">Subject Line</Label>
					<Input
						id="subject"
						value={subject}
						onChange={(e) => setSubject(e.target.value)}
						placeholder="Welcome to {{app_name}}"
						maxLength={500}
						disabled={saving}
					/>
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor="body">Body (Markdown)</Label>
					<Textarea
						id="body"
						value={bodyMarkdown}
						onChange={(e) => setBodyMarkdown(e.target.value)}
						placeholder={"# Welcome, {{name}}!\n\nThank you for signing up..."}
						rows={12}
						disabled={saving}
						className="font-mono"
					/>
					<p className="text-basalt-xs text-basalt-muted-foreground">
						Use {"{{variable_name}}"} for dynamic content. Markdown will be converted to HTML.
					</p>
				</div>

				{/* Variables */}
				<div className="flex flex-col gap-3">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<Label>Variables</Label>
						<Button type="button" variant="outline" size="sm" icon={<Plus />} onClick={addVariable}>
							Add Variable
						</Button>
					</div>

					{variables.map((v, i) => (
						<div
							key={v.uid}
							className="flex items-start gap-2 rounded-basalt-md bg-basalt-secondary p-3"
						>
							<div className="grid grid-cols-1 sm:grid-cols-4 gap-2 flex-1 min-w-0">
								<Input
									size="sm"
									placeholder="name"
									value={v.name}
									onChange={(e) => updateVariable(i, { name: e.target.value })}
									className="font-mono"
									disabled={saving}
								/>
								<Select
									value={v.type}
									onValueChange={(val: string) =>
										updateVariable(i, { type: val as Variable["type"] })
									}
								>
									<SelectTrigger size="sm">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="string">string</SelectItem>
										<SelectItem value="number">number</SelectItem>
										<SelectItem value="boolean">boolean</SelectItem>
									</SelectContent>
								</Select>
								<Select
									value={v.required ? "required" : "optional"}
									onValueChange={(val: string) =>
										updateVariable(i, { required: val === "required" })
									}
								>
									<SelectTrigger size="sm">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="required">Required</SelectItem>
										<SelectItem value="optional">Optional</SelectItem>
									</SelectContent>
								</Select>
								{!v.required && (
									<Input
										size="sm"
										placeholder="default"
										value={v.default ?? ""}
										onChange={(e) => updateVariable(i, { default: e.target.value || undefined })}
										disabled={saving}
									/>
								)}
							</div>
							<Button
								type="button"
								variant="ghost"
								size="icon-sm"
								aria-label="Remove variable"
								icon={<Trash2 />}
								onClick={() => removeVariable(i)}
								className="text-basalt-muted-foreground hover:text-basalt-danger"
							/>
						</div>
					))}
				</div>

				{error && <p className="text-basalt-sm text-basalt-danger">{error}</p>}

				<div className="flex items-center gap-3 pt-2">
					<Button type="submit" loading={saving} disabled={!canSubmit}>
						Create Template
					</Button>
					<Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={saving}>
						Cancel
					</Button>
				</div>
			</form>
		</div>
	);
}
