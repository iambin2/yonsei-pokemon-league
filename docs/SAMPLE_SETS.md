# Sample sets

Per-species sample sets in `src/data/random-sets.json` supply random parties, inform the battle computer's opponent set inference, and feed `도전의 탑` opponent builders. This document explains how the current Regulation M-C sets are built and what measurements shaped them.

## 1. Build pipeline

| Step | Command | Output |
|---|---|---|
| Ladder sets | `STATS_CACHE=<dir> node scripts/build-random-sets.mjs` | `src/data/random-sets.ladder.json`. Ranker sets built from Smogon usage stats (prioritizing 1760+ rating), preserved as the raw baseline |
| Stat point tuning | `STATS_CACHE=<dir> node scripts/tune-sets.mjs` | Regulation M-C singles and doubles in `src/data/random-sets.json`. Prior Regulation M-B stays unchanged from ladder |
| Curation | `node scripts/curate-sets.mjs` | Reduces M-C in the same file to one build and one item per set (section 5). Idempotent on re-runs |
| Docs render | `node scripts/render-sample-sets.mjs` | `docs/sample-sets/m-c-singles.md` and `m-c-doubles.md` |
| Benchmark | `node scripts/sets-benchmark.mjs --kind singles --games 400` | Win rate of tuned sets against raw ladder sets on identical species |

`STATS_CACHE` must contain the four 2026-10 chaos stat files: `-1760` and `-0` for both `gen9championsbssregmc` and `gen9championsvgc2026regmc`. Weekly learning (`scripts/learn-cpu-sets.mjs`) blends weights on top of this output.

## 2. Tuning rules

Moves, items, abilities, natures, and Speed investment remain exactly as chosen by ladder rankers. Only the remaining stat points (up to 32 per stat, 66 total, where 1 point equals 1 stat point at level 50) are redistributed against target benchmarks. Targets are the top 20 most-used species at 1760+ rating, each using its most common ladder set. Damage is calculated with `@smogon/calc` using the `포켓몬 챔피언스` formula.

- Offense: never increased above ladder investment. Reduced only to the minimum that preserves every guaranteed KO threshold achievable with the ladder spread against all 20 targets, checked at both min and max rolls and at full HP and 75% HP.
- Bulk: leftover points go one point at a time into HP or whichever defensive stat the ladder spread already invests in (or both if neither has investment), choosing the stat that adds the highest usage-weighted survival thresholds against the top 20's strongest attacks.
- Sets that attack with Defense, such as 바디프레스, keep Defense locked alongside Speed.
- If a new spread loses more usage-weighted KO/survival thresholds than it gains, it is discarded in favor of the ladder spread.

## 3. Benchmarks

Two CPU instances (300 ms per turn) play identical six-species teams, one with tuned sets and one with raw ladder sets, then swap sides and play again. Because the CPU uses `random-sets.json` for opponent inference, whichever side holds those sets gets read accurately by the opponent. That information penalty measured roughly 12 percentage points (first two rows below), so benchmarks are evaluated from the disadvantaged side (when the tuned set is the one being read).

| Date | Change | Result | Decision |
|---|---|---|---|
| 2026-11-12 | Full redesign: picked moves, items, abilities, natures, and stat points from a 1v1 matchup model (top 40 species at full HP, half HP, and switch-in), locking status moves used by 50%+ of rankers | Singles 400 games: 34.5% ± 4.6 when new sets are read, 46.3% ± 4.7 when ladder sets are read | Rejected. The model undervalued Speed (average investment dropped from 18.2 to 12.7) and status moves (0.57 to 0.37 per set). A 1v1 model cannot capture switching, team preview, or turn order |
| 2026-11-12 | Stat point redistribution only, no offensive cap | Singles 400 games: 50.0% ± 4.4 (tuned sets read) | Revised. Defensive sets like 하마돈 and 아머까오 shifted to 32 Attack, erasing their ladder roles |
| 2026-11-12 | Stat point redistribution only, offense reduced only, bulk restricted to ladder defensive stats, revert on net loss | Singles 400 games: 54.3% ± 4.4 (tuned sets read) | Kept. Final version locking Defense on 바디프레스 sets is below |
| 2026-11-12 | Same as above plus Defense lock on 바디프레스 sets (final) | Tuned sets read: Singles 400 games 50.7% ± 4.5, Doubles 400 games 47.0% ± 4.4 | Kept. Neither format shows a meaningful gap against raw sets (Doubles sits at 47% under the information penalty). Strength stays equal, while every stat point now has a documented reason |

## 4. Limitations

- Stat tuning checks only the top 20 species and excludes critical hits, secondary effects, weather, terrain, stat stages, and 2v2 double-targeting.
- Moves, items, natures, and Speed rely directly on ladder choices. Improving those selections requires evaluating candidates in full simulated games (as shown by the failed 1v1 experiment in section 3).
- Species with under 1% ladder usage or no 1760+ sample have small sample sizes and are flagged under `"추가 검증 필요"` in their species descriptions.
- Power ratings (`src/data/species-power.json`) were re-measured on 2026-11-19 using the curated sets and balance ordinary computer battles only. `도전의 탑` has used ladder usage tiers instead since 2026-12-24 (`BATTLE_STREAK.md` chapter 21), so its tiers need no games when sets change.

## 5. Curation

On 2026-11-18, Regulation M-C sets were curated down to one build and one item per set.

### Problem

