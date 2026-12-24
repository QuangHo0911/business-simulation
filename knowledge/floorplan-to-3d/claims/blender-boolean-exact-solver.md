---
id: "blender-boolean-exact-solver"
title: "Blender BooleanModifier offers EXACT (best for coplanar faces) and MANIFOLD (fastest, mani"
object_type: "claim"
status: "active"
statement: "Blender BooleanModifier offers EXACT (best for coplanar faces) and MANIFOLD (fastest, manifold meshes only) solvers for DIFFERENCE cutouts such as doors, windows, and floor openings."
claim_type: "FACT"
confidence: "HIGH"
atom_ids: ["a40"]
evidence:
  - atom: "a40"
    run: "floorplan-to-3d-261224"
    source: "docs-blender-org-api-current-bpy-types-booleanmodifier-html"
    evidence_uri: "_evidence/floorplan-to-3d-261224/sources/blender-boolean-api.txt"
    quote: "Exact – Slower solver with the best results for coplanar faces."
link_types:
  - link_type: "supported-by"
    target_id: "docs-blender-org-api-current-bpy-types-booleanmodifier-html"
---

## Statement

Blender BooleanModifier offers EXACT (best for coplanar faces) and MANIFOLD (fastest, manifold meshes only) solvers for DIFFERENCE cutouts such as doors, windows, and floor openings.

## Evidence

Quotes and captures are recorded in the evidence list of the frontmatter, one entry per ledger atom.
