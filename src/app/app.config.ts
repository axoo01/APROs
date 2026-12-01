import { DOCUMENT } from '@angular/common';
import { type ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  PreloadAllModules,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withPreloading,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { provideCore } from './core/core.providers';
import { provideDataLayer } from './data/data.providers';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideCore(),
    provideDataLayer('local'),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
      withViewTransitions({
        skipInitialTransition: true,
        // Lift the shell into its own transition layers for the duration only (see styles.css, `.vt-shell`).
        onViewTransitionCreated: ({ transition }) => {
          const root = inject(DOCUMENT).documentElement;
          root.classList.add('vt-shell');
          void transition.finished.finally(() => root.classList.remove('vt-shell'));
        },
      }),
      // Lazy feature chunks download in the background after boot, so the first click on any section is instant.
      withPreloading(PreloadAllModules),
    ),
  ],
};
