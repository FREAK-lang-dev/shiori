# Changelog

## Unreleased

Added 24 `studio_*` tasks for Events, Workflow and Audio, including an itinerary, a runbook and an HTML audio player.

Added 32 `freak_*` tasks adapted from freaklang.dev, including page navigation, a starfield, platform selection and a keyboard-accessible quiz.

Added 32 `section_*` tasks for Portfolio, Journal, Developer and Shop pages. They use Irodori’s optional `collections.css` stylesheet.

## 0.1.0

First release, split out of the Shiori component gallery (shiori.freaklang.dev).

- 81 Kamishibai drawing tasks: controls (button, field, tick_box, slider, choice, radios, stepper, memo, suggest, multi_select, label_input), status (badge, avatar, spinner, progress, meter_bar, metric, timeline, skeleton, status_light), overlays (dialog, pop_button, toast, drawer, tooltip, commands), navigation (link_to, crumb, navigation, dropdown, pagination, tabs) and layout and showpiece helpers (card, layout_start, frame_start, ring_gauge, split_bar, ticket_stub, stamp and more) and 16 motion blocks (motion_orbit, motion_radar, motion_shine, motion_heart, motion_flip, motion_envelope and more).
- Interactions use native browser features (popover, dialog commands, radio groups, details); the only script is Kamishibai's own client.
- Styled by the `irodori` package (`km-*` classes). The motion blocks use the `mx-*` classes in Shiori's motion.css.
