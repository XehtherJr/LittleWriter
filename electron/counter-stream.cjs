'use strict';

const MAX_COUNTER_RECORD_LENGTH = 4096;

/** Parse newline-delimited anonymous counter records without losing valid siblings. */
function consumeCounterChunk(buffer, chunk, maxRecordLength = MAX_COUNTER_RECORD_LENGTH) {
  const records = `${buffer}${chunk}`.split(/\r?\n/);
  const pending = records.pop();
  return {
    records: records.filter(line => line.length <= maxRecordLength),
    buffer: pending.length <= maxRecordLength ? pending : '',
  };
}

module.exports = { consumeCounterChunk, MAX_COUNTER_RECORD_LENGTH };
