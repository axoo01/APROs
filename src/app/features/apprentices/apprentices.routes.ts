import type { Routes } from '@angular/router';

export const APPRENTICES_ROUTES: Routes = [
  {
    path: '',
    title: 'Apprentices · APROs',
    loadComponent: () => import('./pages/apprentices/apprentices.page').then((m) => m.ApprenticesPage),
  },
];
