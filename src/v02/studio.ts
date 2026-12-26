// Internal build only. Serve behind owner authentication, never on the player site.
export const STUDIO = import.meta.env?.MODE === 'studio';
export const saveKey = (name: string) => (STUDIO ? 'studio-' : '') + 'sovereigns-hand-' + name + '-v1';
