// Designs section: groups for the menu, the hub and breadcrumbs. Only live designs are ever listed (docs/DESIGNS-GUIDE.md).
export const DESIGN_GROUPS = [
  { id: 'power-supplies', name: 'Power supplies', color: '#1D4ED8' },
  { id: 'protection', name: 'Protection', color: '#0F766E' },
  { id: 'motors-and-loads', name: 'Motors and loads', color: '#C2410C' },
  { id: 'sensors-and-signals', name: 'Sensors and signals', color: '#6D28D9' },
] as const;
export const groupOf = (id: string) => DESIGN_GROUPS.find((g) => g.id === id)!;
