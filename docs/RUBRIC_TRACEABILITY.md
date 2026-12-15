# CSCI 5609 Fall 2026 — VERIFIED official Canvas grading criteria

Source: authorized enrollment, Canvas course 579493, accessed October 7, 2026. Instructor pages are authoritative. This private-repo matrix paraphrases the requirements; do not reproduce copyrighted course handouts publicly.

## Group and course

The [Final Project Introduction](https://canvas.umn.edu/courses/579493/pages/about-final-project) expects approximately **3–4 people**. Registered Canvas group **Brushing & Linking** (593571) contains **five** members: Kun Chen, Yiming Chen, Kaiyi Guo, QinYang Tan, Lu Tianlin. We found NO written additional points or workload multiplier specifically for five people; clarify unusual group expectations with instructor, not conjecture.

Course grades: assignments 35%; FP milestones 50%; studio participation 15%. Final project should be hybrid author-guided narrative plus interactive reader-driven exploration, with a public, polished demo.

## Milestones and exact rubric

| Assignment | Deadline, local Minnesota time | Points | Official scoring and acceptance |
|---|---|---:|---|
| [FP1](https://canvas.umn.edu/courses/579493/assignments/5590015) | **Oct 12, 2026, 11:59 AM CDT** | 10 | Dataset source, format, types, size and quality **1**; **three research questions** and **at least three analyses each** **3**; **three multivariate findings (3+ attributes)** with visual evidence **3**; alternate sketches plus design rationale **2**; peer feedback questions **1**. **Deliver a 7–10 minute PDF slide presentation**, NOT just a long report. Present Oct 12 or 14; order randomized. Canvas group submission. |
| [FP2](https://canvas.umn.edu/courses/579493/assignments/5590016) | **Nov 16, 2026, 11:59 AM CST** | 12 | Title/key question/team members **1**; three multivariate findings with visuals **3**, alternatives and why chosen **3**; narrative flow/context **2**, layout/animation/interactions **2**; feedback questions **1**. PDF submission. |
| [FP3 Beta](https://canvas.umn.edu/courses/579493/assignments/5590018) | **Dec 2, 2026, 11:59 AM CST** | 10 | Fully implemented interactive analysis **3**; working scrollytelling **3**; compelling section titles, narrative messages and annotations **2**; **public GitHub Pages URL** **2**. Static build alone does not earn the public URL points. |
| [FP3 Peer Review](https://canvas.umn.edu/courses/579493/assignments/5590017) | **Dec 6, 2026, 11:59 PM CST** | 3 | Project strengths **1**, constructive improvement critique **1**, concrete suggestions **1**; rubric reduces credit for reviewing fewer than three teams. |
| [FP4 Final](https://canvas.umn.edu/courses/579493/assignments/5590019) | **Dec 20, 2026, 11:59 PM CST** | 20 (+3 optional bonus) | Illustrated **PDF report >1,500 words** and correct format **2**; report analysis **2**, communication **2**, reflection **3**; project demo design **4**, presentation delivery **3**, implementation/interaction **3**, acknowledgment **1**. Optional bonuses: 3D visualization **1**, 3D interaction **1**, data encoding **1**. |
| [Member Evaluations](https://canvas.umn.edu/courses/579493/assignments/5590020) | **Dec 20, 2026, 11:59 PM CST** | 1 | Separate member evaluation, no rubric detail attached. |

Canvas showed FP1 **unsubmitted** on October 7. Deadlines derived from Canvas UTC due_at fields with daylight savings accounted for.

## Immediate FP1 gaps

- Existing 13-page FP1 proposal is useful research evidence but NOT the required **7–10 minute slideshow**. Build the PDF slides, rehearse and submit through the Canvas group assignment.
- Explicitly show data model: source, examples, nominal event/neighborhood, ordinal day, temporal time, quantitative counts, location geometry, missingness and 68 unmatched map points.
- Show three questions with **three analyses each**. Three visual findings must involve at least three attributes; do not substitute a citywide Day 1–3 bar chart as a stand-alone multivariate analysis.
- Present **drawn alternative visualization concepts** (e.g. raw dots vs neighborhood choropleth, animated day map vs common-scale small multiples, count vs 100% stacked composition) and explain the selected choices.
- Ask concrete feedback questions. Five real members should be ready to explain any code/analytic finding.
- **No Canvas submission has been performed by this assistant.**

## FP3/FP4 product readiness · October 2026 snapshot

For the December implementation see [the release overview](../README.md) and [current team roles](TEAM_CONTRIBUTIONS.md).

The project already includes official City ArcGIS neighborhood aggregates, Svelte/D3 linked maps, event comparison, disclosed hotspot top-K metric and browser tests. Gaps: empirically tested narrative comprehension, prominent annotated insights, documented sketches and design rationale, **live public GitHub Pages demo** (Oct 8 release; live URL independently checked), final illustrated reflection report and rehearsal. Screenshots/tests do not replace an actual user study.

The instructor's FP4 design lecture favors legible text and legends, annotation and key takeaways, concrete examples next to overviews, invitations to interaction, consistent layout, and a small-scale usability evaluation (e.g. think-aloud/interviews/questionnaire).

## Required course toolchain and integrity

[Using Coding Agents](https://canvas.umn.edu/courses/579493/pages/using-coding-agents): submitted implementation is expected to use **Svelte + the course-issued Codex key**, with automatically logged Codex prompts/responses/edits/timestamps. Agent implementation is permitted from A2 onward; A0–A1 restrictions differ. External AI tools can support exploration but **material contributions must be disclosed truthfully**, including extensive ChatGPT/GitHub work already on this repository. Never fabricate logged course Codex sessions. Design rationale, sketches, critiques, peer reviews and reflections must reflect actual human judgment. Any team member may be quizzed on any part of the work. Research consent is voluntary and distinct from mandatory course logging.

See [AI disclosure](AI_DISCLOSURE.md) and [team contribution register](TEAM_CONTRIBUTIONS.md). **No instructor-specific five-person grading penalty** was found in the reviewed written materials.
