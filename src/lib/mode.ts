/** "demo" keeps data in the browser. Live mode (Supabase) is enabled once the project is set up. */
export const IS_DEMO = (import.meta.env.VITE_APP_MODE ?? 'demo') !== 'live';
