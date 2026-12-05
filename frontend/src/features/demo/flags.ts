export function demoEnabled(env: { DEV?: boolean; VITE_DEMO?: string }): boolean {
  return env.DEV === true || env.VITE_DEMO === "true";
}

export const DEMO_ENABLED = demoEnabled(import.meta.env);
