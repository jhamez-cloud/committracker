---
name: CommitTracker
description: A dark slate scoreboard for a two-player GitHub challenge.
colors:
  primary: "#7edcf6"
  primary-foreground: "#0d202a"
  player-a: "#7edcf6"
  player-b: "#ffac98"
  gold: "#f6cd82"
  success: "#8be0b6"
  destructive: "#ff9e91"
  background: "#101720"
  foreground: "#eef5fb"
  card: "#17222f"
  popover: "#1b2838"
  muted: "#1d2a38"
  muted-foreground: "#a4b4c7"
  accent: "#24384a"
  input: "#33475b"
  border: "#2b3b4d"
typography:
  headline:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.1111
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.5556
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4286
  label:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.3333
  countdown:
    fontFamily: "Geist Mono, monospace"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1
rounded:
  lg: "0.75rem"
  xl: "1.05rem"
  4xl: "1.95rem"
  button-small: "min(0.6rem, 12px)"
  nav: "0.7rem"
  nav-link: "0.45rem"
  calendar-day: "0.55rem"
  calendar-count: "0.35rem"
  full: "calc(infinity * 1px)"
spacing:
  step: "0.25rem"
  compact: "0.625rem"
  panel: "1rem"
  card-wide: "1.5rem"
  page-gutter: "clamp(1rem, 2.7vw, 3.25rem)"
components:
  button-outline:
    backgroundColor: "color-mix(in oklab, #33475b 30%, transparent)"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "0 0.625rem"
    height: "2rem"
  button-secondary:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.button-small}"
    padding: "0 0.625rem"
    height: "1.75rem"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.foreground}"
    rounded: "{rounded.button-small}"
    padding: "0 0.625rem"
    height: "1.75rem"
  button-link:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    rounded: "{rounded.button-small}"
    padding: "0"
    height: "1.75rem"
  select-trigger:
    backgroundColor: "color-mix(in oklab, #33475b 30%, transparent)"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "0.5rem 0.5rem 0.5rem 0.625rem"
    height: "2rem"
  page-navigation:
    backgroundColor: "#0f1721"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.nav}"
    padding: "0.25rem"
  page-navigation-active:
    backgroundColor: "#213446"
    textColor: "{colors.foreground}"
    rounded: "{rounded.nav-link}"
    padding: "0.52rem 0.82rem"
  badge-met:
    backgroundColor: "color-mix(in oklab, #8be0b6 15%, transparent)"
    textColor: "{colors.success}"
    typography: "{typography.label}"
    rounded: "{rounded.4xl}"
    padding: "0.125rem 0.5rem"
    height: "1.25rem"
  calendar-day:
    backgroundColor: "#1c2a39"
    textColor: "{colors.foreground}"
    rounded: "{rounded.calendar-day}"
    padding: "0.5rem"
  calendar-day-selected:
    backgroundColor: "#21364a"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.xl}"
    padding: "{spacing.panel}"
  activity-detail:
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "0.875rem"
  award-medal:
    rounded: "{rounded.full}"
    size: "4rem"
---

# CommitTracker design system

## Overview

**Creative north star**

A dark slate scoreboard

Compact controls and a clear type hierarchy keep scores and dates easy to scan. Ice blue and coral connect each player’s activity across the calendar, charts, and details.

The light tunnel spans the shared page width. A foil panel highlights the selected period, and circular medals give Awards its own recognizable form.

**Key characteristics**

- Player colors stay consistent across screens.
- One-pixel borders separate slate surfaces and data rows.
- Tabular figures keep changing counts aligned.
- The backdrop and interactive data respect reduced motion.

## Colors

### Primary

Ice blue marks focus, active navigation icons, and inline actions. The same hue identifies Player A in paired displays.

### Secondary

Coral identifies Player B in labels, calendar halves, progress rings, and charts. Pair both player colors with names or a legend.

### Tertiary

Amber marks wins and earned award details. Mint marks goals met. Destructive coral marks missed goals in status labels. Use words or icons alongside status colors.

### Neutral

