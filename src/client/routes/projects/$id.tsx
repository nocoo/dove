import { Button, Input, Label, LayerCard, Switch, toast } from "@nocoo/basalt";
import { Banner } from "@nocoo/basalt/components/banner";
import { ClipboardText } from "@nocoo/basalt/components/clipboard-text";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@nocoo/basalt/components/dialog";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@nocoo/basalt/components/select";
import { Textarea } from "@nocoo/basalt/components/textarea";
import { Eye, EyeOff, FileText, Globe, Plus, RefreshCw, Trash2, Users } from "@nocoo/basalt/icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { ProjectDetailSkeleton } from "@/components/skeletons";

interface Project {
	id: string;
	name: string;
	description: string | null;
	email_prefix: string;
	from_name: string;
	quota_daily: number;
	quota_monthly: number;
	provider_id: string | null;
	allow_unknown_recipients: boolean;
	created_at: string;
	updated_at: string;
}

interface ProviderOption {
	id: string;
	name: string;
	type: "resend" | "cloudflare";
	domain: string;
}

interface Recipient {
	id: string;
	project_id: string;
	name: string;
	email: string;
	created_at: string;
}

interface Template {
	id: string;
	project_id: string;
	slug: string;
	name: string;
	subject: string;
	created_at: string;
}

