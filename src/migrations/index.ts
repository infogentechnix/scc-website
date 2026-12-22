import * as migration_20261218_113305_initial from './20261218_113305_initial';
import * as migration_20261218_124700_blob_object_key from './20261218_124700_blob_object_key';
import * as migration_20261222_033605_membership_levels from './20261222_033605_membership_levels';

export const migrations = [
  {
    up: migration_20261218_113305_initial.up,
    down: migration_20261218_113305_initial.down,
    name: '20261218_113305_initial',
  },
  {
    up: migration_20261218_124700_blob_object_key.up,
    down: migration_20261218_124700_blob_object_key.down,
    name: '20261218_124700_blob_object_key',
  },
  {
    up: migration_20261222_033605_membership_levels.up,
    down: migration_20261222_033605_membership_levels.down,
    name: '20261222_033605_membership_levels'
  },
];
