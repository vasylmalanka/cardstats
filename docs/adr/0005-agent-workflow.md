# Agents work unattended between two human gates: `ready` and merge

The owner wants to steer from a phone with the laptop off, and to be asked only about real decisions. So everything is driven from GitHub, and the owner controls what starts and what lands. In between, agents work without permission prompts, which is acceptable because they run on a throwaway machine without production credentials.

Every commit must be green on its own, so the owner can review, revert or bisect in small steps.

GitHub doesn't start workflows for things a workflow itself creates, to prevent loops. The accepted cost is that checks and follow-up runs have to be triggered explicitly.

## Rejected

- **Squash-merge**: it would collapse the atomic commits into one.
- **A metered API key**: the owner's Claude subscription already covers the work.
