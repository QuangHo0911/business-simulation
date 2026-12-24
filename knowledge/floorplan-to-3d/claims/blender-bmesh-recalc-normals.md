---
id: "blender-bmesh-recalc-normals"
title: "bmesh.ops.recalc_face_normals computes consistent outward right-hand face normals on proce"
object_type: "claim"
status: "active"
statement: "bmesh.ops.recalc_face_normals computes consistent outward right-hand face normals on procedural meshes before export."
claim_type: "FACT"
confidence: "HIGH"
atom_ids: ["a41"]
evidence:
  - atom: "a41"
    run: "floorplan-to-3d-261224"
    source: "docs-blender-org-api-current-bmesh-ops-html"
    evidence_uri: "_evidence/floorplan-to-3d-261224/sources/blender-bmesh-api.txt"
    quote: "Computes an “outside” normal for the specified input faces."
link_types:
  - link_type: "supported-by"
    target_id: "docs-blender-org-api-current-bmesh-ops-html"
---

## Statement

bmesh.ops.recalc_face_normals computes consistent outward right-hand face normals on procedural meshes before export.

## Evidence

Quotes and captures are recorded in the evidence list of the frontmatter, one entry per ledger atom.
