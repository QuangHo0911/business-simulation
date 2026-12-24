---
id: "ifc4-storey-elevation-datum"
title: "IFC4 defines each floor's vertical datum via IfcBuildingStorey.Elevation relative to IfcBu"
object_type: "claim"
status: "active"
statement: "IFC4 defines each floor's vertical datum via IfcBuildingStorey.Elevation relative to IfcBuilding.ElevationOfRefHeight, separating GrossHeight (slab top to slab top) from NetHeight (clear height)."
claim_type: "FACT"
confidence: "HIGH"
atom_ids: ["a27"]
evidence:
  - atom: "a27"
    run: "floorplan-to-3d-261224"
    source: "standards-buildingsmart-org-ifc-release-ifc4-add2-tc1-html"
    evidence_uri: "_evidence/floorplan-to-3d-261224/sources/ifc4-buildingstorey.txt"
    quote: "elevation of storey provided by: IfcBuildingStorey.Elevation as a local height value relative to IfcBuilding.ElevationOfRefHeight, it is usually the top of construction slab"
link_types:
  - link_type: "supported-by"
    target_id: "standards-buildingsmart-org-ifc-release-ifc4-add2-tc1-html"
---

## Statement

IFC4 defines each floor's vertical datum via IfcBuildingStorey.Elevation relative to IfcBuilding.ElevationOfRefHeight, separating GrossHeight (slab top to slab top) from NetHeight (clear height).

## Evidence

Quotes and captures are recorded in the evidence list of the frontmatter, one entry per ledger atom.