M-C singles held 1329 sets across 269 species, giving nearly every species five sets. Of those, 814 sets shared the same ability and first item as an earlier set of the same species and differed by at most one move (한카리아스 had four 메가 Z sets differing by one move plus one 기합의띠 set; 아보크 at 0.08% usage had five 기합의띠 and 먹다남은음식 sets differing by one move). Each set also carried a fallback `items` list pulled from species-wide item stats, so when item clause blocked the primary item, a set fell back to a mismatched item (such as a 기합의띠 lead getting 먹다남은음식). Owner feedback: "의미 없는 샘플이 너무 많아", "다양한 형태가 가능한 포켓몬(한카리아스 등)과 메가진화가 여러 개인 포켓몬만 복수의 샘플을 만들고, 상당히 마이너한 포켓몬은 샘플 하나에만 집중해도 좋아".

### Rules

Implemented in `scripts/curate-sets.mjs`:

1. One set represents one build with one item (`items: [item]`, preserving schema shape). The item is the set's primary item, except Choice items are disallowed if the set runs status moves other than 트릭 or 변신, and 기합의띠 is disallowed if the set runs recovery moves (돌격조끼 does not exist in `포켓몬 챔피언스` because the engine marks it `"Past"`). If invalid, the script picks the first valid item from the fallback list (affected 7 singles sets and 1 doubles set).
2. Within a species, sets sharing the same ability, item category, and at least 3 of 4 moves merge into one build, keeping the heaviest set's moves and spread while summing weights. Item categories are bulk (먹다남은음식, 검은진흙, 울퉁불퉁멧, 조개껍질방울, 풍선, 나무열매), offense (생명의구슬, 달인의띠, type-boosting items, gems, 초점렌즈, 넓은렌즈, etc.), individual Mega Stones, and every other item as its own category.
3. Species with two or more Mega Stones keep one build per Mega Stone (리자몽 X and Y, 루카리오 Z and 루카리오, doubles 한카리아스, 라이츄).
4. Major species (top 80 by usage) keep up to four builds, one per distinct role (revised the same day after owner feedback: "단순히 기술 몇개만 바뀌는 게 아니라 역할이 변하는 포켓몬들"). Roles partition by Mega Stone, Choice item, and then by moveset: setup (랭크업), hazards (스텔스록, etc.), 트릭룸, wall (recovery plus at most 2 attacks), support (2+ status moves), and attacker. Protect-type moves are excluded from status counts since nearly all doubles sets run them. Each role keeps its heaviest build with the role's combined weight, retained only when the role holds at least 10% weight. Builds differing only by a few moves or one item (기합의띠 vs 생명의구슬) share a role and collapse into one. Rule 2 merges also require matching roles; previously, 누리레느's 명상 set had merged into an 앙코르 set sharing three moves and vanished. Any secondary build beside another build has a 10% weight floor (a 1% Mega set was almost never picked).
5. All other species keep only their single heaviest build. Owner-requested builds are appended after curation (`ADDED`): 메타몽 구애스카프 (60%, absent from raw ladder stats which had only 기합의띠 and 선제공격손톱), 망나뇽 용의춤 멀티스케일 (20%), and 한카리아스 regular Mega (singles, 20%). Re-running curation does not duplicate them.
6. Weights re-normalize to 1 per species. M-B stays untouched. Re-running on curated output produces no changes (verified by tests).

Threshold rationale: below the top 60 species, most builds surviving rule 2 belong to species under 0.5% usage with thin samples (section 4). At 7% there is a natural gap in the data: candidate secondary shares drop from 9% (한카리아스 기합의띠 스텔스록) and 8% (망나뇽 울퉁불퉁멧 신속) down to 5% (타부자고 구애스카프, 팬텀 기합의띠). That makes it the highest cutoff that retains the 기합의띠 한카리아스 build cited by the owner.

### Results

| Metric | Singles | Doubles |
|---|---|---|
| Species | 269 | 269 |
| Sets | 1329 to 310 | 1326 to 296 |
| Sets per species | 1: 232, 2: 34, 3: 2, 4: 1 | 1: 247, 2: 18, 3: 3, 4: 1 |
| Mega sets | 72 | 74 |
| Distinct items | 108 | 106 |
| Top items | 기합의띠 49 (15.8%), 먹다남은음식 38 (12.3%), 구애스카프 31 (10.0%), 자뭉열매 25 (8.1%), 생명의구슬 17 (5.5%), 울퉁불퉁멧 15 (4.8%) | 기합의띠 41 (13.9%), 생명의구슬 40 (13.5%), 먹다남은음식 31 (10.5%), 구애스카프 23 (7.8%), 자뭉열매 22 (7.4%), 하양허브 7 (2.4%) |

