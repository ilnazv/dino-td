# 9. Each win unlocks two upgrades for different towers

Date: 2026-12-27. Status: accepted. Replaces a part of [decision 8](0008-unlocking-upgrades.md).

## Context

A win unlocked one branch of one tower, with both its upgrades. So a new level brought something new for one tower only, and a
player who did not like that tower got nothing. The strong second upgrades were there as early as the first ones.

## Decision

- A win unlocks one upgrade for each of two different towers. The next level teaches both.
- First upgrades come first. A second upgrade never comes before the first one of its branch.
- A locked second upgrade is shown in the upgrade tree, with the level to win. A branch whose first upgrade is locked is not shown.
- The rest of decision 8 stays: the first level has only basic towers, and each branch has jobs at which it beats them.

## Consequences

- There are 18 upgrades and nine wins in the jungle, so all are unlocked on Spiral. A new upgrade needs a place in this order.
- Each level needs dinos for two upgrades, and neither may solve it alone.
- What is unlocked follows from the levels won, so players who come back may miss an upgrade they had, until they win on.
