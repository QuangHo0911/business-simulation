---
id: "vlm-drawing-literacy-contradiction"
title: "General-purpose VLMs' poor symbol-counting literacy (0.40-0.55) contradicts assuming raw V"
object_type: "claim"
status: "active"
statement: "General-purpose VLMs' poor symbol-counting literacy (0.40-0.55) contradicts assuming raw VLM inference alone solves architectural drawing understanding without specialized training or guarded deterministic tools."
claim_type: "CONTRADICTION"
confidence: "HIGH"
atom_ids: ["a34"]
evidence:
  - atom: "a34"
    run: "floorplan-to-3d-261224"
    source: "arxiv-org-abs-2601-04819"
    evidence_uri: "_evidence/floorplan-to-3d-261224/sources/aecv-bench-2026.txt"
    quote: "These results suggest that current systems function well as document assistants but lack robust drawing literacy, motivating domain-specific representations and tool-augmented, human-in-the-loop workflows for an efficient AEC automation."
link_types:
  - link_type: "supported-by"
    target_id: "arxiv-org-abs-2601-04819"
  - link_type: "contradicts"
    target_id: "floorplan-vlm-json-sft-grpo"
resolution: "Both stand within their scope: FloorplanVLM achieves 92.52% external-wall IoU only after task-specific SFT+GRPO training on 2M floorplans, whereas AECV-Bench evaluates general-purpose VLMs zero/few-shot and finds 0.40-0.55 symbol-counting accuracy. Production pipelines must use specialized vectorizers or guarded deterministic geometry with human-in-the-loop verification rather than raw general VLM inference."
---

## Statement

General-purpose VLMs' poor symbol-counting literacy (0.40-0.55) contradicts assuming raw VLM inference alone solves architectural drawing understanding without specialized training or guarded deterministic tools.

## Evidence

Quotes and captures are recorded in the evidence list of the frontmatter, one entry per ledger atom.
