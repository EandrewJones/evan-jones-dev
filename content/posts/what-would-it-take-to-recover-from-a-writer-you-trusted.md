---
title: "What Would It Take to Recover From a Writer You Trusted?"
description: "Part 1 of Inside CambiumDB: the question behind CambiumDB, why it's built as a log on object storage, the problems that shaped it, and the plan for the series."
publishedAt: "2026-12-26"
image: "/images/content/what-would-it-take-to-recover-from-a-writer-you-trusted-cover.png"
series: "Inside CambiumDB"
seriesPart: 1
categories:
  - "CambiumDB"
  - "Databases"
  - "Distributed Systems"
  - "Learning in Public"
related:
  - "what-to-do-with-discarded-toys"
  - "trusted-writers-poisoned-memory"
---

_Part 1 of Inside CambiumDB, a series on how CambiumDB is built and why._

Say a team of agents shares one memory, and one of them starts writing things that are plausible but wrong. Maybe it was compromised, or maybe it just has bad local state and keeps repeating it. By the time anyone notices, other agents have read those entries and written their own on top of them. Deleting the bad entries doesn't fix that, because what was built on them stays behind, and wiping the store throws away everything good along with the bad. What would it take to pull out the bad writes, and everything that depended on them, and keep the rest?

That's the question that pulled me back to [CambiumDB](https://github.com/EandrewJones/cambiumdb) in [What to Do With Discarded Toys?](/blog/what-to-do-with-discarded-toys), and the research behind it is in [Trusted Writers, Poisoned Memory](/blog/trusted-writers-poisoned-memory). My answer, at least on paper, is to record every write in an ordered log along with what the writer had read when it wrote, so that you can trace a bad entry forward, quarantine everything downstream of it, and replay the clean history around it. None of that recovery is built yet; what exists is the part it all sits on: a log that keeps its order, survives crashes and can't be corrupted by a stale or crashed writer, built on object storage.

This series is about that foundation: how it's built, the problems I ran into building it, and how I worked through each one from first principles. Each part takes one design decision, starts from the problem it solves, shows what the obvious fix gets wrong, and then shows what CambiumDB does instead and which alternatives lost. The posts use database ideas like commit points, fencing and replay in passing; if you want a refresher on any of them, [What Makes Up a Database](/blog/if-i-had-to-teach-databases) is background reading for this series.

## Why does recovery need a log first?

Quarantine-and-replay needs a history to replay, and it needs three things from the store that keeps it: one order that every reader agrees on, a record of each write that never changes once it's written, and some way to stop a writer that has been replaced from slipping more writes into that order. A shared folder of files gives you none of these, and a key-value store that overwrites in place gives you the current values but not how they got there.

So CambiumDB's foundation is a log. Each namespace (think of it as one shared memory) has one owner process at a time. The owner collects operations into batches and writes each batch as a numbered segment: `log/1`, `log/2`, `log/3` and so on. An operation states what it expects to find on one or more paths and either commits atomically or leaves a durable conflict record, and it records what it read, which is the hook the recovery work will hang on. Current state is a replay of the log, and you can load the state as of any earlier point.

## Why object storage?

Purely for cost, and out of curiosity about the sharp corners of building on S3. Storage on S3 Standard costs $0.023 per GB-month, which is cheap, but you trade that saving for more reads and writes, in money and in latency, to guarantee the system's invariants. Every guarantee the log makes costs requests against the bucket, and each one costs money and tens of milliseconds: a conditional put for every commit, LISTs and GETs to find the end of the log after a restart, an epoch record and a fence to take over a namespace, and more puts for the checkpoints that save a restart from replaying the whole log. I found out how much this matters on December 3. The engine's defaults had been tuned for latency, and when I modelled them for cost, the checkpoints alone (rewritten in full and kept forever) came out at about $5,500 a month for one busy namespace on S3 Standard after 30 days. Even the commit path has a floor: at low load each operation is one PUT, $5 per million, while DynamoDB charges $0.625 per million writes, so S3 Standard only breaks even once about eight operations share a segment, or four against DynamoDB's transactional writes ([cost model](https://github.com/EandrewJones/cambiumdb/blob/4735b6d/docs/design/2026-12-03-cost-model.md)).[^prices] That finding is why CambiumDB now ships cost presets and knobs, so whoever deploys it can trade latency for cost knowingly, and a request budget that CI checks on every PR.

The earlier design comparison and measurements are in [Design It Twice](/blog/design-it-twice) and [Measuring a Log on Object Storage](/blog/measuring-a-log-on-object-storage), so I won't repeat them here.

## What is CambiumDB today?

The log engine is built and tested, and it runs on S3 Standard, S3 Express One Zone, SeaweedFS and a local disk. The bucket's create-only put ("write this key only if it doesn't exist yet") is the commit point, so each log slot is written exactly once and whoever creates it wins. A new owner claims a higher epoch number and writes a fence segment at the end of the log, which stops the owner it replaced. A separate compactor writes checkpoints off the commit path, and opt-in retention deletes old history below a floor. The core that makes all these decisions does no I/O at all, which is what lets a deterministic simulator and a model checker drive the real code.

