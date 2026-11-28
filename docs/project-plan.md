# Project Plan and Schedule: FreetownPOS

The plan is a proposed schedule from Monday 30 November 2026. The dates are working-day estimates and must be checked against the real submission deadline.

## 1. Work breakdown structure (WBS)

| WBS | Work package | Owner |
|---|---|---|
| 1 | Analysis and charter | Team lead, analyst |
| 1.1 | Verify build against brief and code | Analyst |
| 1.2 | Interview record and requirements (FR/NFR) | Analyst |
| 1.3 | Project charter | Team lead |
| 1.4 | Project plan, WBS, Gantt | Team lead |
| 2 | Design, testing and technical documentation | Developer, tester |
| 2.1 | Use cases, DFD, ERD and data dictionary review | Analyst |
| 2.2 | Test plan, Playwright run and evidence | Tester |
| 2.3 | User manual and technical documentation | Developer |
| 2.4 | Windows setup docs checked against code | Developer |
| 3 | Presentation and report | Team lead, all |
| 3.1 | Presentation deck rebuild with screenshots and diagrams | Designer |
| 3.2 | Presentation script and live demo run-through | Presenter |
| 3.3 | DOCX report (written last) | Team lead |
| 3.4 | Final checks, commit and push to GitHub | Developer |

## 2. Dependencies and critical path

The schedule is computed with the critical path method (CPM) in `docs/tools/gantt.py`. Earliest start and finish, total float and the critical flag come from that script.

Critical path (length 18 working days): **1.1 → 1.2 → 2.1 → 3.1 → 3.2 → 3.3 → 3.4**

Any delay on the critical path moves the submission date. Tasks 1.3, 1.4, 2.2, 2.3 and 2.4 have float and can slip without moving the end date, within the float shown.

## 3. Schedule table

| ID | Task | Days | Depends on | Early start | Early finish | Total float | Critical | Proposed dates |
|---|---|---|---|---|---|---|---|---|
| 1.1 | Verify build against brief and code | 2 | - | 0 | 2 | 0 | Yes | 30 Nov to 01 Dec |
| 1.2 | Interview record and requirements (FR/NFR) | 2 | 1.1 | 2 | 4 | 0 | Yes | 02 Dec to 03 Dec |
| 1.3 | Project charter | 3 | 1.2 | 4 | 7 | 4 | No | 04 Dec to 08 Dec |
| 1.4 | Project plan, WBS, Gantt | 2 | 1.3 | 7 | 9 | 4 | No | 09 Dec to 10 Dec |
| 2.1 | Use cases, DFD, ERD and data dictionary review | 3 | 1.2 | 4 | 7 | 0 | Yes | 04 Dec to 08 Dec |
| 2.2 | Test plan, Playwright run and evidence | 3 | 1.1 | 2 | 5 | 2 | No | 02 Dec to 04 Dec |
| 2.3 | User manual and technical documentation | 2 | 2.1, 2.2 | 7 | 9 | 4 | No | 09 Dec to 10 Dec |
| 2.4 | Windows setup docs checked against code | 2 | - | 0 | 2 | 15 | No | 30 Nov to 01 Dec |
| 3.1 | Presentation deck rebuild with screenshots and diagrams | 4 | 2.1, 2.2 | 7 | 11 | 0 | Yes | 09 Dec to 14 Dec |
| 3.2 | Presentation script and live demo run-through | 2 | 3.1 | 11 | 13 | 0 | Yes | 15 Dec to 16 Dec |
| 3.3 | DOCX report (written last) | 4 | 2.3, 3.2, 1.4 | 13 | 17 | 0 | Yes | 17 Dec to 22 Dec |
| 3.4 | Final checks, commit and push to GitHub | 1 | 3.3, 2.4 | 17 | 18 | 0 | Yes | 23 Dec to 23 Dec |

## 4. Gantt chart

![Gantt chart](diagrams/gantt.png)

Red bars are the critical path. Blue bars have float.

## 5. Risks to the schedule

See section 6 of `charter.md`. The main schedule risks are R1 (interview basis), R4 (claims not matching code) and R5 (DOCX late). The DOCX depends on 2.3, 3.2 and 1.4, so those must finish first.

## 6. Change control

A change to the WBS or dates is written in this file with the reason and the date. The critical path is recomputed after each change by running `python3 docs/tools/gantt.py`.
