import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { HEALTH_FOCUS_LABELS, HEALTH_THRESHOLDS, type HealthFocus, type Id } from '../../../../domain';
import { AvatarComponent } from '../../../../shared/components/avatar/avatar.component';
import { colorTagVar } from '../../../../shared/utils/color-tag.util';
import type { ReadinessRow } from '../../data-access/apprentices.facade';

const FOCUS_ORDER: readonly HealthFocus[] = ['BEHAVIOR', 'ATTENDANCE', 'EOD'];
/** Score bins (points) for stacking dots that would overlap on the strip. */
const BIN = 2;
const DOT_GAP_PX = 13;

interface StripDot {
  readonly id: Id;
  readonly name: string;
  readonly score: number;
  readonly ready: boolean;
  /** Scores ≥ the cut-off but At Risk: still needs pairing. */
  readonly heldBack: boolean;
  readonly left: number;
  readonly row: number;
}

/**
 * Phase 2 readiness at a glance:
 * a score strip (every apprentice as a dot against the ready cut-off), Needs Pairing grouped by the area to support
 * (with each person's gap to ready), and Ready as a compact grid. Any name/dot opens the passport.
 */
@Component({
  selector: 'ap-readiness-report',
  imports: [AvatarComponent],
  templateUrl: './readiness-report.component.html',
  styleUrl: './readiness-report.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReadinessReportComponent {
  readonly needsPairing = input.required<readonly ReadinessRow[]>();
  readonly ready = input.required<readonly ReadinessRow[]>();
  readonly openPassport = output<Id>();

  protected readonly tag = colorTagVar;
  protected readonly cutoff = HEALTH_THRESHOLDS.readyScore;

  /** Strip range: from just under the lowest score (at most 40) to 100, so the dots use the width. */
  private readonly min = computed(() => {
    const scores = [...this.needsPairing(), ...this.ready()].map((r) => r.entry.health.score);
    const low = scores.length ? Math.min(...scores) : this.cutoff;
    return Math.max(0, Math.min(40, Math.floor((low - 5) / 10) * 10));
  });
  protected readonly axis = computed(() => {
    const min = this.min();
    const ticks = [min, this.cutoff, 100].filter((t, i, a) => a.indexOf(t) === i);
    return { ticks: ticks.map((t) => ({ value: t, left: this.pos(t) })), cutoffLeft: this.pos(this.cutoff) };
  });

  protected readonly dots = computed(() => {
    const rows = [...this.needsPairing(), ...this.ready()].sort((a, b) => a.entry.health.score - b.entry.health.score);
    const stacks = new Map<number, number>();
    const dots: StripDot[] = rows.map(({ entry: e }) => {
      const bin = Math.round(e.health.score / BIN);
      const row = stacks.get(bin) ?? 0;
      stacks.set(bin, row + 1);
      const ready = e.readiness === 'READY';
      return {
        id: e.id,
        name: e.name,
        score: e.health.score,
        ready,
        heldBack: !ready && e.health.score >= this.cutoff,
        left: this.pos(e.health.score),
        row,
      };
    });
    const height = (Math.max(1, ...[...stacks.values()]) - 1) * DOT_GAP_PX + 14;
    return { dots, height };
  });
  protected readonly dotGap = DOT_GAP_PX;

  /** Needs Pairing grouped by the area to support first; within a group, lowest score first. */
  protected readonly pairingGroups = computed(() =>
    FOCUS_ORDER.map((focus) => ({
      focus,
      label: HEALTH_FOCUS_LABELS[focus],
      rows: this.needsPairing()
        .filter((r) => (r.entry.health.focus ?? 'ATTENDANCE') === focus)
        .map((r) => ({ ...r, gap: this.gapText(r) })),
    })).filter((g) => g.rows.length > 0),
  );

  private gapText({ entry: e }: ReadinessRow): string {
    return e.health.score < this.cutoff
      ? `+${this.cutoff - e.health.score} pts to ready`
      : `At Risk · ${e.health.reasons[0] ?? 'needs support'}`;
  }

  private pos(score: number): number {
    const min = this.min();
    return ((score - min) / (100 - min)) * 100;
  }
}
