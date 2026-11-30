import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { IconComponent, type IconName } from '../icon/icon.component';
import { placePopover } from '../../utils/popover-position.util';

export interface GlassSelectOption {
  readonly value: string;
  readonly label: string;
  /** Trigger text on phones when this option is selected (defaults to `label`). */
  readonly short?: string;
  /** CSS colour for a leading dot (e.g. a specialization tag). */
  readonly dot?: string | null;
  /** Trailing count (e.g. remaining); null hides it. */
  readonly count?: number | null;
  /** Trailing check instead of a count (e.g. everyone swept). */
  readonly done?: boolean;
  /** Screen-reader suffix, e.g. "4 not here yet". */
  readonly hint?: string;
  /** Draws a separator above this option. */
  readonly divider?: boolean;
}

let nextId = 0;

/**
 * Glass pill + listbox menu in the top layer (`popover`): anchored under the trigger from `sm`, bottom sheet on
 * phones. Arrow keys / Home / End move, Enter or Space picks, Escape or an outside tap closes (native light dismiss).
 */
@Component({
  selector: 'ap-glass-select',
  imports: [IconComponent],
  templateUrl: './glass-select.component.html',
  styleUrl: './glass-select.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:resize)': 'close()' },
})
export class GlassSelectComponent {
  readonly options = input.required<readonly GlassSelectOption[]>();
  readonly value = model.required<string>();
  /** Accessible name and sheet title, e.g. "Coach". */
  readonly label = input.required<string>();
  readonly icon = input<IconName | null>(null);
  readonly align = input<'start' | 'end'>('start');

  protected readonly menuId = `glass-select-${nextId++}`;
  protected readonly open = signal(false);
  protected readonly selected = computed(() => this.options().find((o) => o.value === this.value()) ?? this.options()[0]);
  /** The first option is the "all" reset; anything else counts as an active filter. */
  protected readonly active = computed(() => this.value() !== this.options()[0]?.value);

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly menu = viewChild.required<ElementRef<HTMLElement>>('menu');

  close(): void {
    if (this.open()) this.menu().nativeElement.hidePopover();
  }

  protected onBeforeToggle(event: Event): void {
    if ((event as ToggleEvent).newState === 'open') placePopover(this.trigger().nativeElement, this.menu().nativeElement, { align: this.align() });
  }

  protected onToggle(event: Event): void {
    const isOpen = (event as ToggleEvent).newState === 'open';
    this.open.set(isOpen);
    if (isOpen) this.focusOption(this.options().findIndex((o) => o.value === this.value()));
    else if (this.menu().nativeElement.contains(document.activeElement)) this.trigger().nativeElement.focus();
  }

  protected onTriggerKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    this.menu().nativeElement.showPopover();
  }

  protected pick(value: string): void {
    this.value.set(value);
    this.close();
  }

  protected onMenuKey(event: KeyboardEvent): void {
    const items = this.items();
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next =
      event.key === 'ArrowDown' ? Math.min(i + 1, items.length - 1)
      : event.key === 'ArrowUp' ? Math.max(i - 1, 0)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? items.length - 1
      : -1;
    if (next === -1) {
      if (event.key === 'Tab') this.close();
      return;
    }
    event.preventDefault();
    items[next]?.focus();
  }

  private items(): HTMLElement[] {
    return [...this.menu().nativeElement.querySelectorAll<HTMLElement>('[role="option"]')];
  }

  private focusOption(index: number): void {
    requestAnimationFrame(() => this.items()[Math.max(0, index)]?.focus());
  }
}
