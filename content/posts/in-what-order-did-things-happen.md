---
title: "In What Order Did Things Happen?"
description: "Part 4 of What Makes Up a Database: what a log is, why its order beats the clock, why it's written first, and what keeping one costs."
publishedAt: "2026-12-18"
series: "What Makes Up a Database"
seriesPart: 4
image: "/images/content/in-what-order-did-things-happen-cover.png"
categories:
  - "Databases"
  - "Distributed Systems"
---

_Part 4 of [What Makes Up a Database](/blog/if-i-had-to-teach-databases), a series on the elements nearly every database has._

## What is a log?

[Part 3](/blog/how-do-bytes-survive-a-crash) ended on a pattern. Before SQLite and Postgres touch the real data, they both write something somewhere else, flush it, and only then make the change. Now suppose the booking service keeps nothing but those records: no table of who has which tour, just every change, appended to the end of one file. By Saturday morning the file for one house holds three records:

```
1  buyer A books Saturday 10 a.m.
2  buyer A cancels Saturday 10 a.m.
3  buyer B books Saturday 10 a.m.
```

Who has the 10 a.m. tour? Read the file from the top and the answer is buyer B. That file is a log. Jay Kreps, in a [2013 post](http://web.archive.org/web/20240105095933/https://engineering.linkedin.com/distributed-systems/log-what-every-software-engineer-should-know-about-real-time-datas-unifying) at LinkedIn, defines it as "an append-only, totally-ordered sequence of records ordered by time." (Aside: this isn't the log you grep when something breaks. Kreps calls that "application logging," and "a degenerative form of the log concept I am describing.") Each record gets a position when it's appended, and the position never changes. Postgres calls its log the write-ahead log, or WAL, and its position an LSN, "a byte offset into the WAL, increasing monotonically with each new record" ([WAL internals](https://www.postgresql.org/docs/current/wal-internals.html)), and Kafka calls it an offset, which came up in [Part 2](/blog/what-can-you-store-and-ask-for).

Once the file holds changes instead of the current state, the order of the records is what they mean. Replaying a log just applies each record in turn, so if the same three records come back as 1, 3, 2, buyer B takes the slot and then buyer A's cancellation clears it. The slot ends up empty, and the app offers buyer B's tour to someone else. Nothing in the records themselves was wrong; only their order changed. You might reach for timestamps to settle it, but two taps can land in the same millisecond.

So in what order did things happen, and who decides? The log decides. A record's position in the log, not the clock, is when it happened. A database appends every change to one log, in one order, and writes it there before it changes anything else. Everything else in the database then agrees on that order. The database builds its tables and indexes from the log, a commit is a record reaching it, and a reader's view of the data is a position in it; recovery and replicas replay it. The price is that the order covers only what's in one log, and the log keeps growing until you cut it, and cutting it throws away history. The rest of this post takes those pieces one at a time.

## Why does the order matter so much?

The idea that makes a log worth keeping is older than most of the databases that use one. Fred Schneider wrote it down in a 1990 tutorial on replicated services ([_ACM Computing Surveys_ 22(4)](https://www.cs.cornell.edu/fbs/publications/SMSurvey.pdf)): provided each replica on a working processor "starts in the same initial state and executes the same requests in the same order, then each will do the same thing and produce the same output." Kreps calls the same idea the State Machine Replication Principle: "If two identical, deterministic processes begin in the same state and get the same inputs in the same order, they will produce the same output and end in the same state."

For the booking service, that means the current state of every tour (who has which slot right now) is a function of the log, the same way Part 2 worked out a listing's current price from its history. Anything that starts from nothing and reads the same records in the same order ends up with the same answer, whether it's the tables the database keeps for fast reads, a copy on another machine, or the database itself replaying its log after a crash. Change the order and the answer changes with it, which is what happened to buyer B.

So why not order the records by the time they happened? Because "the time they happened" is harder to pin down than it sounds, especially once there's more than one machine. Kreps points out that a log's order "is decoupled from any particular physical clock," and he means it as a feature. Leslie Lamport made the deeper point in 1978, in ["Time, Clocks, and the Ordering of Events in a Distributed System"](https://lamport.azurewebsites.net/pubs/time-clocks.pdf) (_Communications of the ACM_ 21(7)): "In a distributed system, it is sometimes impossible to say that one of two events occurred first." Clocks drift, and two machines can each believe their own reading. A log sidesteps the argument. Records go on the end one at a time, and the order of the records is the order of events.

That tells you who decides: whatever appends to the log. In a single database, every change goes through one log, one record at a time, and the position each record gets is its place in history. What the log doesn't decide is who should win. If buyers A and B tap "book" on the same open slot at the same moment, the log doesn't know which of them should get it. Deciding that is concurrency control, and it's [Part 6](/blog/who-wins-when-writes-collide). What the log does is write down the decision once it's made, in a position everyone agrees on, so nobody can later replay it the other way round.

## Why write the log first?

Postgres states the rule in one sentence ([Write-Ahead Logging](https://www.postgresql.org/docs/current/wal-intro.html)): "changes to data files (where tables and indexes reside) must be written only after those changes have been logged, that is, after WAL records describing the changes have been flushed to permanent storage." That's where the name write-ahead log comes from. Once the log record is on disk, the table pages can follow whenever it's convenient, because "in the event of a crash we will be able to recover the database using the log."

Writing everything twice sounds like it should cost more, but it's faster. The docs explain why: "The WAL file is written sequentially, and so the cost of syncing the WAL is much less than the cost of flushing the data pages." A booking that changes a table and two of its indexes touches pages scattered across several files, but its log record is one write on the end of one file. And when lots of small transactions arrive at once, "one fsync of the WAL file may suffice to commit many transactions," which is the group commit from Part 3.

Commit itself becomes a record in the log. SQLite makes this easy to see because it offers both designs. Part 3 covered its rollback journal, which saves a copy of the old pages, writes the changes into the database file and commits by deleting the journal. In [WAL mode](https://www.sqlite.org/wal.html), "The WAL approach inverts this. The original content is preserved in the database file and the changes are appended into a separate WAL file. A COMMIT occurs when a special record indicating a commit is appended to the WAL." SQLite doesn't touch the database file at commit at all, which, as its docs point out, "allows readers to continue operating from the original unaltered database while changes are simultaneously being committed into the WAL."

Follow that through and the tables start to look like the secondary copy. Pat Helland put it in the line people quote most from his CIDR 2015 paper, ["Immutability Changes Everything"](http://cidrdb.org/cidr2015/Papers/CIDR15_Paper16.pdf): "The truth is the log. The database is a cache of a subset of the log." (Note the "subset of": the subset is "the latest value of each record and index value from the log.") Kreps calls each table or index "is a projection of this history into some useful data structure." So the tables aren't the truth with a log kept on the side for safety. The log is the truth, and the tables are a copy of the latest part of it, kept because reading the latest part is what most queries want.

## What can you do with a position?

If a position in the log is a moment in time, then a single number is enough to name a moment, and databases use that number for readers, replicas and restores. Take one Saturday morning at the booking service.

A buyer opens the calendar for home 7731 just as someone else books a slot. When a read starts in SQLite's WAL mode, it "first remembers the location of the last valid commit record in the WAL," which SQLite calls the "end mark," and it ignores anything appended after that. So the buyer's read "only sees the database content as it existed at a single point in time," even while the booking service keeps appending.

Meanwhile a copy of the database on a second machine (a replica, or a standby in Postgres's terms) follows the log, and one number sums it up. Kreps: "you can describe each replica by a single number, the timestamp for the maximum log entry it has processed." Postgres does this with LSNs: two of them "can be compared to calculate the volume of WAL data that separates them, so they are used to measure the progress of replication and recovery."

And when something goes wrong, you can go back to a number. Postgres can "install a prior physical backup of the database, and replay the WAL just as far as the desired time." If someone deletes every tour on the calendar at 9:14 on Saturday morning, you restore last night's backup and replay the log up to 9:13.

![One log of tour bookings for a house on Saturday morning, records 1 to 7 in the order they were appended: A books 10 a.m., A cancels 10 a.m., B books 10 a.m., C books 11 a.m., D books 9 a.m., C cancels 11 a.m., and at 9:14 every tour is deleted by mistake. New records are appended on the right. Each thing the database needs is a position in the log: a checkpoint after record 3, so older records can go; a replica that has applied up to record 4; a reader whose end mark is record 5 and sees nothing after it; and a restore point after record 6, so replaying a backup up to there undoes the 9:14 mistake.](/images/content/databases-04-log-positions.svg)

## Where does the order stop?

One log in one order means every write goes through one place, one at a time. On one machine that's usually fine, but it means the order has an edge: it covers what's in the log and nothing else. Kafka makes the edge explicit. A topic is split into partitions, each partition is its own log, and [Kafka's docs](https://kafka.apache.org/intro) promise that "Events with the same event key (e.g., a customer or vehicle ID) are written to the same partition, and Kafka guarantees that any consumer of a given topic-partition will always read that partition's events in exactly the same order as they were written."

Say the home-search app keys its events by home. Every booking, cancellation and price drop for home 7731 lands in one partition and is read back in order, so buyer B's tour is safe. But nothing says whether a change to home 7731 came before or after a change to home 1042, and if a feature needs that ("show me every price drop across the city, in the order they happened"), the partitions can't tell you. [Older Kafka docs](http://web.archive.org/web/20200101172223/https://kafka.apache.org/intro) are blunter: "Kafka only provides a total order over records within a partition, not between different partitions in a topic." If you need one order over everything, you can have one partition, "though this will mean only one consumer process per consumer group" (that is, one reader doing all the work). You get one order, or you get to spread the work, not both.

It gets harder once the log lives on more than one machine, because now the machines have to agree on the order, and that's Lamport's problem again. Kafka's [design docs](https://kafka.apache.org/44/design/design/) describe a replicated log as modelling "the process of coming into consensus on the order of a series of values," and that's what [Part 8](/blog/what-changes-with-more-than-one-machine) is about.

## Doesn't the log grow forever?

It would, if nothing cut it. Postgres cuts it at checkpoints, "points in the sequence of transactions at which it is guaranteed that the heap and index data files have been updated with all information written before that checkpoint" ([WAL configuration](https://www.postgresql.org/docs/current/wal-configuration.html)). (The heap is Postgres's name for a table's data.) Once a checkpoint is done, older log segments "can be recycled or removed." By default that happens every five minutes, or sooner if 1 GB of log builds up. Anything still reading the old log holds it in place, though: if archiving fails or a standby falls behind, "old WAL files will accumulate in pg_wal until the situation is resolved." How recovery uses the checkpoint is [Part 7](/blog/how-do-you-get-back-to-the-truth-after-a-crash).

SQLite has the same problem on a smaller scale. It runs a checkpoint automatically once the WAL holds about 1000 pages, and once everything in the WAL has been copied back into the database and no reader is using it, the next write starts again from the beginning of the WAL. But a checkpoint can't move past a reader that's still looking at old pages, so "if a database has many concurrent overlapping readers and there is always at least one active reader, then no checkpoints will be able to complete and hence the WAL file will grow without bound."

Kafka, where the log is the product, gives you two ways to cut it. Retention throws away events after a set time or size. Log compaction keeps "at least the last known value for each message key," so the log for home 7731 still tells you who has the 10 a.m. tour, but not who had it before. Compaction "will never re-order messages, just remove some." Kreps names the cost: after compaction, "we can no longer recreate all previous states of the source system, only the more recent ones."

Every one of these makes the same exchange. A log you never cut can answer any question about the past, and a log you do cut is smaller and faster to recover from but has forgotten part of what happened. For the booking service, I'd pick compaction keyed by slot. A buyer needs to see their pending tours and the ones they've completed, but the booking service doesn't need to know that buyer A once booked the 10 a.m. slot and cancelled. (That cancellation might well interest someone studying how buyers behave, but that's a different job, and I'd send it to a different database built for analytics, like [ClickHouse](https://clickhouse.com/).) For any slot, all that matters is who owns it now, and once the slot's time passes, its owner is locked and never changes. Compaction keeps exactly that: the last record for every slot, which is the current owner of every future slot and the final owner of every past one. Retention would eventually throw away completed tours, and an uncut log would hold on to every cancellation forever for no one's benefit.

## So where does this leave us?

So in what order did things happen? The order the log says. A database settles the question by giving every change a position in one append-only log, writing it there before anything else, and then letting everything else (the tables, the readers, the replicas, recovery) agree on that order instead of on a clock. That order stops at the edge of one log, and keeping all of it costs space that most systems eventually take back.

The log answers "what happened, and in what order?" well, and "who has the 10 a.m. tour right now?" badly. Ask it who has the 10 a.m. tour of home 7731 right now and, without the tables, you'd read the whole log from the start to find out. That's why databases keep Helland's cache of the latest values, and why that cache needs its own way to find a record without reading everything. Even the compacted slot log has this problem: it's keyed by slot, so showing buyer A their tours still means reading every slot to find the ones they own. That's [Part 5](/blog/how-do-you-find-things-fast): how do you find things fast?
