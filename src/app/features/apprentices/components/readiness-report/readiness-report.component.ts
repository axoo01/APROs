import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import {
  HEALTH_FOCUS_LABELS,
  HEALTH_THRESHOLDS,
  isCloseToReady,
  readyWatchNote,
  type HealthFocus,
  type Id,
  type Specialization,
} from '../../../../domain';
import { AvatarComponent } from '../../../../shared/components/avatar/avatar.component';
import { IconComponent, type IconName } from '../../../../shared/components/icon/icon.component';
import { SegmentedBarComponent, type BarSegment } from '../../../../shared/components/segmented-bar/segmented-bar.component';
import { colorTagVar } from '../../../../shared/utils/color-tag.util';
import type { ReadinessRow } from '../../data-access/apprentices.facade';

const FOCUS_ORDER: readonly HealthFocus[] = ['BEHAVIOR', 'ATTENDANCE', 'EOD'];

interface Person {
  readonly id: Id;
  readonly name: string;
  readonly score: number;
  /** "+3 pts to ready", "On pace 48%", … */
  readonly note: string | null;
}

interface Insight {
  readonly key: string;
  readonly icon: IconName;
  readonly tone: string;
  readonly text: string;
  readonly people: readonly Person[];
}

interface TrackReadiness {
  readonly key: string;
  readonly specialization: Specialization | undefined;
  readonly name: string;
  readonly total: number;
  readonly readyCount: number;
  readonly segments: readonly BarSegment[];
  readonly top: Person | null;
  readonly flag: string | null;
  /** Ready (with a watch note when they still lack something), then close-to-ready. */
  readonly people: readonly (Person & { readonly kind: 'ready' | 'watch' | 'close' })[];
}

/**
 * Phase 2 readiness, reportive: generated insights (quick wins, the track with the most pairing need, ready-but-weak),
 * Needs Pairing grouped by the area to support, and readiness by track (expand a track to see its people).
 * Any name opens the passport.
 */
@Component({
  selector: 'ap-readiness-report',
  imports: [AvatarComponent, IconComponent, SegmentedBarComponent],
  templateUrl: './readiness-report.component.html',
  styleUrl: './readiness-report.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReadinessReportComponent {
  readonly needsPairing = input.required<readonly ReadinessRow[]>();
  readonly ready = input.required<readonly ReadinessRow[]>();
  readonly openPassport = output<Id>();

  protected readonly tag = colorTagVar;
  protected readonly openInsight = signal<string | null>(null);
  protected readonly expanded = signal<ReadonlySet<string>>(new Set());

  private readonly cutoff = HEALTH_THRESHOLDS.readyScore;
  private readonly person = (r: ReadinessRow, note: string | null = null): Person => ({
    id: r.entry.id,
    name: r.entry.name,
    score: r.entry.health.score,
    note,
  });
  private readonly gap = (r: ReadinessRow) => `+${this.cutoff - r.entry.health.score} pts to ready`;

  private readonly close = computed(() => this.needsPairing().filter((r) => isCloseToReady(r.entry.health)));
  private readonly watch = computed(() =>
    this.ready().flatMap((r) => {
      const note = readyWatchNote(r.entry.health);
      return note ? [{ row: r, note }] : [];
    }),
  );

  protected readonly insights = computed<readonly Insight[]>(() => {
    const out: Insight[] = [];
    const close = this.close();
    if (close.length) {
      out.push({
        key: 'close',
        icon: 'trending-up',
        tone: 'text-success',
        text: `${close.length} ${close.length === 1 ? 'apprentice is' : 'apprentices are'} within 5 pts of ready: quick wins`,
        people: close.map((r) => this.person(r, this.gap(r))),
      });
    }
    const worst = this.tracks()
      .map((t) => ({ t, pairing: t.total - t.readyCount }))
      .filter((x) => x.pairing >= 2)
      .sort((a, b) => b.pairing - a.pairing || b.pairing / b.t.total - a.pairing / a.t.total)[0];
    if (worst) {
      const key = worst.t.key;
      out.push({
        key: 'track',
        icon: 'alert',
        tone: 'text-warning',
        text: `${worst.t.name} has the most pairing need: ${worst.pairing} of ${worst.t.total}`,
        people: this.needsPairing()
          .filter((r) => (r.entry.specialization?.id ?? 'none') === key)
          .map((r) => this.person(r, r.entry.health.reasons[0] ?? null)),
      });
    }
    const watch = this.watch();
    if (watch.length) {
      out.push({
        key: 'watch',
        icon: 'info',
        tone: 'text-info',
        text: `${watch.length} ${watch.length === 1 ? 'is' : 'are'} ready but still weak somewhere`,
        people: watch.map(({ row, note }) => this.person(row, note)),
      });
    }
    return out;
  });

  /** Needs Pairing grouped by the area to support first; within a group, lowest score first. */
  protected readonly pairingGroups = computed(() =>
    FOCUS_ORDER.map((focus) => ({
      focus,
      label: HEALTH_FOCUS_LABELS[focus],
      rows: this.needsPairing()
        .filter((r) => (r.entry.health.focus ?? 'ATTENDANCE') === focus)
        .map((r) => ({ ...r, gap: r.entry.health.score < this.cutoff ? this.gap(r) : `At Risk · ${r.entry.health.reasons[0] ?? 'needs support'}` })),
    })).filter((g) => g.rows.length > 0),
  );

  protected readonly tracks = computed<readonly TrackReadiness[]>(() => {
    const groups = new Map<string, ReadinessRow[]>();
    for (const r of [...this.ready(), ...this.needsPairing()]) {
      const key = r.entry.specialization?.id ?? 'none';
      groups.set(key, [...(groups.get(key) ?? []), r]);
    }
    const watchNotes = new Map(this.watch().map((w) => [w.row.entry.id, w.note]));
    const closeIds = new Set(this.close().map((r) => r.entry.id));
    return [...groups.entries()]
      .map(([key, rows]) => {
        const byScore = [...rows].sort((a, b) => b.entry.health.score - a.entry.health.score);
        const ready = byScore.filter((r) => r.entry.readiness === 'READY');
        const close = byScore.filter((r) => closeIds.has(r.entry.id));
        const watchCount = ready.filter((r) => watchNotes.has(r.entry.id)).length;
        const spec = rows[0]?.entry.specialization;
        const top = ready[0] ?? byScore[0];
        return {
          key,
          specialization: spec,
          name: spec?.name ?? 'No specialization',
          total: rows.length,
          readyCount: ready.length,
          segments: [
            { key: 'ready', label: 'Ready', value: ready.length, tone: 'bg-success' },
            { key: 'rest', label: 'Needs pairing', value: rows.length - ready.length, tone: '' },
          ],
          top: top ? this.person(top) : null,
          flag: close.length ? `${close.length} close` : watchCount ? `${watchCount} to watch` : null,
          people: [
            ...ready.map((r) => {
              const note = watchNotes.get(r.entry.id) ?? null;
              return { ...this.person(r, note), kind: note ? ('watch' as const) : ('ready' as const) };
            }),
            ...close.map((r) => ({ ...this.person(r, this.gap(r)), kind: 'close' as const })),
          ],
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected toggleInsight(key: string): void {
    this.openInsight.update((cur) => (cur === key ? null : key));
  }

  protected toggleTrack(key: string): void {
    this.expanded.update((cur) => {
      const next = new Set(cur);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }
}