Species keeping two or more sets (Singles): 이상해꽃(이상해꽃나이트 75%, 생명의구슬 25%), 리자몽(리자몽나이트X 62%, 리자몽나이트Y 38%), 히스이 윈디(기합의띠 60%, 구애스카프 22%, 기합의띠 18%), 갸라도스(갸라도스나이트 83%, 울퉁불퉁멧 17%), 메타몽(구애스카프 60%, 기합의띠 40%), 잠만보(먹다남은음식 60%, 먹다남은음식 40%), 망나뇽(망나뇽나이트 80%, 리샘열매 20%), 가라르 야도킹(슈캐열매 80%, 슈캐열매 20%), 핫삼(울퉁불퉁멧 47%, 울퉁불퉁멧 37%, 핫삼나이트 15%), 마기라스(마기라스나이트 75%, 풍선 25%), 대짱이(대짱이나이트 77%, 자뭉열매 23%), 패리퍼(축축한바위 89%, 구애스카프 11%), 엠페르트(슈캐열매 82%, 슈캐열매 18%), 찌르호크(찌르호크나이트 70%, 구애스카프 30%), 한카리아스(한카리아스나이트Z 80%, 한카리아스나이트 20%), 루카리오(루카리오나이트Z 79%, 루카리오나이트 21%), 맘모꾸리(기합의띠 61%, 기합의띠 39%), 히트로토무(자뭉열매 57%, 자뭉열매 43%), 워시로토무(먹다남은음식 59%, 먹다남은음식 41%), 히스이 대검귀(리샘열매 62%, 리샘열매 38%), 몰드류(기합의띠 33%, 기합의띠 31%, 구애스카프 20%, 기합의띠 17%), 개굴닌자(기합의띠 64%, 개굴닌자나이트 36%), 누리레느(자뭉열매 60%, 자뭉열매 40%), 에이스번(생명의구슬 84%, 구애스카프 16%), 아머까오(울퉁불퉁멧 79%, 울퉁불퉁멧 21%), 스트린더(생명의구슬 80%, 생명의구슬 20%), 브리무음(자뭉열매 81%, 자뭉열매 19%), 에써르(그라운드코트 73%, 구애스카프 27%), 사마자르(기합의띠 62%, 구애스카프 38%), 대쓰여너(구애스카프 69%, 저주의부적 31%), 포푸니크(노말주얼 53%, 노말주얼 47%), 마스카나(구애스카프 64%, 기합의띠 36%), 올리르바(자뭉열매 62%, 빛의점토 38%), 스코빌런(먹다남은음식 78%, 스코빌런나이트 22%), 킬라플로르(킬라플로르나이트 68%, 기합의띠 32%), 드닐레이브(드닐레이브나이트 52%, 기합의띠 48%), 브리두라스(먹다남은음식 50%, 먹다남은음식 50%).

Doubles: 리자몽(리자몽나이트Y 90%, 리자몽나이트X 10%), 라이츄(라이츄나이트Y 78%, 라이츄나이트X 22%), 픽시(자뭉열매 73%, 픽시나이트 14%, 자뭉열매 13%), 나인테일(구애스카프 63%, 목탄 37%), 알로라 나인테일(녹지않는얼음 65%, 녹지않는얼음 35%), 메타몽(구애스카프 60%, 자뭉열매 40%), 잠만보(먹다남은음식 84%, 먹다남은음식 16%), 파비코리(파비코리나이트 64%, 하반열매 36%), 밀로틱(먹다남은음식 61%, 먹다남은음식 39%), 한카리아스(한카리아스나이트Z 37%, 구애스카프 36%, 생명의구슬 17%, 한카리아스나이트 10%), 루카리오(루카리오나이트Z 90%, 루카리오나이트 10%), 하마돈(먹다남은음식 71%, 먹다남은음식 17%, 먹다남은음식 12%), 엘레이드(하양허브 50%, 하양허브 50%), 불카모스(울퉁불퉁멧 59%, 울퉁불퉁멧 21%, 울퉁불퉁멧 20%), 파이어로(예리한부리 68%, 예리한부리 32%), 따라큐(생명의구슬 63%, 생명의구슬 37%), 짜랑고우거(생명의구슬 51%, 생명의구슬 49%), 에써르(울퉁불퉁멧 62%, 울퉁불퉁멧 38%), 대쓰여너(생명의구슬 74%, 구애스카프 26%), 파밀리쥐(광각렌즈 64%, 광각렌즈 36%), 킬라플로르(기합의띠 56%, 킬라플로르나이트 44%), 드닐레이브(드닐레이브나이트 78%, 생명의구슬 22%).

기합의띠 appears on roughly 1 in 6 species. Under item clause in random parties and `도전의 탑`, a species with an already-taken item now yields its slot to another species instead of falling back to a different item.

### Related changes

- `scripts/learn-cpu-sets.mjs`: a player's set matching an existing build under rule 2 votes for that build. Unmatched sets cluster together into a single new set (at least three distinct players, up to two per species), so weekly learning never recreates one-move variants and every new set keeps one item.
- `supabase/functions/battle/towerBuild.mjs`: with one build per species, narrow `도전의 탑` opponent constraints matched too few species and repeated them. Any constraint matching fewer than 12 species now skips to the next constraint (`docs/BATTLE_STREAK.md` section 15.7).
- Tests: lowered minimum sets per species from 3 to 1 for M-C (M-B unchanged), lowered minimum sets per primary role from 50 to 10, switched the 이상해꽃 구애스카프 inference test to 고릴타 (이상해꽃 now has only a Mega set with no variant candidate), changed the memory-persistence battle seed from 41 to 44 (seed 41 left no candidates to eliminate), and fixed single-player batching in the learning test that had depended on pool species count.
- `docs/sample-sets/*.md`: updated set counts and primary build items. For species whose heaviest post-curation build differed from the heaviest pre-curation set (8 in singles, 5 in doubles), that build is noted under `"추가 검증 필요"`. Damage calcs were not re-run (requires `STATS_CACHE`).

### Benchmarks

