/* A real link (long press, "open in new tab") that leaves a running round only after a question */
import type { MouseEvent, ReactNode } from "react";
import { useApp } from "../context";
import { isRunRoute, leaveRunQuestion, routeToHash, type Route } from "../router";

interface NavLinkProps {
  route: Route;
  className: string;
  isCurrent: boolean;
  keyShortcut?: string;
  onNavigate?: () => void;
  children: ReactNode;
}

const LEAVE_RUN_OPTIONS = { confirmLabel: "Pause and leave", cancelLabel: "Keep going" };

const isPlainLeftClick = (event: MouseEvent) =>
  event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

export function NavLink({
  route,
  className,
  isCurrent,
  keyShortcut,
  onNavigate,
  children,
}: NavLinkProps) {
  const { state, navigate, pauseRunAndLeave, confirm } = useApp();

  async function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    // Modified clicks keep the browser's own behaviour (new tab, new window)
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    if (isRunRoute(state.route)) {
      if (!(await confirm(leaveRunQuestion(state.exam !== null), LEAVE_RUN_OPTIONS))) return;
      pauseRunAndLeave();
      // Pausing already leads home and says so, a second step home would wipe that notice
      if (route.name === "home") {
        onNavigate?.();
        return;
      }
    }
    navigate(route);
    onNavigate?.();
  }

  return (
    <a
      href={routeToHash(route)}
      className={className}
      aria-current={isCurrent ? "page" : undefined}
      aria-keyshortcuts={keyShortcut}
      onClick={handleClick}
    >
      {children}
    </a>
  );
}
