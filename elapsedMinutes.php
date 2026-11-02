<?php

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
 * @param string[] $log Chronological "HH:MM" timestamps (24-hour clock).
 * @return int Actual elapsed minutes from the first to the last entry.
 *             Returns 0 for an empty log or a log with a single entry.
 *
 * @throws InvalidArgumentException If any timestamp is not a valid "HH:MM" value.
 *
 * @example
 * elapsedMinutes(['00:50', '01:10', '01:50', '01:10', '02:10']); // 140
 * elapsedMinutes(['01:55', '01:05', '01:25', '01:40']);          // 45
 */
function elapsedMinutes(array $log): int
{
    // Converts "HH:MM" to minutes since midnight (kept inside the function
    // so it cannot clash with other functions in your project).
    $toMinutes = static function ($stamp): int {
        if (!is_string($stamp) || !preg_match('/^(\d{1,2}):(\d{2})$/', $stamp, $m)) {
            throw new InvalidArgumentException('Invalid timestamp: ' . print_r($stamp, true));
        }

        $hours   = (int) $m[1];
        $minutes = (int) $m[2];
        if ($hours > 23 || $minutes > 59) {
            throw new InvalidArgumentException("Invalid timestamp: {$stamp}");
        }

        return $hours * 60 + $minutes;
    };

    $total    = 0;
    $previous = null;

    foreach ($log as $stamp) {
        $current = $toMinutes($stamp);

        if ($previous !== null) {
            // Minutes the clock moved forward, wrapping past midnight (0..1439)
            $step = (($current - $previous) % 1440 + 1440) % 1440;
            // 1380 or more means the clock went BACK 1 to 60 minutes: the rollback
            if ($step >= 1380) {
                $step -= 1380;
            }
            $total += $step;
        }

        $previous = $current;
    }

    return $total;
}

echo elapsedMinutes(['01:55', '01:05', '01:25', '01:40']);