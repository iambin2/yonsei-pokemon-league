---
name: YPL League Almanac
description: "The official record of the Yonsei Pokémon League, set like a well-made almanac in deep navy: quiet type, generous space, large numbers, Pokémon as the only pictures, and one live accent."
---

# YPL League Almanac

**리그 연감: 리그가 매 시즌 펴내는 공식 기록집.**

This file says what the site should feel like and why. It is a direction, not a list of measures. The built site is the reference for how it looks today, and `src/styles/tokens.css` holds the values. When a better answer to the same intent exists, take it: change the token or the shared part, and the whole site moves with it.

## What it is

The league's own record, read on a phone between matches. It should feel like a finely set yearbook that is also alive on event day: calm, exact, confident, unmistakably YPL. People admire how a page is set, not how much it holds. The home, the league's cover, is the site at its best; a new screen should be able to stand beside it.

## Principles

1. **One thing leads.** Every screen has one reason to be opened. Make that the first thing the eye meets, and let everything else step back.
2. **Reduce, then refine.** When something feels busy or awkward, take away before adding. What stays is finished to the last joint.
3. **Emphasis is contrast in scale and light.** Size, weight, brightness and space do the work. Colour is rare, so it means something when it appears.
4. **Type and space, not boxes.** Things belong together because of where they stand. A line, a tone or a container is used when it makes the page clearer, never by default.
5. **Pictures earn their place.** The Pokémon are the league's colour. Show them large where a Pokémon, a party or a champion is the subject; leave them out where words are the subject.
6. **Everything is connected.** What stays between two states stays in sight, what changes leaves and arrives around it, and going back mirrors going in. Nothing jumps, blinks or empties the page.
7. **Facts, not decoration.** Every number, name and picture is real. Where there is nothing to say, say so in one line or leave it quiet.
8. **Made by people, for this league.** If a section, a sentence or an effect could sit on any other site unchanged, it is not finished.
9. **One family.** The same role looks and behaves the same everywhere, on public pages, in the admin, on sheets and in the battle. A fault in one is a fault in all of them.

## What holds it together

- **Navy.** One hue carries the site: near black as the dark page, the words themselves in light. Sheets, dialogs and menus are the page's own colour inside a hairline. Amber says something is live now. The types bring their own colours.
- **YPL's marks** (`public/brand/`) are used as drawn.
- **Large thin numbers** are the site's voice; quiet, sturdy Korean type is its body.
- **Dark first, light equal, high contrast real.** All three are designed, none is a filter over another.

Everything else (proportion, layout, form, composition, the character of a scene) is open to judgement.

## Colour and light

Components read the semantic tokens in `tokens.css`, so every theme follows. A new colour starts there with a meaning, in every theme.

## Type and reading

A few sizes far apart are clearer than many close together. Words are easy to read at arm's length on a phone, Korean breaks between words, and a long text is set for reading: a comfortable line, open leading, a visible structure.

## Controls

A person sees at once what can be pressed, what is chosen, what is waiting and what cannot be used, and why. The main action is unmistakable. What is used often is large and near the thumb; what is rare is quiet; what destroys is never one slip away. What can be undone acts at once and offers the way back.

## Motion

Motion explains: where something came from, what changed, what answers the finger. It is quick for what happens often and takes its time only for a real moment (a title won, a winner decided, the way into a battle). It starts from where things stand and never makes anyone wait. Under reduced motion the meaning stays and the travel goes.

## Battle

The battle and 도전의 탑 are games inside the almanac. The stage is a court on the page's own ground with the Pokémon on it, and nothing else, so what a move does has the whole stage to itself. Four things decide:

- **The Pokémon and the state of play always read,** whatever the effect. What a move does looks like that move in 포켓몬 챔피언스.
- **What a turn is decided on is always in sight, large, and nothing else is.** Who stands there with its types and HP in figures; a move's type, category, power, PP, how it lands and what it is sure to take; who can come in, their HP and how the foe's shown attack lands on them. Subtraction takes the frames, the scenery and what is asked for less often (accuracy, ability, item, the log: a hold or a tap away, never beside the stage), never these. What can be pressed stands on a ground of its own, so it is told from what is only read. ×1 says nothing. A field is told by the ground and the air: rain wets the court, snow and sand lie on it, grass grows, a room closes round it, strong enough to be named at a glance, always behind the Pokémon and fading into the page at its edges; a hazard lies where it waits, whole, its layers countable; a transformation is the one Pokémon with everything else gone; the view leans and never cuts.
- **The court never goes away.** Lobby, team preview, battle, result and rematch are one place seen in turn.
- **The player is never lost.** What to do next, what a thing does and how long is left are where the hand and eye already are, on a phone, a phone on its side and a desktop.

## Voice and tone

Plain, polite 합니다체 that says the fact and then what to do. Buttons and labels are nouns; one act has one name. An error says what did not happen and the way on. A sentence that repeats what the screen shows goes. No exclamation marks, emoji, em dashes, middle dots or sales words; official names are written in full (포켓몬 챔피언스, 포켓몬 센터 연세점). English and Japanese are written for their readers and use their games' own words.

## What must not break

These protect people, not taste. `tests/designLaw.test.mjs` checks what a machine can.

- Text reads at AA in both themes and at 7 to 1 in high contrast, and never under 12px. Meaning never rests on colour alone.
- A finger has 44px; a keyboard reaches everything and shows where it is; reduced motion and the reader's text size are respected.
- Moving things move by transform and opacity, so a phone keeps its frames.
- A visual change never changes data or removes a working function.
- Every word goes through `t()` in three languages.

## How to judge

Look at it in use, on a phone and a desktop, in dark and light. Ask: does the eye land on the right thing? Is there anything left to take away? Does it flow from where I came? Would I know it was YPL with the logo covered? If the answer is yes to all four, it is right, whatever its numbers are.

Comments in the code may name chapters of the longer law this file replaced on 2026-12-27 (`git show 20f54e4:DESIGN.md`, and `docs/design/` in the same commit). They explain how a thing came to be. They do not bind what it becomes.