| Date | Change | Result | Decision |
|---|---|---|---|
| 2026-11-18 | Curated sets (measured on the 280-set build before role rules) vs pre-curation tuned sets, with CPU knowing curated sets | Singles 400 games: 50.2% ± 4.3 | Kept. No strength drop even under the penalty of being read accurately |
| 2026-11-18 | Same CPU code (HEAD) vs working tree, random parties drawn from curated sets | Singles 300 games: 50.3% ± 4.5, Elo +2 [-29, 34], 0 rejections, avg 1305 ms, max 3444 ms | Confirms the CPU completes games with zero rejections on curated data without changing decision logic |

### Remaining work

- Because the CPU's belief pool holds almost one set per species, off-meta player sets initially trigger wrong assumptions. That mirrors the 12-point belief accuracy effect from section 3 and cannot be measured when both sides use sample sets; benchmarking with `--parties tuned` or `players` is the next step.
- `species-power.json` was re-measured per sample set on 2026-11-19 (`BATTLE_STREAK.md` chapter 19).
- The `battle` Edge Function also reads `random-sets.json`, so run `npm run build:battle` and redeploy the function to apply changes.

## 6. Regulation M-D census and upgrade direction (2026-12-24)

User: "현재 컴퓨터와의 배틀에서 나오는 포켓몬들의 샘플을 전수조사해서 업그레이드할 방향성을 잡아줘. 랭커의 샘플과 사용방법을 최대한 반영해줬으면 해." This chapter is the finding, the plan and what has been done of it. The census counts the sets as they were before steps 2 to 5.

### Census

All 411 singles and 414 doubles sets (295 species) were compared with the Season M-9 statistics cached on 2026-12-19.

`build-pokedb-sets.mjs` picks moves, nature and stat points separately from their own usage rates and only then gives each set an item. The common choices are right one by one, but a set is not one build.

| Finding | Singles | Doubles |
|---|---|---|
| Species with two or more sets | 61 | 59 |
| Of those, with sets that differ only by item | 46 (all sets alike in 32) | 48 (27) |
| Redundant sets | 75 | 83 |
| Attack-raising nature with no points in that stat | 15 | 20 |
| Focus Sash with full HP investment | 4 | 9 |
| Bulk item (Leftovers, Rocky Helmet) on a full-Speed attacker | 11 | 2 |
| A move used by under 10% | 18 | 6 |

`check-sets.mjs` accepts all of them.

A move with 30% usage or more is missing from every set of 17 of the top 30 species: Primarina Flip Turn 54%, Hippowdon Whirlwind 47%, Aegislash King's Shield 77%, Dondozo Earthquake 48%, Greninja Water Shuriken 44%, Golisopod U-turn 40%. Item coverage falls from 87% (top 30) to 54% (81st to 150th).

### What rankers do

Published top teams, mostly Season M-8 (Regulation M-C), show moves and stat points changing together with the item:

- Garchomp: Sitrus Berry, Impish and bulky with Earthquake, Dragon Tail, Stealth Rock, Spikes (1st); Lum Berry, Jolly with Swords Dance (11th); Life Orb, Adamant with Outrage and Sleep Talk (9th).
- Archaludon: Red Card, Timid lead with Stealth Rock and Roar (10th).
- Teams use a fixed lead (hazards, Yawn, screens), a Mega ace and a third chosen for the matchup. Hippowdon was picked in nearly every game next to Mega Salamence (Regulation M-D, 48th).
- Stat points are rarely a plain 32/32/2.

### Direction

1. **The unit is a build.** Item, moves, nature and points are chosen as one. Sets that differ only by item are removed.
2. **Top 30 by hand** (singles done, see below) from ranker articles, checked against the statistics: every move at 30% or more and every item at 10% or more appears in some set.
3. **31st to 80th by role** (singles done, see below) from the statistics: one to three builds each, split by item group (Mega, Choice, bulky, setup, Focus Sash lead).
4. **81st and below keep one set** (singles done, see below), the most common build, corrected for the contradictions above.
5. **`check-sets.mjs` refuses the contradictions** (done for current-regulation singles, `misspent`), so an automatic refresh cannot bring them back.
6. **Usage comes after the sets.** A set's role (lead, ace, wall) should reach the computer's team preview and lead. Two tries (one Mega Stone and lead by role, then the Mega Stone alone) were measured and reverted on 2026-12-24 (`BATTLE_COMPUTER.md` Section 5). Measure with `npm run bench:cpu -- --games 300` under `BATTLE_COMPUTER.md`'s rules, apart from the set change.
7. **Measure sets** with `scripts/sets-benchmark.mjs` against the current ones before replacing them.

### Top 30 singles rebuilt

User: "랭커 글과 통계로 상위 30종 세트를 새로 짜고, 나머지는 그대로 둡니다." The builds are in `scripts/ranker-overrides-md.mjs`, which wins over the generated sets, and in `random-sets.json`. The other 265 species and all doubles sets are unchanged.

- The 30 species went from 85 to 123 builds. Every move at 30% or more and every item at 10% or more now appears in some build.
- Builds published by rankers are used as written where the M-9 statistics still show their moves: Garchomp with Sitrus Berry (1st, also 63rd), Golisopod with U-turn and Drill Run (11th) and with Swords Dance (63rd), Dragonite-Mega (75th), Charizard-Mega-Y (1st), Archaludon with Red Card (10th), Basculegion with Focus Sash and Agility (10th), Spell Tag (75th) and Mystic Water (1st), Gengar-Mega (63rd), Corviknight with Taunt (63rd), Hippowdon (30th, 59th, 75th), Mimikyu with Curse (75th), Meowscarada with Choice Scarf (30th), Gholdengo with Air Balloon (8th), Lucario-Mega (30th). The rest are put together from the statistics.
- Removed: Garchomp with Garchompite (under 1% of Garchomp) and Heatran with Heatranite (3.7%).
- `setFit.mjs` counted King's Shield as a wasted turn, so no Aegislash set could hold a move 77% of players use. It returns Aegislash to its shield, so Stance Change is now a reason to protect.
- `tests/sampleSets.test.mjs` holds every hand-set build to this: no two that differ only by item, no Focus Sash with full HP (but in a build taken whole from an article, see "Season M-9 articles"), 66 points, weights that add up to one. Nature, Focus Sash and Trick Room points are asked of every current-regulation singles set since the 81st and below were corrected.

