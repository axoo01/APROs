import { version } from '../../../../package.json';

/** App version, read from package.json at build time (bump it with `npm version <x.y.z> --no-git-tag-version`). */
export const APP_VERSION: string = version;
