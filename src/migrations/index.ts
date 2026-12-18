import * as migration_20261218_113305_initial from './20261218_113305_initial';

export const migrations = [
  {
    up: migration_20261218_113305_initial.up,
    down: migration_20261218_113305_initial.down,
    name: '20261218_113305_initial'
  },
];
