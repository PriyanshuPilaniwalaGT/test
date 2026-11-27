export const featureFlags = {
  queueDashboardEnabled: true,
};

export const isQueueDashboardEnabled = featureFlags.queueDashboardEnabled;

/** Where the dashboard reads its data from — see frontend/.env.example. */
export const dataSource: "mock" | "api" = import.meta.env.VITE_DATA_SOURCE === "api" ? "api" : "mock";

/** How the SSO button signs in — see frontend/.env.example. */
export const authMode: "demo" | "entra" = import.meta.env.VITE_AUTH_MODE === "entra" ? "entra" : "demo";
