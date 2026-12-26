---
title: "How Do You Get Back to the Truth After a Crash?"
description: "Part 7 of What Makes Up a Database: what recovery redoes, what it undoes, where it starts, and why every step has to be safe to repeat."
publishedAt: "2026-12-24"
series: "What Makes Up a Database"
seriesPart: 7
image: "/images/content/how-do-you-get-back-to-the-truth-after-a-crash-cover.png"
categories:
  - "Databases"
  - "Distributed Systems"
---

_Part 7 of [What Makes Up a Database](/blog/if-i-had-to-teach-databases), a series on the elements nearly every database has._

## What does the database find when it comes back up?

[Part 6](/blog/who-wins-when-writes-collide) ended at 9:05 on Saturday morning, with buyer D's committed 9 a.m. booking still sitting in memory and buyer C's uncommitted 11 a.m. booking already written to disk, when the booking service's database lost power. Here's what its log holds when the machine comes back up, with the numbers on the left as LSNs, the log positions from [Part 4](/blog/in-what-order-did-things-happen):

```
41  checkpoint begins
42  seller's agent blocks Saturday 1 p.m. for an inspection
43  agent's change commits
44  checkpoint ends (redo from 41)
45  buyer D books Saturday 9 a.m.
46  buyer D commits
47  buyer C books Saturday 11 a.m.
    -- power out, 9:05 --
```

The pages and the log disagree, and in both directions. If the database trusts its pages, D loses a tour the app already confirmed, and if it replays every record in the log, C gets an 11 a.m. tour that never committed. This is the crash [Part 1](/blog/if-i-had-to-teach-databases) promised, where "some changes made it to disk, some didn't, and one might be half-written," and [Part 3](/blog/how-do-bytes-survive-a-crash), Part 4 and Part 6 have handed us most of the tools for it.

