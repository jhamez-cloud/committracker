# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Developers who use GitHub and want to take part in a daily commit challenge.

## Product Purpose

CommitTracker turns GitHub commit activity into daily challenge scores so developers can see how they did each day.

## Operating Context

The two players follow a shared challenge on the scoreboard, compare activity in Stats, and check earned achievements in Awards. GitHub supplies activity through the contribution calendar API. Its counts include eligible GitHub activity such as pull requests and issues.

## Capabilities and Constraints

The configured challenge runs from December 6, 2026 through December 31, 2027, inclusive. Days reset at 00:00 UTC. The live rules, including the minimum contribution goal, daily cap, and goal and win points, are defined in [config/challenge.ts](config/challenge.ts). Standings use points, longest streak, and capped contribution totals in that order. A missed day with zero contributions creates a separate recovery goal of twice the previous positive day's count.

## Brand Commitments

The product name is CommitTracker. The logo is provisional.

## Evidence on Hand

- [Crossed-swords wordmark](<public/CommitTracker Crossed Swords Logo.png>)
- [Swords of Valor wordmark](<public/CommitTracker_ Swords of Valor.png>)
- Trophy illustration supplied in the workspace for Awards. The PNG carries this origin in its metadata. [Trophy illustration](public/award-images/concept-of-achievement-with-trophy-and-medal.png)

## Product Principles

- Make each score understandable in terms of the GitHub activity it reflects.
- Make it easy to see which challenge day a score belongs to.
- Preserve established design conventions, architecture, shared UI components, and core challenge logic as the product evolves.
