---
id: "gltf2-spec-vertex-meters"
title: "In glTF 2.0, mesh vertex positions after applying global node transforms are guaranteed to"
object_type: "claim"
status: "active"
statement: "In glTF 2.0, mesh vertex positions after applying global node transforms are guaranteed to be in meters, enabling automated bounding-box audits against floor plans."
claim_type: "FACT"
confidence: "HIGH"
atom_ids: ["a44"]
evidence:
  - atom: "a44"
    run: "floorplan-to-3d-261224"
    source: "registry-khronos-org-gltf-specs-2-0-gltf-2-0-html"
    evidence_uri: "_evidence/floorplan-to-3d-261224/sources/khronos-gltf2-spec.txt"
    quote: "After applying the node’s global transform, mesh vertex position values are meters."
link_types:
  - link_type: "supported-by"
    target_id: "registry-khronos-org-gltf-specs-2-0-gltf-2-0-html"
---

## Statement

In glTF 2.0, mesh vertex positions after applying global node transforms are guaranteed to be in meters, enabling automated bounding-box audits against floor plans.

## Evidence

Quotes and captures are recorded in the evidence list of the frontmatter, one entry per ledger atom.