So how do you get back to the truth after a crash? First you have to say what "the truth" is. Theo Haerder and Andreas Reuter gave a definition in their 1983 survey ["Principles of Transaction-Oriented Database Recovery"](https://cs-people.bu.edu/mathan/reading-groups/papers-classics/recovery.pdf): "a database is consistent if and only if it contains the results of successful transactions."[^acid] (They call it a "transaction consistent" state, which is the target of recovery rather than the C in ACID.) For the booking service, that means D has the 9 a.m. slot and the 11 a.m. slot is open.

Recovery gets there in up to two moves: it **redoes** the committed changes the pages missed, and it **undoes** the uncommitted changes the pages caught. It starts from the last checkpoint, so it never reads more of the log than the checkpoint left behind, and it makes every step safe to repeat, because the power can go out during recovery too. Which of the two moves a database needs depends on two choices it made long before the crash: whether it lets uncommitted changes reach disk, and whether it waits for committed changes to reach disk before it says "done." This post starts with those two choices, then follows recovery through redo, undo and a second crash, and ends on how often to checkpoint.

## Why would a database write a change it hasn't committed?

Because memory runs out. A database keeps the pages it's working on in memory (its buffer pool, which Part 1 left off the syllabus), and when it needs room for another page, it writes a changed one back to disk. If that page holds an unfinished booking, the database either writes it anyway or keeps it in memory until the transaction ends.

Haerder and Reuter named that choice, and a second one about commit. A database that writes the page anyway follows what they call STEAL: "Modified pages may be written and/or propagated at any time." One that keeps it follows ¬STEAL: "Modified pages are kept in buffer at least until the end of the transaction (EOT)." Under FORCE, "All modified pages are written and propagated during EOT processing," so commit doesn't finish until the table pages are on disk. Under ¬FORCE, "No propagation is triggered during EOT processing," and only the log has to be on disk.

Each choice decides one of recovery's two moves: a database that steals may find uncommitted changes on disk and needs undo, and one that doesn't force may find committed changes missing and needs redo.

The combination that needs both, steal and no-force, is the one ARIES picks, and Postgres's WAL rule implies it steals too: before writing out a dirty page, its README says, "it must ensure that xlog has been flushed to disk at least up to the page's LSN," which is also how record 47 reached disk ahead of C's page. No-force is Part 4's argument: flushing one sequential log record is much cheaper than flushing every page a transaction touched. Steal is harder to give up than it looks. C. Mohan and his colleagues at IBM, in the 1992 paper that describes the ARIES recovery method ([_ACM TODS_ 17(1)](https://cs.stanford.edu/people/chrismre/cs345/rl/aries.pdf)), point out that under no-steal "a page may never get written to nonvolatile storage if the page always contains uncommitted updates." A busy page, like the one holding the Saturday slots for a popular house, almost always has somebody's booking in flight, so a no-steal database might never get to write it out.

The other corners exist too, and SQLite happens to live in two of them. Its rollback journal (Part 3) is steal and force: SQLite writes the changed pages into the database file before the commit and flushes them, and the commit is deleting the journal. Nothing committed is ever missing from the file, so recovery never redoes anything; it only undoes. SQLite's WAL mode is no-steal and no-force: as [Part 4](/blog/in-what-order-did-things-happen) showed, it appends changes to the WAL and leaves the database file alone until a checkpoint, so an unfinished transaction never reaches the database file and there's nothing to undo. After a crash it only has to work out which changes in the WAL count, and per its [file format](https://www.sqlite.org/fileformat2.html) docs, "Transactions commit when a frame is written that contains a commit marker."

|                                                 | **Force** (commit waits for the pages) | **No-force** (commit waits only for the log)                              |
| ----------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------- |
| **No-steal** (uncommitted pages stay in memory) | nothing to redo or undo                | redo only: SQLite in WAL mode                                             |
| **Steal** (uncommitted pages can reach disk)    | undo only: SQLite's rollback journal   | redo and undo: ARIES (Postgres does redo only, and MVCC hides the losers) |

## Where does replay start, and how does it know what to skip?

Redo starts where Part 4 left off, at the checkpoint. Postgres's [WAL internals](https://www.postgresql.org/docs/current/wal-internals.html) page describes the start of recovery in one sentence: "the server first reads pg_control and then the checkpoint record; then it performs the REDO operation by scanning forward from the WAL location indicated in the checkpoint record." pg_control is a small file that records where the last checkpoint is, so here it points to record 44.

Record 44, in turn, points back to record 41, because a checkpoint isn't instant. Postgres spreads its page writes across most of the interval until the next checkpoint (`checkpoint_completion_target` defaults to 0.9, or 90% of it), and new changes keep arriving while it writes, so all a checkpoint can promise is that everything from before it _started_ is on disk. Recovery "looks at the latest checkpoint record to determine the point in the WAL (known as the redo record) from which it should start the REDO operation. Any changes made to data files before that point are guaranteed to be already on disk" ([WAL configuration](https://www.postgresql.org/docs/current/wal-configuration.html)). ARIES calls this kind a fuzzy checkpoint: some of the changes after record 41 made it to disk and some didn't.

Replay starts at record 41, and for each record it asks the page whether it already has that change. Postgres stamps each data page with `pd_lsn`, which marks the "WAL record for last change to this page" ([page layout](https://www.postgresql.org/docs/current/storage-page-layout.html)), and its source code's [transaction README](https://github.com/postgres/postgres/blob/master/src/backend/access/transam/README) gives the rule: "During WAL replay, we can check the LSN of a page to detect whether the change recorded by the current log entry is already applied (it has been, if the page LSN is >= the log entry's WAL location)." ARIES says the same thing from the other side: "A log record's update is redone if the affected page's page-LSN is less than the log record's LSN."

Walk the booking log through it. Record 42, the agent's inspection, changed the page holding 1 p.m., and the database happened to write that page out after record 42, so the page on disk is stamped 42. Replay sees the page is already as new as the record and skips it. Record 45, D's booking, changed the page holding 9 a.m., but that page never left memory; the copy on disk is stamped with something from before the checkpoint, older than 45, so replay applies D's booking. Record 47, C's booking, changed the page holding 11 a.m., and that page _was_ written out, stamped 47, so replay skips it too. Replay applies a record only to a page that hasn't seen it yet.

![The booking log from record 41 to 47, with redo starting at the checkpoint record 41 and comparing each record with its page's LSN: records 42 and 47 are skipped, and D's booking at 45 is redone. The 11 a.m. page still holds C's uncommitted booking after redo, which is left for undo.](/images/content/databases-07-recovery.svg)

That's the general rule. Postgres, with full-page writes on, adds a shortcut that also handles Part 3's torn pages: the first change to each page after a checkpoint carries a full copy of the page, and replay restores that copy outright instead of trusting whatever is on disk (the [WAL settings](https://www.postgresql.org/docs/current/runtime-config-wal.html) docs: "Because WAL replay always starts from a checkpoint, it is sufficient to do this during the first change of each page after a checkpoint"). The `pd_lsn` comparison does the work for every later change to the same page.

After redo, D has the 9 a.m. tour back, but the 11 a.m. page still holds C's booking, and ARIES wants it that way. Its redo pass "repeats history" for every transaction, "(i.e., even the missing updates of the so-called loser transactions are redone)," so had C's page never reached disk, ARIES would have put C's booking back on it anyway. That sounds backwards until you see what it buys: after redo the pages look exactly as they did at 9:05, and undo can treat C like any other transaction that didn't finish.

## How do you take back a change that never committed?

In ARIES, undo is the second pass. Once redo has rebuilt 9:05, "all loser transactions' updates are rolled back, in reverse chronological order, in a single sweep of the log." C is a loser (its transaction has no commit record), so ARIES reads C's booking back out of the log and sets the 11 a.m. slot to open again. That only works because a steal database logs the old value as well as the new one; without it, there'd be no way to take back a page it let out early.

SQLite's rollback journal makes undo the whole of recovery. A journal left behind is "hot," and per [Atomic Commit in SQLite](https://www.sqlite.org/atomiccommit.html), "A hot journal only exists when an earlier process was in the middle of committing a transaction when it crashed or lost power." SQLite copies the original pages from the journal back into the database file, truncates the file to its old size and deletes the journal, and then "the database is back in the state that it would have been if the aborted transaction had never started."

Postgres can skip undo, and the reason is MVCC, which Part 6 covered as concurrency control. In Postgres, an update or a booking writes a new version of the row instead of overwriting the old one, and whether anyone can see that version depends on the status of the transaction that wrote it. The README again: "pg_xact records the commit status for each transaction," which "can be in progress, committed, aborted," or one more state that doesn't matter here. After the crash, C's transaction has no commit record, so Postgres treats it as aborted. It doesn't even bother to flush abort records, "since the presumption after a crash would be that the transaction aborted anyway." Nothing has to reverse C's booking, because no reader will ever count it: C's row version stays on the 11 a.m. page, invisible, until Postgres removes it as a dead row version, either by [vacuum](https://www.postgresql.org/docs/current/routine-vacuuming.html) or by pruning the page along the way.

Postgres has worked this way since its first storage design. Michael Stonebraker's 1987 paper ["The Design of the POSTGRES Storage System"](https://www.vldb.org/conf/1987/P289.PDF) set out to avoid crash recovery code altogether, since such code "is hard to debug, hard to write and must be error free." In his design "no data is ever overwritten," and commit puts the changed pages in stable storage along with the log, so there's "no code to run at recovery time." Postgres kept forcing pages at every commit until version 7.1 in 2001, when, per the [release notes](https://www.postgresql.org/docs/release/7.1.0/), "With WAL, only one log file must be flushed to disk, greatly improving performance." The log brought redo with it, since committed changes could now be missing from the pages, but the no-overwrite design still spares Postgres the undo pass. It pays for that in dead row versions for vacuum to clean up.

## What if the power goes out during recovery?

The power can go out during recovery too, so every step has to be safe to run twice.

Redo is safe to repeat because of the page stamps. If the power goes out halfway through replay, a page that replay fixed and wrote out is now stamped 45, and the next attempt skips it the way it skipped C's page; a page it hadn't written out is still old on disk, and the next attempt applies record 45 to it again. Postgres doesn't move its starting point until a checkpoint has completed and pg_control says so, so the second attempt starts from the same record 41.

Undo is harder, because undoing a change is itself a change to a page, and a crash in the middle of undo could leave it half done. ARIES logs each undo as a compensation log record, or CLR, and these are "never undone," so they can only be redone. Because ARIES chains the records it writes during a rollback to the ones it wrote going forward, "a bounded amount of logging is ensured during rollbacks even in the face of repeated failures during restart." A second crash halfway through undoing C's booking doesn't undo the undo; recovery picks up where the CLRs say it stopped.

SQLite deletes the journal only "After all information in the rollback journal has been played back into the database file (and flushed to disk in case we encounter yet another power failure)." The docs don't say what happens if the power goes before that, but the procedure answers it: the journal is still there and still hot, so the next open copies the same original pages back again, and copying a page's old contents over it a second time leaves it just as the first time did.

None of the three gives recovery failure rules of its own. It writes pages and log records under the same log-first rule as everything else, so a crash during recovery is just one more crash.

## How often should you checkpoint?

The checkpoint decides how much log recovery has to read, and Haerder and Reuter explain why it has to exist at all. Without one, the log that redo has to process grows with the time between crashes, so "the higher the availability of the system, the more costly recovery will become." A checkpoint has "the effect of defining and limiting the amount of REDO recovery required after a crash."

Postgres's defaults, from Part 4, are a checkpoint every five minutes or every 1 GB of log, whichever comes first. Checkpointing more often makes recovery shorter: it "allows faster after-crash recovery, since less work will need to be redone. However, one must balance this against the increased cost of flushing dirty data pages more often." With full-page writes on, more checkpoints also mean more full page images in the log, "partially negating the goal of using a smaller interval, and in any case causing more disk I/O."

For the booking service, that means weighing how long it can be down after a crash against how much I/O it spends on checkpoints while it's up. If the booking service went down, buyers would notice right away, much as riders would if a ride-hailing app's reservations and matching went down, because people plan their day around it. For many buyers a tour is less time-sensitive than a ride, but for a non-trivial share of them, the ones in the middle of booking or close to their tour, getting the service back quickly is essential. Reliability is critical here, so restore has to be fast, and losing any user's booking isn't acceptable. That's why I'd pay the extra checkpoint I/O to keep recovery short, and why I wouldn't win that I/O back by giving up commit durability either: tour bookings still wait for their log flush, as they did with `synchronous_commit` in Part 3.

## So where does this leave us?

So how do you get back to the truth after a crash? The truth is every committed change and no uncommitted one, and the log knows which is which. Recovery starts at the last checkpoint, redoes what the pages missed, undoes what never committed (or, in Postgres, leaves it invisible) and makes every step safe to run twice. Whether a database needs redo, undo or both depends on what it let reach disk before commit and what it waited for at commit.

Recovery doesn't have to wait for a crash, though. A Postgres standby is a second server that replays the primary's log as it arrives; the [docs](https://www.postgresql.org/docs/current/warm-standby.html) say it "operates in continuous recovery mode," and Postgres's [glossary](https://www.postgresql.org/docs/current/glossary.html) names one process for both jobs, the startup process, which "replays WAL during crash recovery and in a physical replica." If the machine is gone for good, getting the booking service back quickly means having another machine ready with the log already on it, and that's [Part 8](/blog/what-changes-with-more-than-one-machine): what changes with more than one machine?

[^acid]: The same paper named ACID: "These four properties, atomicity, consistency, isolation, and durability (ACID), describe the major highlights of the transaction paradigm".
