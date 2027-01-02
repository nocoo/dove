import { ThemeToggle } from "@nocoo/basalt";
import { AppHeader, AppHeaderMenuButton, ProjectLinks } from "@nocoo/basalt/components/app-header";
import {
	AppMain,
	AppShell as BasaltAppShell,
	AppSkipLink,
} from "@nocoo/basalt/components/app-shell";
import { ContentIsland, SidebarDrawer, SidebarProvider } from "@nocoo/basalt/components/sidebar";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";

import { AppSidebar } from "./sidebar";

interface AppShellProps {
	children: React.ReactNode;
	breadcrumbs?: { label: string; href?: string }[] | undefined;
}

function routeTitle(pathname: string) {
	if (pathname === "/projects/new") return "New Project";
	if (pathname.startsWith("/projects/")) return "Project";
	if (pathname === "/projects") return "Projects";
	if (pathname === "/providers/new") return "New Provider";
	if (pathname.startsWith("/providers/")) return "Provider";
	if (pathname === "/providers") return "Providers";
	if (pathname === "/templates/new") return "New Template";
	if (pathname.startsWith("/templates/")) return "Template";
	if (pathname === "/templates") return "Templates";
	if (pathname === "/send-logs") return "Send Logs";
	if (pathname === "/webhook-logs") return "Webhook Logs";
	return "Dashboard";
}

export function AppShell({ children, breadcrumbs = [] }: AppShellProps) {
	const [collapsed, setCollapsed] = useState(false);
	const [mobileOpen, setMobileOpen] = useState(false);
	const { pathname } = useLocation();
	const mobileTriggerRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		void pathname;
		setMobileOpen(false);
	}, [pathname]);

	const currentBreadcrumbs =
		breadcrumbs.length > 0
			? [{ href: "/", label: "Home" }, ...breadcrumbs]
			: pathname === "/"
				? [{ label: "Dashboard" }]
				: [{ href: "/", label: "Home" }, { label: routeTitle(pathname) }];

	return (
		<SidebarProvider collapsed={collapsed} onCollapsedChange={setCollapsed}>
			<BasaltAppShell>
				<AppSkipLink>Skip to main content</AppSkipLink>
				<AppSidebar className="hidden md:flex" />
				<AppMain>
					<AppHeader
						leading={
							<AppHeaderMenuButton
								ref={mobileTriggerRef}
								className="md:hidden"
								onClick={() => setMobileOpen(true)}
								aria-expanded={mobileOpen}
								aria-controls="mobile-navigation"
							/>
						}
						breadcrumbs={currentBreadcrumbs}
						actions={
							<>
								<ProjectLinks github="nocoo/dove" hexly="dove" name="Dove" />
								<ThemeToggle aria-label="Change theme" />
							</>
						}
					/>
					<ContentIsland>{children}</ContentIsland>
				</AppMain>
				<SidebarDrawer
					open={mobileOpen}
					onOpenChange={setMobileOpen}
					id="mobile-navigation"
					returnFocusRef={mobileTriggerRef}
				>
					<AppSidebar resizable={false} onDismiss={() => setMobileOpen(false)} />
				</SidebarDrawer>
			</BasaltAppShell>
		</SidebarProvider>
	);
}
