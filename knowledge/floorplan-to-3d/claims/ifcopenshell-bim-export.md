---
id: "ifcopenshell-bim-export"
title: "IfcOpenShell stores all coordinates in declared project units on a Z-up right-handed coord"
object_type: "claim"
status: "active"
statement: "IfcOpenShell stores all coordinates in declared project units on a Z-up right-handed coordinate system (X East, Y North, Z Up), requiring explicit unit initialization and axis conversion when exporting to Y-up web viewers."
claim_type: "FACT"
confidence: "HIGH"
atom_ids: ["a29"]
evidence:
  - atom: "a29"
    run: "floorplan-to-3d-261224"
    source: "docs-ifcopenshell-org-ifcopenshell-python-geometry-creation"
    evidence_uri: "_evidence/floorplan-to-3d-261224/sources/ifcopenshell-geom-creation.txt"
    quote: "All coordinates in IFC are stored using project units. This means that prior to\ncreating Object Placements or Representations you have to define a"
link_types:
  - link_type: "supported-by"
    target_id: "docs-ifcopenshell-org-ifcopenshell-python-geometry-creation"
---

## Statement

IfcOpenShell stores all coordinates in declared project units on a Z-up right-handed coordinate system (X East, Y North, Z Up), requiring explicit unit initialization and axis conversion when exporting to Y-up web viewers.

## Evidence

Quotes and captures are recorded in the evidence list of the frontmatter, one entry per ledger atom.
