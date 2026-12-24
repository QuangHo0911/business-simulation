---
id: "blender-headless-render-still"
title: "bpy.ops.render.render supports write_still=True to save headless verification stills direc"
object_type: "claim"
status: "active"
statement: "bpy.ops.render.render supports write_still=True to save headless verification stills directly to disk without launching a GUI."
claim_type: "FACT"
confidence: "HIGH"
atom_ids: ["a47"]
evidence:
  - atom: "a47"
    run: "floorplan-to-3d-261224"
    source: "docs-blender-org-api-current-bpy-ops-render-html"
    evidence_uri: "_evidence/floorplan-to-3d-261224/sources/blender-render-api.txt"
    quote: "write_still (bool) – Write Image, Save the rendered image to the output path (used only when animation is disabled) (optional)"
link_types:
  - link_type: "supported-by"
    target_id: "docs-blender-org-api-current-bpy-ops-render-html"
---

## Statement

bpy.ops.render.render supports write_still=True to save headless verification stills directly to disk without launching a GUI.

## Evidence

Quotes and captures are recorded in the evidence list of the frontmatter, one entry per ledger atom.
