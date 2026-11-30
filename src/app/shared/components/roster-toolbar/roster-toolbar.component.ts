import { ChangeDetectionStrategy, Component, type ElementRef, computed, input, model, output, viewChild } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { GlassSelectComponent, type GlassSelectOption } from '../glass-select/glass-select.component';
import type { SpecializationChip } from '../roster-filter-bar/roster-filter-bar.component';
import { colorTagVar } from '../../utils/color-tag.util';
import type { CoachFilter, CoachOption, SpecFilter } from '../../utils/roster-scope.util';

/**
 * One glass toolbar for roster screens: a projected segmented control (`[toolbarStart]`) on the left; search,
 * Coach and Track dropdowns on the right. Desktop: a single sticky line. Phones/tablets: only the segmented
 * control stays pinned; the filters sit on their own row below and scroll away.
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
  readonly coaches = input.required<readonly CoachOption[]>();
  /** Signed-in coach → "Mine (First name)" option; null hides it. */
  readonly me = input<CoachOption | null>(null);
  readonly search = input('');
  readonly spec = model<SpecFilter>('ALL');
  readonly coach = model.required<CoachFilter>();
  readonly searchChange = output<string>();

  private readonly searchInput = viewChild.required<ElementRef<HTMLInputElement>>('searchInput');

  protected readonly coachOptions = computed<readonly GlassSelectOption[]>(() => {
    const me = this.me();
    const others = this.coaches().filter((c) => c.id !== me?.id);
    return [
      { value: 'ALL', label: 'All coaches', short: 'Coach' },
      ...(me ? [{ value: 'MINE', label: `Mine (${me.name.split(' ')[0]})`, short: 'Mine' }] : []),
      ...others.map((c, i) => ({ value: c.id, label: c.name, short: c.name.split(' ')[0], divider: i === 0 })),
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
    const el = this.searchInput().nativeElement;
    el.focus();
    el.select();
  }

  protected onSearch(event: Event): void {
    this.searchChange.emit((event.target as HTMLInputElement).value);
  }

  protected clearSearch(): void {
    this.searchChange.emit('');
    this.searchInput().nativeElement.focus();
  }

  protected setCoach(value: string): void {
    this.coach.set(value);
  }

  protected setSpec(value: string): void {
    this.spec.set(value);
  }
}
