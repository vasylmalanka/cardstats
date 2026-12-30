const [issue = "", branch] = process.argv.slice(2);
if (!/^[1-9]\d*$/.test(issue) || !branch) {
  console.error("usage: fallback-pr-body.ts <issue> <branch>");
  process.exit(1);
}

console.log(`Closes #${issue}

## What changes

The work for issue #${issue}. The agent stopped before describing it.

## Architecture

Not described by the agent.

## Decisions

Not described by the agent.

## Merge risk

Unknown. Before merging, comment \`@claude describe this PR\` here.

<details>
<summary>Details for agents</summary>

The workflow opened this PR because the agent pushed \`${branch}\` without one. The branch's commits show what was done.

</details>`);
