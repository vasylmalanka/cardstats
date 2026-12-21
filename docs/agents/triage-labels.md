# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker.

| Label in mattpocock/skills | Label in our tracker | Meaning                                                              |
| -------------------------- | -------------------- | -------------------------------------------------------------------- |
| `needs-triage`             | `idea`               | Raw idea; the owner hasn't evaluated it. Nothing runs automatically. |
| `needs-info`               | `needs-decision`     | An agent is blocked on a decision only the owner can make.           |
| `ready-for-agent`          | `ready`              | Fully specified. **Adding this label starts the Claude Action.**     |
| `ready-for-human`          | `ready-for-human`    | Requires the owner (e.g. needs their browser or credentials).        |
| `wontfix`                  | `wontfix`            | Will not be actioned.                                                |

Category labels: `bug`, `enhancement`.

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

**Only the owner applies `ready`**, with one exception: the post-deploy smoke test files `bug` + `ready` issues automatically. Skills that would normally publish tickets as `ready-for-agent` (e.g. `to-tickets`) publish them as `idea` instead, unless the owner says otherwise.
