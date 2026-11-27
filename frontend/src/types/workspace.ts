/**
 * Which top-level screen is active. There is no URL router in this app —
 * the active view is plain state (see App.tsx and useSessionState), so
 * this type is the single source of truth every navigation call site
 * shares. Add a member here when the agent gets a new page.
 */
export type WorkspaceView = "queue-dashboard" | "incidents";
