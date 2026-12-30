# Corrections become checks

Agents forget written rules, and each new one makes the others easier to miss. They can't skip a failing check. So when the owner corrects an agent, or a bug reaches production, the fix includes a check that stops the same mistake from happening again. Written rules are kept for what needs judgment.

A check's error message is written for the agent that will read it: it says how to fix the cause.

Existing code is fixed together with the new check, because agents copy what they see, exceptions included.

The accepted costs are more checking code to maintain, and sometimes a rule stricter than one case needs.

## Rejected

- **Adding more prose to the agents' instructions**: it relies on the agent remembering it.
- **Blocking PRs that change the checks**: adding a check would be blocked too. Such PRs are marked for the owner instead.
