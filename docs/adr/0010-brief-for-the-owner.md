# A brief for the owner, the details for agents

The owner decides from a phone what to start and what to merge. When agents report everything they did, the few things that matter for that decision get lost, and reading becomes tiring. Agents have the opposite need: a later one continues better with the evidence and the small decisions at hand.

So everything written for the owner starts with a short brief, and the details stay available but out of sight. Failures, risks and skipped checks are never hidden, because a brief that hides them misleads.

The format of PR descriptions is checked, for the reason in ADR-0009. Chat replies and questions can't be checked the same way, so they rely on a written rule.

The accepted costs are that a check can judge the shape of a brief but not whether it is clear, and that the owner may miss a detail an agent wrongly thought unimportant.

## Rejected

- **Details only in commit messages**: evidence and decisions about the whole change have no natural commit to live in.
- **Leaving the details out**: later agents would have to work them out again.
