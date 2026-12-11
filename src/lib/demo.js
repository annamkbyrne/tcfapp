// VITE_DEMO_MODE: the only VITE_ flag. v1 ships in demo mode.
// Only the explicit value "false" turns it off, so a missing variable can never hide the SAMPLE labels.
// When it is off, the sections built on invented content (11, 12, 13, the "27" count and the clinic date) do not render.
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== 'false';
