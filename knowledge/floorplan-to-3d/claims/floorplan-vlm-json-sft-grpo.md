---
id: "floorplan-vlm-json-sft-grpo"
title: "FloorplanVLM uses a pixels-to-sequence VLM trained with SFT and GRPO to output structured "
object_type: "claim"
status: "active"
statement: "FloorplanVLM uses a pixels-to-sequence VLM trained with SFT and GRPO to output structured JSON capturing global topology including slanted walls and curved arcs."
claim_type: "FACT"
confidence: "HIGH"
atom_ids: ["a16"]
evidence:
  - atom: "a16"
    run: "floorplan-to-3d-261224"
    source: "arxiv-org-abs-2602-06507"
    evidence_uri: "_evidence/floorplan-to-3d-261224/sources/floorplanvlm-2026.txt"
    quote: "This 'pixels-to-sequence' paradigm enables the precise and holistic constraint satisfaction of complex geometries, such as slanted walls and curved arcs."
link_types:
  - link_type: "supported-by"
    target_id: "arxiv-org-abs-2602-06507"
---

## Statement

FloorplanVLM uses a pixels-to-sequence VLM trained with SFT and GRPO to output structured JSON capturing global topology including slanted walls and curved arcs.

## Evidence

Quotes and captures are recorded in the evidence list of the frontmatter, one entry per ledger atom.
