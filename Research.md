# LLM-readable geometry languages and automated CAD — research landscape

Initial survey, 2026-12-04. Existing README explicitly pivots from image-to-playable-game toward a graphics language and compiler for LLM-driven CAD and 3D printing. Prioritize editable geometry and measurable manufacturing intent over photorealistic output.

## 1. Research, working implementations and knowledge ecosystems

| Source | What to investigate |
|---|---|
| [CadQuery](https://github.com/CadQuery/cadquery) | Parametric solid-model scripting. |
| [build123d](https://github.com/gumyr/build123d) | Python constructive CAD on OCCT. |
| [OpenSCAD](https://openscad.org/) | Declarative constructive solid geometry. |
| [Zoo KCL](https://github.com/KittyCAD/modeling-app) | Editable CAD language and modeling interface. |
| [Text-to-CadQuery](https://arxiv.org/abs/2505.06507) | Direct language-to-executable-CAD research. |
| [CAD-Recode](https://github.com/filapro/cad-recode) | Recover CAD code from point clouds. |
| [Text2CAD](https://github.com/SadilKhan/Text2CAD) | Text-conditioned parametric CAD generation. |
| [Open CASCADE](https://dev.opencascade.org/) | Boundary representation, booleans and geometric kernels. |
| [FreeCAD](https://github.com/FreeCAD/FreeCAD) | Parametric CAD and constraints. |

These are research entry points, not claims that every implementation has been inspected or reproduced. Pin versions and read primary sources before relying on specific results.

## 2. Investigation possibility landscape

| Territory | Generative question |
|---|---|
| Language | What is the smallest representation that lets an LLM express a bracket, inspect it, then move one hole without rebuilding everything? |
| References | Why can changing a fillet invalidate a later operation that refers to an apparently unchanged face? |
| Inverse design | Can a photograph or point cloud be recovered as an editable feature history rather than just a mesh? |
| Constraints | Could a model retain the intent that two holes must align with an existing motor when the plate dimensions change? |
| Validation | How can a program detect a visually convincing but unprintable or mechanically incompatible generated part? |
| Compiler | When is a custom geometry IR useful over giving an LLM direct access to CadQuery or KCL? |
| Assemblies | Can a robot's components be generated and revised together while preserving joint clearances? |

## 3. First discriminating experiment

Use existing CadQuery or build123d to generate a dimensioned mounting bracket from a functional contract. Perform three parameter changes and verify solid validity, hole spacing, clearances and export. Compare direct code generation with a minimal structured representation before inventing a language.

## 4. How to extend this research

Start from existing functioning implementations and concrete phenomena. Follow [Operational2](https://github.com/JadanPoll/FKEN.REA_CaseStudies/blob/main/Operational2.md), [Operational2B](https://github.com/JadanPoll/FKEN.REA_CaseStudies/blob/main/Operational2B.md) and [Operation2Bminor](https://github.com/JadanPoll/FKEN.REA_CaseStudies/blob/main/Operation2Bminor.md). Record evidence, assumptions, failed alternatives and reproducible artifacts. Questions should be recognizable as belonging to this project, non-obvious and curiosity-generating; do not turn the survey into a generic topic inventory. No experiments have been executed as part of this initial survey.