Measured with `sets-benchmark.mjs --ranks 1-30` (new builds against the old, only these 30 species, 50 ms a turn, 280 games each way):

| Whose sets the computer expects | New builds' win rate |
|---|---|
| The new builds | 47.9% ± 5.3 |
| The old sets | 61.3% ± 5.4 |
| Both together | 54.6% ± 3.9 (560 games) |

Kept. The gap between the first two rows is the information penalty of chapter 3; across both the new builds are ahead. Aegislash was the lowest at 42% of 86 games, too few to tell from chance: watch whether the computer uses King's Shield well. 50 ms is less than the computer gets in a real battle, and none of this measures how the sets feel to a player.

### 31st to 80th singles rebuilt

User: "통계에서 역할별로 종마다 1~3세트를 짭니다. 더블은 그대로 둡니다." 50 species went from 109 to 140 builds, two or three each, in the same two files and under the same test. The other 245 species and all doubles sets are unchanged.

- Each build has a role with its own item, moves, nature and points: Swampert as a full-Speed Mega, as a bulky Stealth Rock and Yawn lead with Sitrus Berry, and as a slow Assault Vest attacker; Skarmory as a hazard wall, as an Iron Defense wall and as a Swords Dance Mega, where it had one Mega build with a wall's points before.
- The statistics give rates for each move, item and spread, not which go together. Which ones share a build is judged by hand; only a few lean on articles (Snorlax 1st, Scovillain 8th, Grimmsnarl 11th).
- Every move at 30% or more appears, except Registeel's Protect (30.1%), which `setFit.mjs` refuses without poison, a leech or the like beside it.
- Three builds cannot hold every item at 10% or more. Left out: Rotom-Heat Sitrus Berry 21%, Indeedee Choice Specs 20%, Dragapult Focus Sash 13% and Light Clay 11%, Samurott-Hisui Black Glasses 12%, Toxapex Rocky Helmet 10%, Empoleon Sitrus Berry 10%. Sneasler's Psychic Seed (12%) needs Indeedee beside it, which a set alone cannot promise.

Measured with `sets-benchmark.mjs --ranks 31-80` (new builds against the ones before, only these 50 species, 50 ms a turn, 278 games each way):

| Whose sets the computer expects | New builds' win rate |
|---|---|
| The new builds | 48.2% ± 5.7 |
| The old sets | 51.4% ± 5.2 |
| Both together | 49.8% ± 3.9 (556 games) |

Kept as equal in strength: what this step gains is that the foes play the builds the ladder plays, not a stronger computer. Indeedee, Scovillain and Ninetales-Alola were the lowest (33 to 37%), so those three alone were played again, their new builds against their old in parties otherwise the same: 46.2% ± 5.9 and 49.5% ± 6.4 over 416 games, no difference shown.

### Singles from the 81st corrected

User: "가장 흔한 빌드 하나로 맞추고 모순을 고칩니다. 더블은 그대로 둡니다." Of the 215 species below the 80th, 60 were changed. The other 155 had no contradiction and stay, a few of them with a move a little less used than one left out (Bastiodon Stealth Rock 31% beside Foul Play 38%) because it does more for the build. They still have one set each (Absol keeps its two Megas), in the same two files.

- A move used more than the set's weakest one replaced it where the build can hold it: Dragalge Flip Turn 92%, Sharpedo Protect 82%, Rotom Will-O-Wisp 77%, Araquanid Mirror Coat 76%, Cofagrigus Body Press 70% (it had Iron Defense without it), the Squawkabilly forms' Final Gambit 68 to 70%.
- Four builds were for the wrong side of the Pokémon or for no player at all: Eelektross was a physical set where players use Flamethrower and Thunderbolt, Flareon held Charcoal where 39% hold Toxic Orb for Guts, two Tatsugiri forms had items under 7% where over 90% bring the Mega, and Farfetch'd and Sirfetch'd lacked their Leek (79% and 84%, listed as "Stick", a name the generator did not know).
- Points now agree with the nature, item and plan: no attack nature without attack, no Focus Sash with full HP, no Trick Room with full Speed. `misspent` in `check-sets.mjs` holds every current-regulation singles set to it, in the generator, in the weekly learning and in `tests/sampleSets.test.mjs`. The older regulations and doubles still carry some (29 doubles sets in M-D).
- Three rules were wrong and were corrected: Baton Pass also passes Rapid Spin's Speed and, under Contrary, Superpower's drops; Slow Start is a reason to protect; Belch and Stuff Cheeks need a Berry (Simisear had both with a Focus Sash).
- The statistics give rates part by part, so which parts share a build is judged by hand. A few parts have no rate at all: Hawlucha's Stone Edge, the four moves of forms the statistics do not list (Squawkabilly-Blue and -White, the Vivillon and Polteageist forms take their base form's build).

