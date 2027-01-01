import * as migration_20261218_113305_initial from './20261218_113305_initial';
import * as migration_20261218_124700_blob_object_key from './20261218_124700_blob_object_key';
import * as migration_20270101_234246_form_attempts from './20270101_234246_form_attempts';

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
    up: migration_20270101_234246_form_attempts.up,
    down: migration_20270101_234246_form_attempts.down,
    name: '20270101_234246_form_attempts'
  },
];
