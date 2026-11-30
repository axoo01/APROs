import type { Shortcut } from '../../shared/components/shortcuts-help/shortcuts-help.component';

/** Sweep keyboard shortcuts (shown behind the "?" button / `?` key). */
export const SWEEP_SHORTCUTS: readonly Shortcut[] = [
  { keys: ['Enter'], label: 'Present (again → Late)' },
  { keys: ['P', 'L', 'A', 'E'], label: 'Set status' },
  { keys: ['D'], label: 'Details & note' },
  { keys: ['↑', '↓'], label: 'Move between cards' },
  { keys: ['/'], label: 'Search' },
  { keys: ['Ctrl', 'Z'], label: 'Undo' },
  { keys: ['?'], label: 'Show shortcuts' },
];