Page slate holds lighter slate panels, with a brighter surface for menus and selected items. Pale foreground text carries values and headings. Use the muted foreground for secondary labels, units, and timestamps. Use the border token for rules and panel outlines.

## Typography

Geist serves headings, labels, and body text. Geist Mono serves clocks and compact goal totals. Use tabular numerals on comparisons, calendar counts, and time readouts.

Route headings are semibold (30–36 px). Section headings are semibold (16–18 px). Body and supporting labels are generally 14 px and 12 px, respectively. On the scoreboard, point totals scale from 24 px on phones to 36 px at 640 px.

## Layout

The full-width shell uses a fluid horizontal gutter (16–52 px). Most panel insets follow the 4 px spacing scale. Use 16 px for compact panels and 24 px for roomier headers and columns.

Below 640 px, the header links move to their own row. The comparison band keeps the players side by side and moves the standings summary underneath. The calendar retains seven columns, narrows its gaps, and puts the selected activity detail first within the stacked detail area. Awards uses one column below 540 px and two above it.

The calendar and detail area sit side by side at 1020 px. In Month view, the activity panel fills the remaining column and meets the calendar's bottom edge. Stats heatmaps use two columns at 768 px, and the main Stats comparison and chart panels sit side by side at equal heights from 1024 px. At that same width, award groups expand to three or four columns.

## Elevation & Depth

Slate fills and one-pixel outlines establish the everyday hierarchy. Floating Select menus add a modest shadow. The score band shifts from a cooler slate tint on the left to a warm tint on the right.

The light tunnel rests over a full-width CSS glow and fades into the page background. The animated layer runs from 880 px when the viewer allows motion. In the selected detail panel, the gradient and border frame a low-opacity foil layer. Keep the content legible on the gradient alone.

## Shapes

Simple rounded rectangles hold data. Standard panels use a 1.05 rem radius and controls use 0.75 rem. Calendar days use tighter 0.55 rem corners with two 0.35 rem count tiles. Use pill badges for compact states, and concentric circles for progress rings and the 64 px medal faces.

## Components

- **Navigation** places the current page on a lighter slate fill with an ice-blue icon. Each link retains its text label.
- **Buttons** use an input-toned outline for refresh and paging. Selected views use a filled secondary control, and adjacent choices use the ghost variant. Inline actions underline on hover. Preserve the visible cyan keyboard focus treatment.
- **Selects** use a tinted outlined trigger with a chevron. The popover highlights the focused option and adds a checkmark for the current value.
- **Badges** place a short status label inside a compact pill. Goal progress uses a mint Met badge.
- **Calendar days** put the date above two consistently ordered count tiles. The selected day gets a cyan border, and the winning count gets a stronger fill and border. The Month legend uses an outlined tile below 1120 px. From 1120 px it shares a trophy marker with the winning count. Timeline uses the trophy at every width. Use a quieter fill for future dates and a dash for unavailable counts.
- **Activity detail** keeps each player’s figures in its own inset panel. HoloCard layers a subtle foil effect over the shared gradient for populated periods.
- **Countdowns** hold the day, week, and challenge clocks in one row. Their counter digits roll in place on value changes at a 0.24 s duration setting and respect reduced-motion preferences.
- **Stats** pairs player bars for weekly and monthly comparisons. GitHub handles wrap in the comparison table headers, with avatars from 1280 px. Heatmaps label all seven weekday rows and align each month name with its first visible week. Heatmap cells increase the tint with contribution count, hatch days with unavailable data, and use dashed borders for future days.
- **Award cards** pair a circular relief-style medal with the achievement name and criteria. Player rows show the earned or locked state in text. Repeat earns display an amber multiplier beside the player. Earned medals use category tones. Locked medals use neutral slate. Continuous Streaks have a dedicated section with restrained bronze, silver, and gold medal accents in tier order.

The unlocked-awards panel displays the supplied trophy illustration from 640 px. [Illustration provenance](PRODUCT.md#evidence-on-hand)

The Awards page keeps its category groups aligned with the shared card grid: one column below 540 px, two from 540 px, and up to four at desktop widths. The three Continuous Streaks cards use the existing responsive breakpoints and card treatment.
