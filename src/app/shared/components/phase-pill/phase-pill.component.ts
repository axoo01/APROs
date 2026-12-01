import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { describePhase, type CohortPhase } from '../../../domain';

const TONES: Record<CohortPhase['kind'], string> = {
  UPCOMING: 'bg-surface-2 text-fg-muted',
  PHASE_1: 'bg-accent-soft text-accent',
  INTERMISSION: 'bg-warning-soft text-warning',
  PHASE_2: 'bg-info-soft text-info',
  COMPLETED: 'bg-success-soft text-success',
};

@Component({
  selector: 'ap-phase-pill',
  templateUrl: './phase-pill.component.html',
  styleUrl: './phase-pill.component.css',
  host: {
    class: 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold',
    '[class]': 'tone()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhasePillComponent {
  readonly phase = input.required<CohortPhase>();
  /** Phones: just "Wk 5/13" (falls back to the phase name when there's no week). */
  readonly compact = input(false);
  protected readonly label = computed(() => {
    const p = this.phase();
    return this.compact() && p.week !== null && p.totalWeeks !== null ? `Wk ${p.week}/${p.totalWeeks}` : describePhase(p);
  });
  protected readonly tone = computed(() => TONES[this.phase().kind]);
}
