---
id: "blender-boolean-solver-pitfall"
title: "Choosing the wrong Blender Boolean solver breaks architectural cutouts: FLOAT does not sup"
object_type: "claim"
status: "active"
statement: "Choosing the wrong Blender Boolean solver breaks architectural cutouts: FLOAT does not support overlapping geometry and MANIFOLD works only on manifold meshes."
claim_type: "FAILURE_MODE"
confidence: "HIGH"
atom_ids: ["a48"]
evidence:
  - atom: "a48"
    run: "floorplan-to-3d-261224"
    source: "docs-blender-org-api-current-bpy-types-booleanmodifier-html"
    evidence_uri: "_evidence/floorplan-to-3d-261224/sources/blender-boolean-api.txt"
    quote: "Manifold – Fastest solver that works only on manifold meshes but gives better results."
link_types:
  - link_type: "supported-by"
    target_id: "docs-blender-org-api-current-bpy-types-booleanmodifier-html"
---

## Statement

Choosing the wrong Blender Boolean solver breaks architectural cutouts: FLOAT does not support overlapping geometry and MANIFOLD works only on manifold meshes.

## Evidence

Quotes and captures are recorded in the evidence list of the frontmatter, one entry per ledger atom.
