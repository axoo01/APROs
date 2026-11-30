import { IconComponent } from '../icon/icon.component';
import { ChangeDetectionStrategy, Component, type ElementRef, input, signal, viewChild } from '@angular/core';
import { placePopover } from '../../utils/popover-position.util';

export interface Shortcut {
  readonly keys: readonly string[];
  readonly label: string;
}

let nextId = 0;

/**
 * Quiet "Shortcuts [?]" row (rail footer) that reveals a page's keyboard shortcuts in a glass popover opening above it.
 * Pages also open it with the `?` key via `toggle()`.
 */
@Component({
  selector: 'ap-shortcuts-help',
  imports: [IconComponent],
  templateUrl: './shortcuts-help.component.html',
  styleUrl: './shortcuts-help.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:resize)': 'close()' },
})
export class ShortcutsHelpComponent {
  readonly shortcuts = input.required<readonly Shortcut[]>();

  protected readonly panelId = `shortcuts-help-${nextId++}`;
  protected readonly open = signal(false);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  toggle(): void {
    this.panel().nativeElement.togglePopover();
  }

  close(): void {
    if (this.open()) this.panel().nativeElement.hidePopover();
  }

  protected onBeforeToggle(event: Event): void {
    if ((event as ToggleEvent).newState === 'open') placePopover(this.trigger().nativeElement, this.panel().nativeElement, { side: 'above' });
  }

  protected onToggle(event: Event): void {
    this.open.set((event as ToggleEvent).newState === 'open');
  }
}
