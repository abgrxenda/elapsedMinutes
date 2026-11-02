# elapsedMinutes

![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?logo=javascript)
![TypeScript](https://img.shields.io/badge/TypeScript-4.x%2B-3178C6?logo=typescript&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-7.4%2B-777BB4?logo=php&logoColor=white)
![No Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Cassidoo.co](https://img.shields.io/badge/Cassidoo.co-Newsletter-yellow)

## Cassidoo Newsletter Mon, 19 Oct 2026

Given a chronological log of local `"HH:MM"` timestamps from the night daylight saving time ends, `elapsedMinutes(log)` returns the **actual** number of minutes between the first and last entries.

Independent implementations in **JavaScript**, **TypeScript**, and **PHP**.

## The idea

When DST ends, the wall clock rolls back one hour, so some clock readings happen twice. The log therefore contains one consecutive pair where the reading goes **backwards** (for example `01:50` then `01:10`). The real time that passed is the clock difference plus the hour that was repeated.

The function adds up the real time of every step between consecutive entries:

| Step                                           | Real minutes added                              |
|------------------------------------------------|-------------------------------------------------|
| Clock moves forward (also past midnight)       | `later - earlier`, wrapped past midnight        |
| Clock moves back by 1 to 60 minutes (rollback) | `later - earlier + 60`                          |

Why: if `T` real minutes pass after the rollback, the clock reads `60 - T` minutes earlier than before. So `T = 0` (the entry is logged at the moment of the rollback) looks like exactly 60 minutes back, and `T = 59` looks like 1 minute back. Because the clock never goes back more than 60 minutes, every other reading is a forward step, even when it crosses midnight.

The rollback can happen at midnight too. In that case `00:55` followed by `23:55` is a rollback (exactly 60 minutes back), not a jump forward of 23 hours.

## Files

```
elapsedMinutes.js    JavaScript (CommonJS by default, ES module note included)
elapsedMinutes.ts    TypeScript
elapsedMinutes.php   PHP
```

## Examples

```
elapsedMinutes(["00:50", "01:10", "01:50", "01:10", "02:10"])
> 140

elapsedMinutes(["01:55", "01:05", "01:25", "01:40"])
> 45

elapsedMinutes(["00:55", "23:55", "01:25", "01:40"])
> 105
```

Step by step for the first example:

```
00:50 -> 01:10   +20
01:10 -> 01:50   +40
01:50 -> 01:10   -40 + 60 = +20   (rollback)
01:10 -> 02:10   +60
                 ----
                 140
```

And for the rollback at midnight (`["00:55", "23:55", "01:25", "01:40"]`):

```
00:55 -> 23:55   clock went back exactly 60 = rollback, 0 real minutes
23:55 -> 01:25   +90 (past midnight)
01:25 -> 01:40   +15
                 ---
                 105
```

## JavaScript

**File:** `elapsedMinutes.js`

```javascript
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

module.exports = elapsedMinutes;
```

### Usage

**CommonJS / Node.js (default in this repo):**

```javascript
const elapsedMinutes = require("./elapsedMinutes");

elapsedMinutes(["01:55", "01:05", "01:25", "01:40"]); // 45
```

## TypeScript

**File:** `elapsedMinutes.ts`

```typescript
function toMinutes(stamp: string): number {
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

function elapsedMinutes(log: readonly string[]): number {
  let total = 0;
  let previous: number | null = null;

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

export default elapsedMinutes;
```

### Usage

TypeScript compiles to CommonJS or ES Modules depending on the `"module"` setting in your `tsconfig.json`. The source (`export default`) works for both, since `tsc` rewrites the output.

**If targeting ES Modules** (`"module": "esnext"`, `"es2020"`, etc.):

```typescript
import elapsedMinutes from "./elapsedMinutes";

elapsedMinutes(["01:55", "01:05", "01:25", "01:40"]); // 45
```

**If targeting CommonJS** (`"module": "commonjs"`), consumers using plain `require` need `.default`:

```javascript
const elapsedMinutes = require("./elapsedMinutes").default;
```

The parameter type is `readonly string[]`, so both normal arrays and `as const` arrays are accepted.

## PHP

**File:** `elapsedMinutes.php`

```php
<?php

function elapsedMinutes(array $log): int
{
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
            $step = (($current - $previous) % 1440 + 1440) % 1440;
            if ($step >= 1380) {
                $step -= 1380;
            }
            $total += $step;
        }

        $previous = $current;
    }

    return $total;
}
```

### Usage

```php
<?php
require_once 'elapsedMinutes.php';

echo elapsedMinutes(['01:55', '01:05', '01:25', '01:40']); // 45
```

No Composer package or extension is required. The timestamp parser lives inside the function as a closure, so the only name added to your project is `elapsedMinutes`. To namespace it in a larger project, wrap the function in `namespace App\Util;` and import it with `use function App\Util\elapsedMinutes;`.

## Notes

- Single pass, linear time: each entry is read once.
- An empty log or a log with one entry returns `0`.
- Entries must be 24-hour `"HH:MM"` values (`"1:05"` and `"01:05"` are both accepted). Anything else throws an error instead of returning a wrong number.
- Only the clock readings matter. The function does not need to know the date, the time zone, or the exact hour the rollback happens (`02:00` to `01:00`, `01:59` to `01:00`, and so on).
- Midnight can appear anywhere in the log, before or after the rollback, or at the rollback itself. For example `["23:50", "00:10", "00:50", "00:10", "01:10"]` returns `140` and `["00:55", "23:55", "01:25", "01:40"]` returns `105`.
- Two consecutive entries are assumed to be less than 23 hours apart. A forward gap of 23 hours or more cannot be told apart from a rollback, and a single night log never has one.
- All three implementations are dependency-free.

## License

MIT
