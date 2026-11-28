"""Builds the WBS schedule, computes the critical path (CPM) and draws docs/diagrams/gantt.png.
Dates are a proposed schedule starting Monday 30 Nov 2026. Edit TASKS to change it."""
import datetime as dt
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Patch

START = dt.date(2026, 11, 30)
# id, name, duration (working days), predecessors
TASKS = [
    ("1.1", "Verify build against brief and code", 2, []),
    ("1.2", "Interview record and requirements (FR/NFR)", 2, ["1.1"]),
    ("1.3", "Project charter", 3, ["1.2"]),
    ("1.4", "Project plan, WBS, Gantt", 2, ["1.3"]),
    ("2.1", "Use cases, DFD, ERD and data dictionary review", 3, ["1.2"]),
    ("2.2", "Test plan, Playwright run and evidence", 3, ["1.1"]),
    ("2.3", "User manual and technical documentation", 2, ["2.1", "2.2"]),
    ("2.4", "Windows setup docs checked against code", 2, []),
    ("3.1", "Presentation deck rebuild with screenshots and diagrams", 4, ["2.1", "2.2"]),
    ("3.2", "Presentation script and live demo run-through", 2, ["3.1"]),
    ("3.3", "DOCX report (written last)", 4, ["2.3", "3.2", "1.4"]),
    ("3.4", "Final checks, commit and push to GitHub", 1, ["3.3", "2.4"]),
]

def add_days(d, n):
    while n > 0:
        d += dt.timedelta(days=1)
        if d.weekday() < 5:
            n -= 1
    return d

def cpm(tasks):
    dur = {i: d for i, _, d, _ in tasks}
    pred = {i: p for i, _, _, p in tasks}
    es, ef = {}, {}
    def f(i):
        if i in ef:
            return ef[i]
        es[i] = max([f(p) for p in pred[i]], default=0)
        ef[i] = es[i] + dur[i]
        return ef[i]
    for i, *_ in tasks:
        f(i)
    end = max(ef.values())
    ls, lf = {}, {}
    succ = {i: [j for j in pred if i in pred[j]] for i in pred}
    def b(i):
        if i in lf:
            return ls[i]
        lf[i] = min([b(s) for s in succ[i]], default=end)
        ls[i] = lf[i] - dur[i]
        return ls[i]
    for i in pred:
        b(i)
    crit = [i for i in pred if abs(ls[i] - es[i]) < 1e-9]
    return es, ef, ls, lf, end, crit

if __name__ == "__main__":
    es, ef, ls, lf, end, crit = cpm(TASKS)
    rows = []
    for i, name, d, p in TASKS:
        s = add_days(START, es[i]) if es[i] else START
        e = add_days(START, ef[i] - 1) if ef[i] else START
        rows.append((i, name, d, ", ".join(p) or "-", es[i], ef[i], ls[i], lf[i], lf[i] - ef[i], i in crit, s, e))
    with open("/home/user/work/FreetownPOS-4271-main/docs/schedule-table.md", "w") as fh:
        fh.write("| ID | Task | Days | Depends on | Early start | Early finish | Total float | Critical | Proposed dates |\n")
        fh.write("|---|---|---|---|---|---|---|---|---|\n")
        for r in rows:
            fh.write(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]} | {r[5]} | {r[8]} | {'Yes' if r[9] else 'No'} | {r[10]:%d %b} to {r[11]:%d %b} |\n")
    print("project length (working days):", end)
    print("critical path:", " -> ".join(i for i, *_ in TASKS if i in crit))

    fig, ax = plt.subplots(figsize=(11, 5.6), dpi=150)
    for k, (i, name, d, p) in enumerate(TASKS):
        y = len(TASKS) - k
        color = "#B3261E" if i in crit else "#2F6F8F"
        ax.barh(y, d, left=es[i], color=color, height=0.6)
        ax.text(es[i] + d + 0.1, y, f"{i}  {name}", va="center", fontsize=8)
    ax.set_yticks([])
    ax.set_xlabel("Working day (day 1 = 30 Nov 2026)")
    ax.set_xlim(0, end + 14)
    ax.set_title("FreetownPOS project schedule (proposed). Red bars = critical path")
    ax.grid(axis="x", alpha=0.3)
    ax.legend(handles=[Patch(color="#B3261E", label="Critical"), Patch(color="#2F6F8F", label="Not critical")], loc="upper right", fontsize=8)
    fig.tight_layout()
    fig.savefig("/home/user/work/FreetownPOS-4271-main/docs/diagrams/gantt.png")
