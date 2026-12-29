# 23. Weather and Disasters

**After the MVP (Milestone 9).**

## Purpose and requirements

Seasons and hazards force planning without arbitrary punishment.

## Responsibilities and dependencies

Weather, season effects, disasters. Depends on documents 04 and 11.

## Data

`Weather { season, kind: 'clear'|'rain'|'storm'|'snow'|'drought', untilTick }`; `Disaster { type, area, severity, startTick }`

## Rules and decisions

| Season | Farm output |
|---|---|
| Spring | 100% |
| Summer | 120% |
| Autumn | 110% |
| Winter | 40% |

- Weather changes daily from seasonal odds.
- Disasters (fire, flood, drought, disease) show warning signs and can be reduced by preparation.
- At most one major disaster per year.
- Winter needs stored food, so governors must plan reserves before this ships.

## State transitions

Warning, active, recovering, over.

## Pseudocode

```ts
function dailyWeather(w: World) {
  if (w.tick >= w.weather.untilTick) w.weather = roll(seasonOdds[season(w)], w.rng.world);
}
```

## Example and interactions

A dry summer lowers output and raises prices; a granary softens it.

## Failure and recovery

Buildings can be rebuilt; a disaster never removes all food sources.

## Performance

Daily; fire spread is limited to nearby tiles each hour.

## Tests and acceptance

- [ ] Same seed gives the same weather.
- [ ] A prepared settlement survives winter.

## Implementation order and assets

Seasons, weather, then disasters. Assets: `weather.{rain,storm,snow}`, `effect.fire`, `ambience.rain`.

## As-built updates
- Disasters (`fire`, `flood`, `disease`) cycle through `warning` → `active` → `recovering`, with at most one per year (starting after Year 1 day 35) and paid preparation (`40 coins`) to reduce severity.
- Visuals: seamless staggered raindrop overlay (`#sky.rain`), snowfall overlay (`#sky.snow`), and sunlit water wave glints. See [AS-BUILT.md](AS-BUILT.md).
