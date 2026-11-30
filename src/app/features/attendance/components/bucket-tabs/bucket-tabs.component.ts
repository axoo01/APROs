import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { BUCKET_LABELS, type AttendanceBucket } from '../../../../domain';

const ORDER: readonly AttendanceBucket[] = ['NOT_HERE_YET', 'PRESENT', 'ABSENT_EXCUSED'];

/** Compact segment labels; the full bucket name is the accessible name. */
const SHORT: Record<AttendanceBucket, string> = { NOT_HERE_YET: 'Not here', PRESENT: 'Present', ABSENT_EXCUSED: 'Absent' };

/** `text` colours the active count; `tone` tints the lens glow. */
const TONE: Record<AttendanceBucket, { text: string; tone: string }> = {
  NOT_HERE_YET: { text: 'text-accent-fg', tone: 'var(--ap-accent)' },
  PRESENT: { text: 'text-status-p', tone: 'var(--ap-status-p)' },
  ABSENT_EXCUSED: { text: 'text-status-a', tone: 'var(--ap-status-a)' },
};

/** The three Sweep buckets as a compact segmented WAI-ARIA tablist with live counts (roving tabindex, arrow keys). */
@Component({
  selector: 'ap-bucket-tabs',
  templateUrl: './bucket-tabs.component.html',
  styleUrl: './bucket-tabs.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BucketTabsComponent {
  readonly counts = input.required<Readonly<Record<AttendanceBucket, number>>>();
  readonly panelId = input.required<string>();
  readonly active = model.required<AttendanceBucket>();

  protected readonly tabs = computed(() => {
    const c = this.counts();
    return ORDER.map((key) => ({ key, label: BUCKET_LABELS[key], short: SHORT[key], count: c[key], ...TONE[key] }));
  });

  protected readonly activeIndex = computed(() => ORDER.indexOf(this.active()));
  protected readonly activeTone = computed(() => TONE[this.active()].tone);
  protected readonly count = ORDER.length;

  protected tabId(key: AttendanceBucket): string {
    return `bucket-tab-${key}`;
  }

  protected onKey(event: KeyboardEvent): void {
    const i = ORDER.indexOf(this.active());
    const next =
      event.key === 'ArrowRight' ? (i + 1) % ORDER.length
      : event.key === 'ArrowLeft' ? (i - 1 + ORDER.length) % ORDER.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? ORDER.length - 1
      : -1;
    const key = ORDER[next];
    if (!key) return;
    event.preventDefault();
    this.active.set(key);
    document.getElementById(this.tabId(key))?.focus();
  }
}