What isn't built: nothing detects a dead owner or hands a namespace over automatically (that's the failover work, with leases), the owner itself is trusted, and the tracing, quarantine and replay that started all this are still research. Every post in this series names the CambiumDB commit it was checked against; this one was checked against [`4735b6d`](https://github.com/EandrewJones/cambiumdb/tree/4735b6d).

## What problems shaped it?

Most of the design came from problems I hit along the way. A few of them, each of which gets its own part:

- **Conditional writes that didn't do what they said.** SeaweedFS 3.97, which I test against, didn't apply its preconditions atomically under concurrency, so I pinned 4.55. Some S3-compatible stores ignore conditional headers altogether, so every backend has to pass a conformance suite before CambiumDB trusts it (the cache service CambiumDB started as refused to start on such a store). And an ETag turned out to identify content, not a write, which I wrote up in [S3 If-Match Is Not a Version Check](/blog/s3-if-match-is-not-a-version-check).
- **A write that lands, with an answer that never arrives.** With 16 clients racing to create the same object, SeaweedFS held 81 of 320 puts open until the client gave up waiting. The client can't tell whether those landed, so CambiumDB reports them as `Ambiguous` and decides what they mean itself. Every round still had exactly one winner.
- **Two owners on one bucket.** Fencing stops a stale owner from corrupting the log, but two live owners can keep fencing each other and neither makes progress. I predicted this "fence chase" from the race measurements and deferred the fix to leases, which haven't landed yet.
- **Requests that cost more than storage.** The December 3 cost finding above turned into presets, knobs and a request budget.
- **Deleting from a log whose safety rests on never rewriting a key.** Once you delete an old slot, a create-only put there can succeed again, so retention needs its own markers and has to keep every fence.
- **Knowing any of it works.** The first mutation-testing run caught 85.5% of deliberately planted bugs in the core, and 100% after triage. On every PR, the model checker visits every reachable state of two owners, a crash and a faulty storage answer (34 million of them at the smallest bounds), and the weekly search with deletes came within a minute of its CI limit (702 million states in 328 minutes) and had to be cut down.

## How does the series work?

Each part follows the same arc: the problem, what the obvious approach gets wrong, what CambiumDB does, the design principle behind it (often from John Ousterhout's [_A Philosophy of Software Design_](https://web.stanford.edu/~ouster/cgi-bin/book.php)), and the alternatives that lost. Code shows up where an interface or a type says something prose can't, and not otherwise.

I compiled the simulator to WebAssembly to teach with. CambiumDB's deterministic simulator is the same code that tests the engine, so the runs in these posts are runs of the real core, not an animation of it, and a run in the browser replays identically from the command line. Here is the smallest interesting one: an owner freezes mid-write, a replacement takes over, and the old owner wakes up still believing it owns the log. (This run uses an earlier build of the engine, the simulator package `wasm-v0.1.0`, so it doesn't show the compactor.)

::widget{name="sim-replay" scenario="zombie-fenced"}

Every step of that run is something the series explains: the epoch, the fence, the ambiguous put, the read-back that tells the old owner it lost.

## What's in the series?

The parts are listed below, with links added as each one publishes. CambiumDB is still moving, so the last two are work that hasn't landed yet.

| Part   | Title                                                    | What it covers                                                            |
| ------ | -------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1      | What Would It Take to Recover From a Writer You Trusted? | This post                                                                 |
| 2      | The storage contract: four requests and `Ambiguous`      | What CambiumDB asks of a bucket, and what it does when the answer is lost |
| 3      | Ops, versions and tombstones                             | Operations with preconditions, conflict records and deletes               |
| 4      | The slot rule and fencing                                | Create-only commits, epochs, and stopping the owner you replaced          |
| 5      | A core with no I/O                                       | The owner as a pure state machine, and recovery by replay                 |
| 6      | Paying for history                                       | Checkpoints, compaction, and deleting history without trusting the clock  |
| 7      | Testing it                                               | The simulator, the model checker, and the fence chase in the real core    |
| Coming | Failover                                                 | Ending the fence chase with leases                                        |
| Coming | Recovery from a bad writer                               | Tracing, quarantine and replay                                            |

## So where does this leave us?

So what would it take to recover from a writer you trusted? Most of the answer, the tracing, quarantine and replay, isn't built yet, but all of it depends on a log whose order and history hold up when a writer crashes, stalls or gets replaced, and that part exists. Part 2 starts at the bottom, with the four requests CambiumDB makes of a bucket and what it does when a put comes back `Ambiguous`.

[^prices]: US list prices as of 2026-12-03, from the cost model's price table: S3 Standard $0.005 per 1,000 PUTs and $0.023 per GB-month; DynamoDB on-demand $0.625 per million 1 KB write units. The checkpoint figure assumes 100 operations per second and a 10 ms batching window, with the pre-compactor defaults.
