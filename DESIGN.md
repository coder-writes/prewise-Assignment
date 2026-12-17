---
name: RequestFlow
description: A workplace request register.
colors:
  page: "#edf1ee"
  surface: "#fcfdfa"
  surface-tint: "#f3f6f1"
  ink: "#172d2a"
  muted: "#52665e"
  line: "#cdd9d1"
  primary: "#205b50"
  primary-hover: "#16453d"
  nav: "#173a34"
  nav-text: "#ebf3ec"
  draft: "#787f74"
  submitted: "#a86721"
  approved: "#3d7956"
  rejected: "#a94836"
  cancelled: "#606f7c"
  danger: "#a33b2b"
  white: "#ffffff"
  focus: "#c07a2c"
  nav-muted: "#c7d9d0"
  nav-highlight: "#d9e8d1"
  nav-line: "#557a6e"
  nav-hover: "#30564b"
  nav-warm: "#d6af74"
  band: "#e3ebe2"
  line-strong: "#b9cbbd"
  line-soft: "#e1e7de"
  selection: "#e1ede0"
  selection-strong: "#d2e3d3"
  draft-text: "#586353"
  submitted-text: "#925916"
  approved-text: "#286241"
  cancelled-text: "#536472"
  danger-surface: "#faeae4"
  danger-line: "#d7b4a9"
  overlay: "#102e28a6"
  toast-shadow: "#18352b1a"
typography:
  reference: { fontFamily: "IBM Plex Mono, Consolas, monospace", fontSize: "11px" }
  small: { fontSize: "12px" }
  control: { fontSize: "13px" }
  body: { fontFamily: "Chivo Variable, Segoe UI, sans-serif", fontSize: "14px", lineHeight: 1.65 }
  lead: { fontSize: "15px" }
  panel: { fontSize: "16px" }
  section: { fontSize: "18px" }
  title: { fontSize: "24px", fontWeight: 650 }
  metric: { fontSize: "30px" }
  heading-small: { fontSize: "32px" }
  heading: { fontSize: "40px", fontWeight: 650, letterSpacing: "-0.038em", lineHeight: 1.1 }
rounded:
  small: "3px"
  control: "5px"
  dialog: "9px"
  circle: "50%"
spacing:
  tight: "8px"
  control: "12px"
  section: "24px"
  canvas: "40px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
    height: "40px"
  register:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.control}"
  inspector:
    backgroundColor: "{colors.surface-tint}"
---

# Design system

## Overview

Deep green navigation anchors a calm workplace register; status colors always have text labels.

## Layout

The register and sticky inspector share a work area. At 960px and below, details open as a dialog.

## Components

Use the same controls in the inspector and request form. Display request IDs in monospace and actual counts in the status distribution.

## Do's and Don'ts

- **Do** use actual counts, named tokens, and flat surfaces.
- **Don't** add decorative cards or gradients.