Measured with `sets-benchmark.mjs --ranks 81-295` (corrected sets against the ones before, 300 ms a turn, 396 games each way):

| Whose sets the computer expects | Corrected sets' win rate |
|---|---|
| The corrected sets | 48.2% ± 4.6 |
| The old sets | 52.5% ± 4.3 |
| Both together | 50.4% ± 3.2 (792 games) |

Kept as equal in strength, for the same reason as the 31st to 80th: the foes play what the ladder plays. Each changed species was in 6 to 42 of the games, too few to judge one alone; Araquanid (1 of 10) and Vaporeon (5 of 18) were the lowest.

### Season M-9 articles (2026-12-25)

User: "그냥 지금 당장 올라오는 m-9 샘플 글들로만 전부 반영해주면 안 돼?" The builds published during Season M-9 replace the singles builds of the 57 species they cover, 168 builds, with 98. Then, at "추천대로 해서 배포해줘", 38 builds of 24 of those species came back for the common items the articles left out, 136 in all. The other 238 species keep their builds from the Season M-9 statistics, and doubles are unchanged.

- Sources: the Monthly Challenge of December 2026 (singles, Regulation M-D, 12-18 to 12-21), final places 1, 3, 9, 33, 38, 40, 54, 94, 99, 120, 490, 493, 644 and 801, one team that peaked at 5th, and three teams that reached Master rank. Moves, nature and points are the players' own, read from the text or the team pictures.
- `from` on a build is that place ("peak 5" and "Master" for the teams without one). Weights are votes: 4 for a top 10 place, 3 to the 100th, 2 to the 801st and for the peak, 1 for Master rank. In a species with builds from the statistics beside them, the articles share what those leave. Two articles with the same item and moves are one build with both votes, on the points of the higher place.
- `check-sets.mjs` and the generator leave a build with `from` alone, because its player brought it whole. Ten broke a rule made for sets put together from parts, such as the winner's full-HP Toxapex with a Focus Sash, a Choice Scarf with Stealth Rock or Encore, Modest with 0 to 2 points in Special Attack, and Protect on Mega Gengar. The battle engine's own validation holds for all.
- Left out: Heatran and Rillaboom of one Master team (the author never sent them out), its Season M-8 team, and Lucario's points at 54th, which the author calls a mistake (the Timid spread the article says was meant is used).
- Brought back: every item the build list had before, that at least 20% of the species use in Season M-9 and that no article shows, at that usage as its weight (Goodra-Hisui Assault Vest 72%, Latias's Mega 56%, Basculegion Choice Scarf 50%, Kingambit Black Glasses 47%, Regieleki Choice Specs 42% and so on). They have no `from` and answer to every rule. A species written up once had one build, and the computer's guess at a player's set uses the same file, so it would not have expected these until it saw them. Dragonite's Mega and Meowscarada's Choice Scarf had been taken from older articles, so those two were put together from the statistics instead.

Measured with `sets-benchmark.mjs` (against the sets before, only these 57 species, 100 ms a turn, 392 games each way):

| Whose sets the computer expects | Articles alone | With the common items back (kept) |
|---|---|---|
| The new builds | 38.3% ± 4.6 | 44.4% ± 4.7 |
| The old sets | 56.1% ± 4.8 | 49.5% ± 4.9 |
| Both together | 47.2% ± 3.4 | 46.9% ± 3.5 (784 games) |

No difference is shown across both, but it leans weaker, and bringing the items back did not change that. What it did change is the gap between the rows, 18 points to 5: a foe that expects these builds no longer reads the whole party from them. Kept because the request was for what players bring, not for strength. Porygon-Z (35% of 72), Gliscor (36% of 122) and Snorlax (37% of 54) were the lowest, few games each to judge one alone.

### 눈파티's builds (2026-12-26)

User: "싱글 샘플들은 눈파티의 작은 공간이라는 블로그의 m-d 룰 기반 최신 샘플들을 전부 반영해줘". 24 builds of 15 species from the Korean blogger 눈파티, read from the pictures and text the owner sent (the blog itself is closed to our tools). They carry `from: "눈파티"`, though each also passes every rule without it. The other 280 species and doubles are unchanged.

- A build here replaces the ones with the same item. Builds with another item stay when a Season M-9 article shows them or at least 20% of the species use that item. Left out by this: Empoleon Air Balloon and Cinderace Choice Band.
- Weights: a replaced build hands its weight on, those of the builds left out are shared among the rest, and a new item (Archaludon Shuca Berry, Latias Rocky Helmet) gets 10%.
- Where the blogger gives a choice, the first one named or the one recommended is used: Night Slash on Sirfetch’d, Bullet Punch on the Iron Defense Metagross, the first spread of Dragonite, Indeedee and Charizard, Bold on Politoed. Gholdengo's setup build is in twice, Timid with Air Balloon and Modest with Leftovers. Empoleon's lead holds Leftovers and its attacker Shuca Berry.
- Cinderace's Life Orb build became the same as the new Focus Sash one but for the item, so it took the old Focus Sash build's moves (U-turn for Gunk Shot).
- Archaludon's build is the third of the blogger's three, made for a rain party: without rain its Electro Shot takes a turn to charge. The first two were not sent.

Measured with `sets-benchmark.mjs` (against the sets before, only these 15 species, 100 ms a turn, 400 games each way):

| Whose sets the computer expects | New builds' win rate |
|---|---|
| The new builds | 53.1% ± 4.9 |
| The old sets | 51.7% ± 4.6 |
| Both together | 52.4% ± 3.6 (800 games) |

Kept: no difference in strength is shown, and the request was for what a ranker plays. Archaludon (45% of 322) and Indeedee (47% of 340) were the lowest, Gholdengo (60% of 230) the highest.

### Contradictions, second pass (2026-12-26)

User: "브리두라스는 알아서 해. 지금 형태가 어떻게 되지? 그리고 메타몽은 구애스카프, 메가 팬텀은 깹불 병첨 형태로 바꿔줘. 이외에도 상식에서 어긋난 샘플을 찾아 고쳐." Every M-D set of both kinds was read, with a scan for what the checks do not hold (two attacks of one type, points on no move, no attack of its own type, a move that wants weather). 25 species changed in singles (445 builds before, 441 now) and 41 in doubles (578 as before).

- Asked for: Ditto only with Choice Scarf (its doubles points moved out of Speed, which Transform copies from the foe). Mega Gengar only as Hex, Sludge Wave, Will-O-Wisp, Pain Split (38th's). Archaludon loses the Shuca Berry build made for a rain party, since a singles party is not drawn with a rain setter, and keeps Red Card (37%), Choice Specs (35%) and Sitrus Berry (28%).
- An item lost to its name: the usage pages' ながねぎ was read as the older games' Stick, which the format refuses, so Sirfetch’d and Farfetch’d in doubles went without the item about 80% of them hold. Both have Leek, and `build-pokedb-sets.mjs` reads the name rightly.
- Two attacks doing one job, the weaker given up for another job: Toxicroak, Pangoro (both kinds), Gogoat, Mabosstiff, Typhlosion, Typhlosion-Hisui, Zoroark-Hisui, and in doubles Porygon-Z, Kangaskhan, Weavile, Infernape, Empoleon, Jolteon, Espeon, Slowbro-Galar, Leafeon, Luxray, Roserade, Musharna, Simipour, Watchog.
- Moves or points against the plan: Cobalion's Body Press without Defense points (both kinds), Garchomp's Choice Scarf with Stealth Rock, Basculegion-F's Choice Specs with Aqua Jet, Armarouge's and Raichu-Alola's Expanding Force with no Psychic Terrain, Regidrago's second Scarf build without Draco Meteor, Chandelure's Trick Room at full Speed, Castform's Thunder and Blizzard with no weather, Flareon's Guts unused, Meowstic's single screen.
- No attack of its own type: Infernape, Kangaskhan, Tauros (both kinds) and Watchog in singles, Simisear in doubles.
- Nature, item or points at odds (`misspent`) in doubles: Malamar, Overqwil, Goodra-Hisui, Slowbro, Banette, Mr. Rime, Mr. Mime, Slowking, Gourgeist-Super, Slurpuff, Polteageist, Ariados, Seviper, Furfrou, Perrserker.
- Besides the 94th's Gengar and 눈파티's Archaludon above, four players' builds gave way, being right at most for the party they came from: the 493rd's Garchomp with Stealth Rock on a Choice Scarf (now Poison Jab), the 1st's Focus Sash Toxapex (its moves now with Sitrus Berry, at 40%), the 120th's Slowking-Galar (Poison Jab and Earthquake without attack; now the ladder's Sludge Bomb, Flamethrower, Ice Beam, Psychic Noise) and the Master-tier Lucario with Iron Defense and Facade. The rest of the builds with `from` were left: pivoting U-turns, support without attack points and Indeedee's Choice Scarf with Encore (38th and 644th) are played that way on purpose.
- Found when all the singles were read once more, after the measurement below: Regirock's Iron Defense beside an attacker's points (now Earthquake), Torterra's Earthquake beside Headlong Rush (now Rock Slide) and Liepard's Attack points with only Foul Play to use (now Defense).
- `misspent` now holds every M-D set of both kinds, in the test, in `build-pokedb-sets.mjs` and in `learn-cpu-sets.mjs`.

Measured with `sets-benchmark.mjs` (against the sets before, only the changed species, 100 ms a turn, 400 games each way):

| Whose sets the computer expects | Singles, new builds' win rate | Doubles, new builds' win rate |
|---|---|---|
| The new builds | 49.1% ± 6.3 | 51.3% ± 7.5 |
| The old sets | 53.8% ± 6.0 | 58.9% ± 7.4 |
| Both together | 51.4% ± 4.8 (424 games) | 55.1% ± 5.5 (316 games) |

Fewer games than asked for, since parties of two Megas or one item twice are refused and so few species often make one. Kept: no weaker in either kind, with doubles leaning ahead but not shown to be. Lowest in singles were Toxapex (42% of 60), Archaludon (43% of 138) and Cobalion (44% of 142); in doubles the few under 40% had 18 games or fewer.

### Top 80 doubles rebuilt (2026-12-25)

User: "상위 80종까지 진행해줘" The doubles builds of the 80 most used species, 199 before, are now 363, whole builds set by hand in the same two files. The other 215 species keep their doubles sets, and singles are unchanged.

- Sources: the Season M-9 doubles usage of 2026-12-19 (item, move, nature and spread rates, each on its own) and, for which parts are brought together, the tournament team sheets of Regulation M-D doubles. According to [Pikalytics](https://www.pikalytics.com/), Reg M-D doubles, read 2026-12-24, one page a species through its pages for AI readers. Each build's item and moves start from a team sheet where one shows them; its weight leans on the item's ladder usage.
- Every move at 30% or more and every item at 10% or more of the ladder appears in some build. Before, 48 of the 59 species with more than one set differed only by item.
- Set by hand: which nature and spread goes with which build, since neither source ties them together, and the spreads of a few builds whose most common one puts nothing in the stat their nature raises or breaks a rule (Archaludon, Annihilape, Volcarona, the Trick Room Armarouge and Indeedee).
- Pikalytics mixes Indeedee with its female and Greninja-Bond with plain Greninja, so those two rest on the ladder's rates alone.
- Two rules were wrong for doubles and were corrected: Wide Guard and Quick Guard beside Protect are another job, not a second Protect, and a Weakness Policy is a boost for Stored Power.
- `tests/sampleSets.test.mjs` now holds the hand-set doubles to what the singles answer to, `misspent` included.

Measured with `sets-benchmark.mjs --kind doubles --ranks 1-80` (against the sets before, only these 80 species, 100 ms a turn, 600 games each way):

| Whose sets the computer expects | New builds' win rate |
|---|---|
| The new builds | 48.6% ± 3.8 |
| The old sets | 53.9% ± 3.8 |
| Both together | 51.2% ± 2.7 (1200 games) |

Kept as equal in strength or a little ahead: no difference is shown across both, and the foes now bring what teams bring. Latios (33% of 78), Salamence (39% of 132) and Flamigo (40% of 42) were the lowest; with 80 species looked at, a few that low are expected by chance.

### Partners in a random party (2026-12-25)

User: "짝 맞춰 뽑기". Some doubles builds have a part that does nothing without a certain partner, and a random party did not look for one: 28% of M-D doubles parties held such a build alone (M-C 28%, M-B 17%). Now `randomTeam` (`engine.mjs`, `pairUp`) brings the partner in.

- What needs a partner: a terrain Seed and Steel Roller (a terrain), Chlorophyll, Swift Swim, Sand Rush, Slush Rush and Surge Surfer (their weather or terrain), Order Up (a Commander) and Commander (Order Up). A Mega's first ability needs nothing, since it changes. A move that is only weaker alone (Weather Ball, Expanding Force) needs nothing either.
- What answers: the ability, the Mega's ability (리자몽나이트Y) or the move that sets it.
- How: a member alone keeps its place, and one of the other five is swapped for a partner from its own tier. The six tiers and the sum of the shares hold as before, and the sets are untouched. Dropping the parties without a partner would have made these builds rare instead.
- Over 1500 parties of each kind, none is left alone in M-D and M-B, and 1 to 2% in M-C (Limits). Such builds come about as often as before (0.37 to 0.42 an M-D party, 0.36 to 0.39 before); 어써러셔 comes twice as often, being what the non-Mega 싸리용 needs too, and the common setters (고릴타, 에써르) more.
- Even draws (`even`, the computer's benchmark and the tier measurement) are as they were, so older results stay comparable.

Measured in M-D doubles, 50 ms a turn, 400 games each, against the same parties that hold no such build:

| Party | Win rate | Such builds brought with their partner |
|---|---|---|
| One alone (before) | 43.3% ± 4.9 | 5 of 300 |
| Partner in it (now) | 45.8% ± 4.9 | 190 of 329 |

No difference in strength is shown; what changes is that the build works as it was made to.

### Limits

- The 2026-12-19 cache of the usage pages is no longer on this computer (`build-pokedb-sets.mjs` looks for it at `DEFAULT_CACHE`), so the sets cannot be regenerated until the pages are read again. The corrections above were made from the census taken from it earlier the same day.
- Season M-9 itself ends on 2027-01-06 and its final-placement articles come after that. The ones used so far are of the Monthly Challenge held inside it. Add the final ones then, in the same form (`from`).
- Not read by any tool, whatever they hold: pokesol.app (its terms, Article 4, forbid automated collection; most of the indexed M-9 articles are there), yakkun.com (its robots file refuses AI crawlers), and one FC2 blog (902nd) the browser could not open. Some builds of the steps above were read from pokesol.app before its terms were; those of the species in the M-9 section are gone, and what is left of them in the other species rests on the statistics as well.
- The database's open files hold species and items only, no moves or points, and Season M-9's is not out while the season runs. Moves and points come from the usage pages and from articles read by hand.
- Its terms forbid excessive consecutive access and access aimed at collecting data in bulk. Fetching all `/pokemon/show` pages again (`build-pokedb-sets.mjs --fetch`) needs the operator's permission first.
- 8 species whose one singles build held a move or an item 도전의 탑 bans (`STREAK_BAN`) got a second build without it on 2026-12-26: Excadrill, Overqwil, Slowbro-Galar, Cryogonal, Glalie (its Mega), Bastiodon, Avalugg-Hisui and Mr. Rime. The items are ones the ladder uses on them; which four moves stand together and the points were chosen by hand, and these builds were not measured on their own. The first build stays the more common one.
- Doubles from the 81st down (215 species) are still one build each, put together part by part. No nature, item or points contradict each other since 2026-12-26, but which moves are played together is not known.
- A Pokémon whose only partners share its tier or its species is drawn without one: 알로라 라이츄 in M-C doubles. Singles parties and `도전의 탑` (singles) do not look for partners.
- The computer brings a set's partner along in 58% of the games where it brings the set. Making it choose the two together was measured on 2026-12-26 and reverted: no difference shown (`BATTLE_COMPUTER.md` Section 5).