export function ProjectDetailPage() {
	const navigate = useNavigate();
	const { id: projectId } = useParams<"id">();
	const [project, setProject] = useState<Project | null>(null);
	const [recipients, setRecipients] = useState<Recipient[]>([]);
	const [templates, setTemplates] = useState<Template[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);

	// Form state
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [emailPrefix, setEmailPrefix] = useState("");
	const [fromName, setFromName] = useState("");
	const [quotaDaily, setQuotaDaily] = useState("");
	const [quotaMonthly, setQuotaMonthly] = useState("");

	// Provider selector
	const [providerId, setProviderId] = useState<string>("");
	const [providers, setProviders] = useState<ProviderOption[]>([]);

	// Token state
	const [token, setToken] = useState<string | null>(null);
	const [tokenVisible, setTokenVisible] = useState(false);
	const [regenerating, setRegenerating] = useState(false);

	// Recipient form
	const [showAddRecipient, setShowAddRecipient] = useState(false);
	const [newRecipientName, setNewRecipientName] = useState("");
	const [newRecipientEmail, setNewRecipientEmail] = useState("");
	const [addingRecipient, setAddingRecipient] = useState(false);

	// Delete state
	const [deleting, setDeleting] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [deletingRecipientId, setDeletingRecipientId] = useState<string | null>(null);
	const [recipientToDelete, setRecipientToDelete] = useState<Recipient | null>(null);

	// Recipient mode toggle
	const [allowUnknown, setAllowUnknown] = useState(false);
	const [togglingMode, setTogglingMode] = useState(false);

	const fetchData = useCallback(async () => {
		if (!projectId) return;
		try {
			setLoading(true);
			setError(null);
			const [projectRes, recipientsRes, templatesRes] = await Promise.all([
				fetch(`/api/projects/${projectId}`),
				fetch(`/api/recipients?projectId=${projectId}`),
				fetch(`/api/templates?projectId=${projectId}`),
			]);

			if (!projectRes.ok) throw new Error("Project not found");

			const proj = (await projectRes.json()) as Project;
			setProject(proj);
			setName(proj.name);
			setDescription(proj.description ?? "");
			setEmailPrefix(proj.email_prefix);
			setFromName(proj.from_name);
			setQuotaDaily(String(proj.quota_daily));
			setQuotaMonthly(String(proj.quota_monthly));
			setProviderId(proj.provider_id ?? "");
			setAllowUnknown(proj.allow_unknown_recipients ?? false);

			if (recipientsRes.ok) setRecipients((await recipientsRes.json()) as Recipient[]);
			if (templatesRes.ok) setTemplates((await templatesRes.json()) as Template[]);
		} catch {
			setError("Failed to load project");
			toast.danger("Failed to load project");
		} finally {
			setLoading(false);
		}
	}, [projectId]);

	useEffect(() => {
		void fetchData();
	}, [fetchData]);

	useEffect(() => {
		void (async () => {
			try {
				const res = await fetch("/api/providers");
				if (!res.ok) return;
				const list = (await res.json()) as ProviderOption[];
				setProviders(list);
			} catch {
				// Non-fatal
			}
		})();
	}, []);

	const dirty = useMemo(() => {
		if (!project) return false;
		return (
			name !== project.name ||
			description !== (project.description ?? "") ||
			emailPrefix !== project.email_prefix ||
			fromName !== project.from_name ||
			quotaDaily !== String(project.quota_daily) ||
			quotaMonthly !== String(project.quota_monthly) ||
			providerId !== (project.provider_id ?? "")
		);
	}, [project, name, description, emailPrefix, fromName, quotaDaily, quotaMonthly, providerId]);

	async function handleSave() {
		if (!projectId) return;
		try {
			setSaving(true);
			const res = await fetch(`/api/projects/${projectId}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name: name.trim(),
					description: description.trim() || null,
					email_prefix: emailPrefix.trim(),
					from_name: fromName.trim(),
					quota_daily: parseInt(quotaDaily, 10) || 100,
					quota_monthly: parseInt(quotaMonthly, 10) || 1000,
					provider_id: providerId === "" ? null : providerId,
				}),
			});

			if (!res.ok) throw new Error("Failed to save");
			const updated = (await res.json()) as Project;
			setProject(updated);
			toast.success("Project saved");
		} catch {
			toast.danger("Failed to save project");
		} finally {
			setSaving(false);
		}
	}

	function resetForm() {
		if (!project) return;
		setName(project.name);
		setDescription(project.description ?? "");
		setEmailPrefix(project.email_prefix);
		setFromName(project.from_name);
		setQuotaDaily(String(project.quota_daily));
		setQuotaMonthly(String(project.quota_monthly));
		setProviderId(project.provider_id ?? "");
	}

	async function handleToggleRecipientMode(checked: boolean) {
		if (!projectId) return;
		const previous = allowUnknown;
		try {
			setTogglingMode(true);
			setAllowUnknown(checked);
			const res = await fetch(`/api/projects/${projectId}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ allow_unknown_recipients: checked }),
			});
			if (!res.ok) throw new Error("Failed to update recipient mode");
			const updated = (await res.json()) as Project;
			setProject(updated);
			toast.success(checked ? "Any email address accepted" : "Whitelist mode enabled");
		} catch {
			setAllowUnknown(previous);
			toast.danger("Failed to update recipient mode");
		} finally {
			setTogglingMode(false);
		}
	}

	async function handleRegenerateToken() {
		if (!projectId) return;
		try {
			setRegenerating(true);
			const res = await fetch(`/api/projects/${projectId}/token`, { method: "POST" });
			if (!res.ok) throw new Error("Failed to regenerate token");
			const data = (await res.json()) as { webhook_token: string };
			setToken(data.webhook_token);
			setTokenVisible(true);
			toast.success("Token regenerated. Copy it now — it won't be shown again.");
		} catch {
			toast.danger("Failed to regenerate token");
		} finally {
			setRegenerating(false);
		}
	}

	async function handleAddRecipient(e: React.FormEvent) {
		e.preventDefault();
		if (!projectId) return;
		try {
			setAddingRecipient(true);
			const res = await fetch("/api/recipients", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					project_id: projectId,
					name: newRecipientName.trim(),
					email: newRecipientEmail.trim(),
				}),
			});

			if (!res.ok) {
				const data = (await res.json()) as { error?: string };
				throw new Error(data.error ?? "Failed to add recipient");
			}

			const recipient = (await res.json()) as Recipient;
			setRecipients((prev) => [...prev, recipient]);
			setNewRecipientName("");
			setNewRecipientEmail("");
			setShowAddRecipient(false);
			toast.success("Recipient added");
		} catch (err) {
			toast.danger(err instanceof Error ? err.message : "Failed to add recipient");
		} finally {
			setAddingRecipient(false);
		}
	}

	async function handleDeleteRecipient(recipientId: string) {
		try {
			setDeletingRecipientId(recipientId);
			const res = await fetch(`/api/recipients/${recipientId}`, { method: "DELETE" });
			if (!res.ok) throw new Error("Failed to delete recipient");
			setRecipients((prev) => prev.filter((r) => r.id !== recipientId));
			toast.success("Recipient removed");
		} catch {
			toast.danger("Failed to delete recipient");
		} finally {
			setDeletingRecipientId(null);
			setRecipientToDelete(null);
		}
	}

	async function handleDeleteProject() {
		if (!projectId) return;
		try {
			setDeleting(true);
			const res = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
			if (!res.ok) throw new Error("Failed to delete");
			toast.success("Project deleted");
			void navigate("/projects");
		} catch {
			toast.danger("Failed to delete project");
		} finally {
			setDeleting(false);
			setDeleteDialogOpen(false);
		}
	}

	if (loading) {
		return <ProjectDetailSkeleton />;
	}

	if (error && !project) {
		return (
			<Banner
				tone="danger"
				title={error}
				action={
					<Banner.Action variant="secondary" onClick={() => void navigate("/projects")}>
						Back to Projects
					</Banner.Action>
				}
			/>
		);
	}

	const webhookUrl = `${window.location.origin}/api/webhook/${projectId ?? ""}/send`;

	return (
		<div className="flex flex-col gap-6 max-w-2xl">
			{/* Unsaved changes bar */}
			{dirty && (
				<Banner
					tone="info"
					size="sm"
					description="You have unsaved changes."
					action={
						<>
							<Banner.Action variant="secondary" onClick={resetForm}>
								Reset
							</Banner.Action>
							<Banner.Action
								onClick={() => void handleSave()}
								disabled={!name.trim()}
								loading={saving}
							>
								Save Changes
							</Banner.Action>
						</>
					}
				/>
			)}

			{/* Settings card */}
			<LayerCard>
				<LayerCard.Header>
					<div className="min-w-0 space-y-1">
						<LayerCard.Title>Settings</LayerCard.Title>
						<LayerCard.Description>Project configuration and sender details.</LayerCard.Description>
					</div>
				</LayerCard.Header>
				<LayerCard.Body className="flex flex-col gap-4">
					<div className="flex flex-col gap-2">
						<Label htmlFor="name">Name</Label>
						<Input
							id="name"
							value={name}
							onChange={(e) => setName(e.target.value)}
							maxLength={100}
						/>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="description">
							Description{" "}
							<span className="text-basalt-muted-foreground font-normal">(optional)</span>
						</Label>
						<Textarea
							id="description"
							value={description}
							onChange={(e) => setDescription(e.target.value)}
							maxLength={500}
							rows={2}
						/>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<div className="flex min-w-0 flex-col gap-2">
							<Label htmlFor="email_prefix">Email Prefix</Label>
							<Input
								id="email_prefix"
								value={emailPrefix}
								onChange={(e) => setEmailPrefix(e.target.value)}
								maxLength={64}
							/>
						</div>
						<div className="flex min-w-0 flex-col gap-2">
							<Label htmlFor="from_name">From Name</Label>
							<Input
								id="from_name"
								value={fromName}
								onChange={(e) => setFromName(e.target.value)}
								maxLength={128}
							/>
						</div>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div className="flex min-w-0 flex-col gap-2">
							<Label htmlFor="quota_daily">Daily Quota</Label>
							<Input
								id="quota_daily"
								type="number"
								value={quotaDaily}
								onChange={(e) => setQuotaDaily(e.target.value)}
								min={1}
							/>
						</div>
						<div className="flex min-w-0 flex-col gap-2">
							<Label htmlFor="quota_monthly">Monthly Quota</Label>
							<Input
								id="quota_monthly"
								type="number"
								value={quotaMonthly}
								onChange={(e) => setQuotaMonthly(e.target.value)}
								min={1}
							/>
						</div>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="provider_id">Email Provider</Label>
						<Select
							value={providerId === "" ? "__legacy__" : providerId}
							onValueChange={(v: string) => setProviderId(v === "__legacy__" ? "" : v)}
						>
							<SelectTrigger id="provider_id">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="__legacy__">Legacy (RESEND_API_KEY env)</SelectItem>
								{providers.map((p) => (
									<SelectItem key={p.id} value={p.id}>
										{p.name} — {p.type} · {p.domain}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<p className="text-basalt-xs text-basalt-muted-foreground">
							Picks the outbound backend. Legacy uses the RESEND_API_KEY / RESEND_FROM_DOMAIN env
							vars for backward compat.
						</p>
					</div>
				</LayerCard.Body>
			</LayerCard>

			{/* Webhook token card */}
			<LayerCard>
				<LayerCard.Header>
					<div className="min-w-0 space-y-1">
						<LayerCard.Title>Webhook Token</LayerCard.Title>
						<LayerCard.Description>
							Use this token as a Bearer token to authenticate webhook requests.
						</LayerCard.Description>
					</div>
				</LayerCard.Header>
				<LayerCard.Body className="flex flex-col gap-3">
					<div className="flex flex-col gap-1">
						<Label className="text-basalt-xs text-basalt-muted-foreground">Webhook URL</Label>
						<ClipboardText text={webhookUrl} copyLabel="Copy webhook URL" className="w-full" />
					</div>

					<div className="flex flex-col gap-1">
						<Label className="text-basalt-xs text-basalt-muted-foreground">Project ID</Label>
						<ClipboardText text={projectId ?? ""} copyLabel="Copy project ID" className="w-full" />
					</div>

					<div className="flex flex-col gap-1">
						<Label className="text-basalt-xs text-basalt-muted-foreground">Token</Label>
						{token ? (
							<div className="flex items-center gap-2">
								<ClipboardText
									text={tokenVisible ? token : "••••••••••••••••••••••••••••••••••••••••••••••••"}
									copyText={token}
									copyLabel="Copy webhook token"
									className="flex-1 min-w-0"
								/>
								<Button
									variant={tokenVisible ? "secondary" : "ghost"}
									size="icon"
									aria-label={tokenVisible ? "Hide token" : "Show token"}
									aria-pressed={tokenVisible}
									icon={tokenVisible ? <EyeOff /> : <Eye />}
									onClick={() => setTokenVisible(!tokenVisible)}
								/>
							</div>
						) : (
							<p className="text-basalt-xs text-basalt-muted-foreground">
								Token is hidden for security. Regenerate to get a new one.
							</p>
						)}
					</div>

					<Button
						variant="outline"
						size="sm"
						className="w-fit"
						icon={<RefreshCw />}
						loading={regenerating}
						onClick={() => void handleRegenerateToken()}
					>
						Regenerate Token
					</Button>
				</LayerCard.Body>
			</LayerCard>

			{/* Recipients card */}
			<LayerCard>
				<LayerCard.Header>
					<div className="min-w-0 space-y-1">
						<LayerCard.Title>Recipients</LayerCard.Title>
						<LayerCard.Description>
							Control who can receive emails from this project.
						</LayerCard.Description>
					</div>
					{!allowUnknown && (
						<Button
							variant="outline"
							size="sm"
							icon={<Plus />}
							onClick={() => setShowAddRecipient(!showAddRecipient)}
						>
							Add
						</Button>
					)}
				</LayerCard.Header>
				<LayerCard.Body className="flex flex-col gap-3">
					{/* Recipient mode toggle */}
					<div className="flex items-center justify-between gap-3 rounded-basalt-md border border-basalt-border bg-basalt-card px-4 py-3">
						<div className="flex min-w-0 items-center gap-3">
							<Globe className="h-4 w-4 text-basalt-muted-foreground shrink-0" strokeWidth={1.5} />
							<div className="min-w-0">
								<p className="text-basalt-sm font-medium">Accept any email address</p>
								<p className="text-basalt-xs text-basalt-muted-foreground">
									{allowUnknown
										? "Sends skip the whitelist. Rate limits and quotas still apply."
										: "Only whitelisted recipients can receive emails."}
								</p>
							</div>
						</div>
						<Switch
							checked={allowUnknown}
							onCheckedChange={(checked: boolean) => void handleToggleRecipientMode(checked)}
							disabled={togglingMode}
						/>
					</div>

					{allowUnknown && (
						<p className="text-basalt-xs text-basalt-muted-foreground italic">
							Your existing whitelist is preserved and will re-activate if you turn this off.
						</p>
					)}

					{!allowUnknown && showAddRecipient && (
						<form
							onSubmit={(e) => void handleAddRecipient(e)}
							className="flex flex-col gap-3 rounded-basalt-md bg-basalt-card p-3"
						>
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
								<Input
									placeholder="Name"
									value={newRecipientName}
									onChange={(e) => setNewRecipientName(e.target.value)}
									disabled={addingRecipient}
									className="min-w-0"
								/>
								<Input
									type="email"
									placeholder="email@example.com"
									value={newRecipientEmail}
									onChange={(e) => setNewRecipientEmail(e.target.value)}
									disabled={addingRecipient}
									className="min-w-0"
								/>
							</div>
							<div className="flex items-center gap-2">
								<Button
									type="submit"
									size="sm"
									loading={addingRecipient}
									disabled={!newRecipientName.trim() || !newRecipientEmail.trim()}
								>
									Add Recipient
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									onClick={() => setShowAddRecipient(false)}
								>
									Cancel
								</Button>
							</div>
						</form>
					)}
				</LayerCard.Body>
				{!allowUnknown &&
					(recipients.length === 0 ? (
						<LayerCard.Empty
							icon={<Users />}
							title="No recipients yet"
							description="Add one to start sending emails."
						/>
					) : (
						<LayerCard.Well>
							<div className="divide-y divide-basalt-border/50">
								{recipients.map((r) => (
									<div key={r.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
										<div className="min-w-0 flex-1">
											<p className="text-basalt-sm font-medium text-basalt-foreground truncate">
												{r.name}
											</p>
											<p className="text-basalt-xs text-basalt-muted-foreground truncate">
												{r.email}
											</p>
										</div>
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={`Remove ${r.name}`}
											loading={deletingRecipientId === r.id}
											icon={<Trash2 />}
											onClick={() => setRecipientToDelete(r)}
											className="text-basalt-muted-foreground hover:text-basalt-danger"
										/>
									</div>
								))}
							</div>
						</LayerCard.Well>
					))}
			</LayerCard>

			{/* Templates card */}
			<LayerCard>
				<LayerCard.Header>
					<div className="min-w-0 space-y-1">
						<LayerCard.Title>Templates</LayerCard.Title>
						<LayerCard.Description>
							Email templates for this project ({templates.length}).
						</LayerCard.Description>
					</div>
					<Button
						variant="outline"
						size="sm"
						icon={<Plus />}
						onClick={() => void navigate(`/templates/new?projectId=${projectId}`)}
					>
						Add
					</Button>
				</LayerCard.Header>
				{templates.length === 0 ? (
					<LayerCard.Empty icon={<FileText />} title="No templates yet" />
				) : (
					<LayerCard.Well>
						<div className="divide-y divide-basalt-border/50">
							{templates.map((t) => (
								<Link
									key={t.id}
									to={`/templates/${t.id}`}
									className="flex items-center gap-3 rounded-basalt-sm px-2 py-3 hover:bg-basalt-hover/50 transition-colors"
								>
									<div className="min-w-0 flex-1">
										<p className="text-basalt-sm font-medium text-basalt-foreground truncate">
											{t.name}
										</p>
										<p className="text-basalt-xs text-basalt-muted-foreground truncate">
											<span className="font-mono">{t.slug}</span>
											<span className="mx-2 text-basalt-border">·</span>
											<span>{t.subject}</span>
										</p>
									</div>
								</Link>
							))}
						</div>
					</LayerCard.Well>
				)}
			</LayerCard>

			{/* Danger zone */}
			<LayerCard>
				<LayerCard.Header>
					<div className="min-w-0 space-y-1">
						<LayerCard.Title className="text-basalt-danger">Danger Zone</LayerCard.Title>
						<LayerCard.Description>
							Permanently delete this project and all associated data.
						</LayerCard.Description>
					</div>
				</LayerCard.Header>
				<LayerCard.Body>
					<Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
						<DialogTrigger asChild>
							<Button variant="destructive" size="sm" icon={<Trash2 />}>
								Delete Project
							</Button>
						</DialogTrigger>
						<DialogContent>
							<DialogHeader>
								<DialogTitle>Delete Project?</DialogTitle>
								<DialogDescription>
									This will permanently delete <strong>{project?.name}</strong> and all its
									recipients, templates, and send logs. This action cannot be undone.
								</DialogDescription>
							</DialogHeader>
							<DialogFooter>
								<Button
									variant="outline"
									onClick={() => setDeleteDialogOpen(false)}
									disabled={deleting}
								>
									Cancel
								</Button>
								<Button
									variant="destructive"
									loading={deleting}
									onClick={() => void handleDeleteProject()}
								>
									Delete
								</Button>
							</DialogFooter>
						</DialogContent>
					</Dialog>
				</LayerCard.Body>
			</LayerCard>

			{/* Recipient delete confirmation */}
			<Dialog
				open={recipientToDelete !== null}
				onOpenChange={(open: boolean) => {
					if (!open) setRecipientToDelete(null);
				}}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Remove Recipient?</DialogTitle>
						<DialogDescription>
							This will remove <strong>{recipientToDelete?.name}</strong> (
							{recipientToDelete?.email}) from this project's whitelist. Future sends to this
							address will be rejected.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => setRecipientToDelete(null)}
							disabled={deletingRecipientId !== null}
						>
							Cancel
						</Button>
						<Button
							variant="destructive"
							loading={deletingRecipientId !== null}
							onClick={() => {
								if (recipientToDelete) void handleDeleteRecipient(recipientToDelete.id);
							}}
						>
							Remove
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
