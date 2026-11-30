import { PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { STATUS_LABELS, type AttendanceStatus, type AttendanceSummary } from '../../../../domain';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { STATUS_COLOR, STATUS_TONE } from '../../attendance-status.const';
import type { ActivityEntry } from '../../data-access/attendance.facade';
import { StatusDonutComponent } from '../status-donut/status-donut.component';

/** Desktop side rail: the page's only summary (sweep ring, P/L/A/E, rates) + recent changes once there are any. */
@Component({
  selector: 'ap-day-pulse',
  imports: [PercentPipe, IconComponent, StatusDonutComponent],
  templateUrl: './day-pulse.component.html',
  styleUrl: './day-pulse.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DayPulseComponent {
  readonly summary = input.required<AttendanceSummary>();
  readonly swept = input.required<number>();
  readonly total = input.required<number>();
  readonly recent = input.required<readonly ActivityEntry[]>();
  readonly undo = output<number>();

  protected readonly rows = computed(() => {
    const s = this.summary();
    return (['P', 'L', 'A', 'E'] as const satisfies readonly AttendanceStatus[]).map((k) => ({
      key: k,
      label: STATUS_LABELS[k],
      count: s[k],
      color: STATUS_COLOR[k],
    }));
  });

  protected dot(status: AttendanceStatus | null): string {
    return status ? STATUS_TONE[status].solid : 'bg-surface-2';
  }
}
