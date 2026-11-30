---
title: "Commit Protocols: A Literature Tour"
description: "Fifty years of commit protocols, from 2PC to object-storage table formats, read as answers to one question: who writes the decision record?"
publishedAt: "2026-12-08"
categories:
  - "Distributed Systems"
  - "Databases"
  - "CambiumDB"
---

_Part 2 of a series on commit, written while building [CambiumDB](https://github.com/EandrewJones/cambiumdb). Part 1: [What Is a Commit, Really?](/blog/what-is-a-commit)_

In [part 1](/blog/what-is-a-commit) I built up a claim from scratch: **every commit is one ordered decision record, and any store with a conditional write can hold it**. This post is the evidence. I went back through the papers and production write-ups that keep coming up, from 1978 to this year, and every one of them fits that frame. They differ in who the authority is, how it survives a crash, and how much it costs to reach the record. None of them gets rid of the record.

![Every protocol in the literature answers one question: who writes the decision record. Grouped by answer, from one coordinator to one owner on a conditional store.](/images/content/commit-07-authority-map.svg)

## One coordinator: two-phase commit (2PC)

Jim Gray's 1978 notes start from the generals paradox: over unreliable messengers, "no fixed length protocol exists" for two parties to agree. So two-phase commit doesn't try to make them agree. It makes **the coordinator's logged decision** the authority ([Gray, 1978](https://jimgray.azurewebsites.net/papers/dbos.pdf)).

The cost is blocking: "The classic Two-Phase Commit protocol blocks if the coordinator fails." In the fault-free case it takes four message delays and three sequential writes to stable storage before anyone learns the outcome ([Gray & Lamport](https://arxiv.org/abs/cs/0408036)).

Two early attempts to improve it:

- **Three-phase commit** (Skeen) adds an extra state so no participant can be one step from both commit and abort. But it assumes "the network never fails" and that timeouts reliably detect crashes. It handles crashed machines, not network partitions ([Skeen](https://www.cs.cornell.edu/courses/cs614/2004sp/papers/Ske81.pdf)).
- **Presumed abort and presumed commit** (R*) agree in advance on what a *missing* record means, so participants can skip writes and forget outcomes sooner ([R*](https://15799.courses.cs.cmu.edu/fall2013/static/papers/p378-mohan.pdf)). That's the "missing means no" idea from part 1, and it carries straight over to object storage, where an absent object is a cheap, unambiguous answer.

## A majority: consensus

Gray and Lamport's **Paxos Commit** runs one Paxos instance per participant's vote across 2F + 1 acceptors, which removes the blocking. Their own conclusion is the most useful line in the whole literature: "Two-Phase Commit and Paxos Commit are essentially the same when F = 0." Same number of stable-storage writes, same message delay in the normal case. **Consensus buys availability. It doesn't buy a cheaper commit** ([Gray & Lamport](https://arxiv.org/abs/cs/0408036)).

Raft makes the commit point concrete: "A log entry is committed once the leader that created the entry has replicated it on a majority of the servers" ([Raft](https://raft.github.io/raft.pdf)). Viewstamped Replication says the same thing with a commit number ([VR Revisited](https://dspace.mit.edu/handle/1721.1/71763)). In all three, a commit is a prefix of an ordered log that one leader extends. That's the ordered-log picture from part 1, with a majority standing in for the single disk.

## Making the record cheaper

Most of the production literature is about shortening the path to the record, not removing it.

- **Group commit** is the oldest trick. DeWitt et al.: "The time to write the log becomes the major bottleneck." Put several transactions' commit records on the same log page, and "a single log I/O is incurred to commit all transactions within the group" ([DeWitt et al.](https://doi.org/10.1145/602259.602261)). Raft batches, Calvin batches into 10 ms epochs, Aurora batches. Everyone batches.
- **Percolator** commits with a single-row compare-and-swap: erasing the primary lock and writing the commit record is the commit point ([Percolator](https://www.usenix.org/legacy/event/osdi10/tech/full_papers/Peng.pdf)). It's the closest classic match to committing with one conditional write.
- **Spanner** runs 2PC over Paxos, fixing 2PC's blocking with a majority, and adds commit wait on TrueTime ([Spanner](https://research.google/pubs/spanner-googles-globally-distributed-database-2/)).
- **Calvin** agrees on the *order* of inputs instead of the outcome, then has every replica execute deterministically ([Calvin](https://cs.yale.edu/homes/thomson/publications/calvin-sigmod12.pdf)). The decision record is the input order.
- **CockroachDB's Parallel Commits** writes a STAGING record whose meaning depends on whether all of the transaction's writes replicated, so many transactions finish in one round of replication instead of two ([CockroachDB](https://doi.org/10.1145/3318464.3386134)).
- **Aurora** declares "THE LOG IS THE DATABASE" and writes to a 4-of-6 quorum. A commit completes once the durable log position passes the transaction's commit position ([Aurora](https://doi.org/10.1145/3035918.3056101)).
- **Aurora DSQL** makes the decision record explicit: an adjudicator checks conflicts and writes to a journal, and "What goes on the Journal isn't requests for transactions, but committed transactions" ([Brooker](https://brooker.co.za/blog/2024/12/05/inside-dsql-writes/)).

DSQL's split, an adjudicator that decides and a journal that only ever holds decisions, is the cleanest version of the idea I found.

## Deciding optimistically

If one authority decides, how does it decide? Most systems built on conditional writes use **optimistic concurrency control**: read, do the work locally, then validate at commit time and abort if something changed (Kung & Robinson). Delta Lake calls its commit protocol exactly that. Iceberg retries a failed commit only after re-checking "the conditions under which they can be applied to a new version" ([Iceberg spec](https://iceberg.apache.org/spec/)).

That re-check matters for anything spanning more than one object. A single conditional write can only say "this one object is unchanged." It can't say "A, B and C are all unchanged." The authority, holding the current state in memory, can check all three and then commit them as one log entry.

## Object storage: one ordered pointer swap

Every table format and engine on object storage commits the same way: one conditional write to one name.

- **Delta Lake** commits by creating `r+1.json` "if no other client has written this object." In 2020 S3 had no atomic put-if-absent, so Databricks ran a separate coordination service, and write rates were limited "to several transactions per second" ([Delta Lake](https://www.vldb.org/pvldb/vol13/p3411-armbrust.pdf)).
- **Iceberg** replaces table metadata "with an atomic swap" by rename or check-and-put ([Iceberg spec](https://iceberg.apache.org/spec/)).
- **SlateDB** writes WAL files into numbered create-only slots, with a writer epoch in the manifest ([SlateDB RFC](https://github.com/slatedb/slatedb/blob/main/rfcs/0001-manifest.md)).
- **turbopuffer** runs a whole queue as one JSON file replaced by compare-and-swap ([turbopuffer](https://turbopuffer.com/blog/object-storage-queue)). **Litestream** builds a lease from conditional writes ([Litestream](https://fly.io/blog/litestream-revamped/)).

S3's guarantee is narrow. With `If-None-Match`, "the first write operation to finish succeeds" and the rest get a 412, one object at a time, with no multi-object atomicity ([AWS](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html)). It's also slow. Chris Douglas measured single-object compare-and-swap at about 15 per second on S3 and roughly 1 per second on GCS, and concluded conditional writes should be "a coarse, batch-oriented coordination primitive" ([Douglas](https://cdouglas.github.io/posts/2026/01/conditional)). Retries are ambiguous too: a retried create that gets a 412 may mean you won the first time ([Alex R](https://alexr17.github.io/notes/the-sharp-edges-of-object-storage-conditional-writes.html)).

So every design that needs throughput ends up in the same place: **one owner batches writes, and commits each batch with one conditional write**.

## Fencing, not locking

If there's one owner, what happens when a second process thinks it's the owner too?

A lease says when an owner may *start* acting ([Gray & Cheriton](https://doi.org/10.1145/74851.74870)). It can't stop an owner that stalled. Martin Kleppmann's point is that a lock holder can be "paused for an extended period of time," so "you simply cannot make any assumptions about timing." The fix is a fencing token the *storage* checks ([Kleppmann](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)).

Object storage gives you that check for free when every commit is conditional. In SlateDB, a writer with an old epoch is a "zombie writer," fenced off when a newer writer claims the next slot. In turbopuffer's queue, two live brokers are harmless because the deposed one "gets a CAS failure." The lease keeps things moving, and the conditional write keeps them correct.

## Disconnected writers: Bayou

The last problem is writers that can't reach anyone. Bayou, from 1995, is the one system in this set built for mostly disconnected replicas. One primary per collection commits updates, because "requiring a majority of these laptops to be in communication" is unrealistic. Other replicas apply writes **tentatively** and roll them back and redo them once the primary fixes the order. Users see tentative results grayed out until they're committed ([Bayou](https://doi.org/10.1145/224056.224070)).

The theory backs this up. Kleppmann and Howard prove a peer-to-peer database can tolerate arbitrary bad actors only if every transaction commutes with respect to the application's invariants ([BEC](https://arxiv.org/abs/2012.00472)). Anything like "this file still has the version I read" doesn't commute, so it needs a single orderer.

## What this means for CambiumDB

Put together, the literature points one way for a store that keeps an append-only log on object storage with one owner per namespace:

- **One owner per namespace decides.** No 2PC or consensus inside a namespace.
- **Commit is a create-only write** of the next numbered log segment. A missing segment means not committed.
- **Batch.** Buffer while a write is in flight, and acknowledge only after the batch lands.
- **The lease is for liveness; the conditional write is the fence.** Resolve an ambiguous 412 by reading back what's there.
- **Validate multi-path preconditions at the owner**, and commit them as one log entry.
- **Edge nodes commit tentatively**, and the hub orders and validates them, as Bayou did.

That's the design CambiumDB is moving to. The next post is about the bug that pushed me here: [S3 If-Match Is Not a Version Check](/blog/s3-if-match-is-not-a-version-check).
