import type { Shortcut } from '../../shared/components/shortcuts-help/shortcuts-help.component';

/** Today's EOD keyboard shortcuts (shown behind the "Shortcuts [?]" row / `?` key). */
export const EOD_SHORTCUTS: readonly Shortcut[] = [
  { keys: ['Enter'], label: 'On Pace (again → details)' },
  { keys: ['O', 'S', 'B'], label: 'On Pace · Support · Blocked' },
  { keys: ['N'], label: 'Quick note' },
  { keys: ['D'], label: 'Details' },
  { keys: ['↑', '↓'], label: 'Move between cards' },
  { keys: ['/'], label: 'Search' },
  { keys: ['Ctrl', 'Z'], label: 'Undo' },
  { keys: ['?'], label: 'Show shortcuts' },
];
