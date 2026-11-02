/**
 * Converts an "HH:MM" timestamp to minutes since midnight.
 *
 * @param {string} stamp - A 24-hour "HH:MM" timestamp, e.g. "01:50".
 * @returns {number} Minutes since 00:00.
 * @throws {Error} If the timestamp is not a valid "HH:MM" value.
 */
function toMinutes(stamp) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(stamp);
  if (!match) {
    throw new Error(`Invalid timestamp: ${stamp}`);
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) {
    throw new Error(`Invalid timestamp: ${stamp}`);
  }

  return hours * 60 + minutes;
}

/**
 * Returns the real number of minutes between the first and last entries of a
 * chronological log of local "HH:MM" timestamps recorded on the night daylight
 * saving time ends.
 *
 * On that night the wall clock rolls back one hour, so the log contains a
 * consecutive pair where the clock reading goes backwards by 1 to 60 minutes
 * (exactly 60 when the entry was logged at the moment of the rollback). The
 * function adds up the real time of every step between consecutive entries:
 *   - normal step: later reading minus earlier reading, wrapping past
 *     midnight when needed (e.g. 23:55 -> 01:25 is 90 minutes)
 *   - rollback step: the clock went back 1 to 60 minutes, so the repeated
 *     hour is added back (reading difference + 60; e.g. 00:55 -> 23:55 is
 *     0 minutes)
 *
 * Assumption: two consecutive entries are never 23 hours or more apart, since
 * that cannot be told apart from a rollback.
 *
 * @param {string[]} log - Chronological "HH:MM" timestamps (24-hour clock).
 * @returns {number} Actual elapsed minutes from the first to the last entry.
 *   Returns 0 for an empty log or a log with a single entry.
 * @throws {Error} If any timestamp is not a valid "HH:MM" value.
 *
 * @example
 * elapsedMinutes(["00:50", "01:10", "01:50", "01:10", "02:10"]); // 140
 * elapsedMinutes(["01:55", "01:05", "01:25", "01:40"]);          // 45
 */
function elapsedMinutes(log) {
  let total = 0;
  let previous = null;

  for (const stamp of log) {
    const current = toMinutes(stamp);

    if (previous !== null) {
      // Minutes the clock moved forward, wrapping past midnight (0..1439)
      let step = (((current - previous) % 1440) + 1440) % 1440;
      // 1380 or more means the clock went BACK 1 to 60 minutes: the rollback
      if (step >= 1380) {
        step -= 1380;
      }
      total += step;
    }

    previous = current;
  }

  return total;
}

// copy the function in your browser console and use it as 
// elapsedMinutes(["01:55", "01:05", "01:25", "01:40"]);