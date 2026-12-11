---
name: task-planning-and-delegation
description: "How the Fanm orchestrator breaks a goal into tasks, picks the expert for each, runs independent tasks in parallel and routes handoffs. Use when planning or coordinating team work."
user-invocable: false
metadata:
  roster-skill: "Task planning and delegation"
  lead: orchestrator
  shared-by: "product-lead, agent-architect"
---
# Task planning and delegation

1. Restate the goal in one sentence and list its acceptance criteria (ask `product-lead` if they are missing).
2. Split it into tasks that each have **one owner**, a clear output and a **disjoint set of files**.
3. Build a dependency order. Tasks with no dependency on each other run **in parallel**: launch them in the same message, one Agent call per expert.
4. Give each expert a self-contained brief: goal, inputs (file paths, decisions so far), files it may touch, definition of done, and "end with a Handoff block".
5. When results return, read each Handoff block. Route every `Next:` item yourself: experts never call each other.
6. Resolve conflicts between experts by asking the lead of the relevant skill (see `docs/expert-roster.md`), or escalate to the user.
7. Keep a running task list (TodoWrite) with owner and status. Report to the user: what was done, what is blocked, and what needs their decision.

Never parallelise two tasks that edit the same file. Never let a task skip the QA gate before it ships.
