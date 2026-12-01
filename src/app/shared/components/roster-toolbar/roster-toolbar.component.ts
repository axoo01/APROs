import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import {
  GlassSelectComponent,
  type GlassSelectOption,
} from '../glass-select/glass-select.component';
import type { Specialization } from '../../../domain';
import { colorTagVar } from '../../utils/color-tag.util';
import type { CoachFilter, CoachOption, SpecFilter } from '../../utils/roster-scope.util';

export interface SpecializationChip {
  readonly specialization: Specialization;
  /** Count shown next to the track (e.g. remaining, needs follow-up); null hides it. */
  readonly badge: number | null;
  /** Shows a check instead of a count (e.g. everyone swept). */
  readonly done: boolean;
  /** Screen-reader suffix, e.g. "4 not here yet". */
  readonly hint: string;
}

/**
 * One glass toolbar for every roster screen: an optional projected segmented control (`[toolbarStart]`) on the
 * left; search, Coach and Track dropdowns (+ optional `[toolbarEnd]`, e.g. a sort menu) on the right.
 * Desktop: one sticky glass line (wraps to two rows when space runs out). Phones/tablets: only the segmented
 * control stays pinned; the filters sit on their own row below and scroll away. Coach hides without coaches,
 * Track without chips, search with `showSearch = false`.
 */
@Component({
  selector: 'ap-roster-toolbar',
  imports: [IconComponent, GlassSelectComponent],
  templateUrl: './roster-toolbar.component.html',
  styleUrl: './roster-toolbar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RosterToolbarComponent {
  readonly chips = input<readonly SpecializationChip[]>([]);
  readonly coaches = input<readonly CoachOption[]>([]);
  /** Signed-in coach → "Mine (First name)" option; null hides it. */
  readonly me = input<CoachOption | null>(null);
  readonly search = input('');
  readonly searchPlaceholder = input('Search');
  readonly showSearch = input(true);
  readonly spec = model<SpecFilter>('ALL');
  readonly coach = model<CoachFilter>('ALL');
  readonly searchChange = output<string>();
  /** 0–1 → a hairline along the bar's bottom edge (e.g. share swept); null hides it. */
  readonly progress = input<number | null>(null);
  readonly progressLabel = input('Progress');

  protected readonly progressPct = computed(() => Math.round(Math.min(1, Math.max(0, this.progress() ?? 0)) * 100));

  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  protected readonly coachOptions = computed<readonly GlassSelectOption[]>(() => {
    const me = this.me();
    const others = this.coaches().filter((c) => c.id !== me?.id);
    return [
      { value: 'ALL', label: 'All coaches', short: 'Coach' },
      ...(me ? [{ value: 'MINE', label: `Mine (${me.name.split(' ')[0]})`, short: 'Mine' }] : []),
      ...others.map((c, i) => ({
        value: c.id,
        label: c.name,
        short: c.name.split(' ')[0],
        divider: i === 0,
      })),
    ];
  });

  protected readonly trackOptions = computed<readonly GlassSelectOption[]>(() => [
    { value: 'ALL', label: 'All tracks', short: 'Track' },
    ...this.chips().map((c) => ({
      value: c.specialization.id,
      label: c.specialization.name,
      short: c.specialization.code,
      dot: colorTagVar(c.specialization.colorTag),
      count: c.badge,
      done: c.done,
      hint: c.hint,
    })),
  ]);

  focusSearch(): void {
    const el = this.searchInput()?.nativeElement;
    el?.focus();
    el?.select();
  }

  protected onSearch(event: Event): void {
    this.searchChange.emit((event.target as HTMLInputElement).value);
  }

  protected clearSearch(): void {
    this.searchChange.emit('');
    this.searchInput()?.nativeElement.focus();
  }

  protected setCoach(value: string): void {
    this.coach.set(value);
  }

  protected setSpec(value: string): void {
    this.spec.set(value);
  }
}
