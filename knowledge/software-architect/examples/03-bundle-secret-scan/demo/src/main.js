const demo = import.meta.env.VITE_DEMO_MODE === 'true';
const leaked = import.meta.env.ANTHROPIC_API_KEY; // not VITE_: must be undefined
document.getElementById('app').textContent = `demo=${demo} key=${String(leaked)} ${import.meta.env.VITE_ANTHROPIC_API_KEY ?? ''}`;
