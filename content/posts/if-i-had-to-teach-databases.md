---
title: "If I Had to Teach Databases, Where Would I Start?"
description: "Part 1 of What Makes Up a Database: the seven elements nearly every database has, why each one exists, and the syllabus for the rest of the series."
publishedAt: "2026-12-08"
image: "/images/content/if-i-had-to-teach-databases-cover.png"
series: "What Makes Up a Database"
seriesPart: 1
categories:
  - "Databases"
  - "Distributed Systems"
---

_Part 1 of What Makes Up a Database, a series on the elements nearly every database has._

## Could I teach a databases class?

I've never taken a formal course on databases, or on any computer science for that matter. Beyond reading books like [Designing Data-Intensive Applications](https://www.oreilly.com/library/view/designing-data-intensive/9781098119058/) and books on specific databases (Kafka, for one), I don't have a crystallized, first-principles approach to database internals. If you asked me to teach a class on them, I'd have to spend quite a bit of time brushing up, researching, and carefully thinking through the syllabus before I'd feel comfortable in front of a room.

My belief is that if you can't teach something to someone else, you don't understand it well enough yourself. David Goodstein tells a story about Feynman along these lines. Goodstein asked him why spin-½ particles obey Fermi-Dirac statistics, and Feynman promised to prepare a freshman lecture on it. A few days later he came back empty-handed: "I couldn't reduce it to the freshman level. That means we really don't understand it." ([Goodstein, "Richard P. Feynman, Teacher," _Physics Today_, 1989](https://improbable.com/2022/03/23/explaining-why-spin-1-2-particles-obey-fermi-dirac-statistics/)) Databases are not quantum statistics, and I'm no Feynman, but the point stands.

So this series is me pretending I've been handed that class. Which raises the obvious question: if I had to teach databases, where would I start?

## Start with the elements

I'd start with the elements. Nearly every database is built from the same seven, each one there to answer a single question. A single-machine database like SQLite stops at six; the seventh only shows up once there's more than one machine.

| Post | Element                                                                    | Question it answers                             |
| ---- | -------------------------------------------------------------------------- | ----------------------------------------------- |
| 2    | [Data model and operations](/blog/what-can-you-store-and-ask-for)          | What can you store and ask for?                 |
| 3    | [Durable storage](/blog/how-do-bytes-survive-a-crash)                      | How do bytes survive a crash?                   |
| 4    | [The log](/blog/in-what-order-did-things-happen)                           | In what order did things happen?                |
| 5    | [Indexes](/blog/how-do-you-find-things-fast)                               | How do you find things fast?                    |
| 6    | [Commit and concurrency control](/blog/who-wins-when-writes-collide)       | Who wins when writes collide?                   |
| 7    | [Recovery](/blog/how-do-you-get-back-to-the-truth-after-a-crash)           | How do you get back to the truth after a crash? |
| 8    | [Ownership and replication](/blog/what-changes-with-more-than-one-machine) | What changes with more than one machine?        |

Each element gets its own post, in this order, and I'll link them here as they go up. The order isn't arbitrary: each element exists because the one before it leaves something broken, and in a real database a single write leans on nearly all of them at once.

## Why elements and not a definition?

You'd expect a syllabus to start with a definition. I went looking for one and came back (mostly) empty-handed too.

Textbooks split the idea in two. The "database" is the data itself, a collection of related data, and the "database management system" is the software that creates it, maintains it and decides who gets to touch it. The first half is so broad that Elmasri and Navathe concede that the words on a page of text technically qualify (_Fundamentals of Database Systems_, chapter 1). In practice, when people say "database" they mean the software, Postgres or SQLite or MySQL, and that's how I'll use the word too.

The arguments start at the edges. Is a file system a database? People who know far more than I do have disagreed about this for decades. Jim Gray and his co-authors put it bluntly: "by the time a file system can deal with billions of files, it has become a database system." ([Gray et al., "Scientific Data Management in the Coming Decade," 2005](https://icl.utk.edu/ctwatch/quarterly/articles/2005/02/scientific-data-management/7/index.html)) Michael Stonebraker, back in 1981, came at it from the other side. To him, a file is just a character array, "not a useful object to a DBMS," and a database built on one ends up keeping its own index tree on top of the file system's trees, an overhead he called "probably substantial." ([Stonebraker, "Operating System Support for Database Management," _Communications of the ACM_, 1981](https://dl.acm.org/doi/10.1145/358699.358703)) Object stores like S3 have landed in the same gray zone. They'll keep your bytes safe, and these days they'll even do conditional writes, but there's no query language, no indexes you control and no transaction that spans two objects. (S3's [conditional writes](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html) can reject a put if the object already exists or has changed, which is a big deal, and the subject of [another post of mine](/blog/s3-if-match-is-not-a-version-check).)

I'm not going to settle that one, and I don't have to. Rather than define a database by a sentence, this series defines it by its elements. A file system and an object store each have a few of them, and a database has the rest too, so once you can name the elements, "is X a database?" is something you can check rather than argue about.

## Why these seven, in this order?

Say you're writing a small app and you keep its data in a dictionary in memory: keys, values, `get` and `put`. You've already made the first decision every database makes: what shape the data takes and what you can do with it. Databases call this the **data model**. Postgres gives you tables and SQL, Redis gives you keys and a fixed menu of commands, and Kafka gives you topics you append to and read back in order within each partition (a topic is split into [partitions](https://kafka.apache.org/intro) so it can spread across machines). Everything that follows exists to keep whatever promise the data model makes.

Now the process crashes, and the dictionary goes with it. Memory is fast, but it doesn't survive a crash, so you start writing the dictionary out to a file, and you've got **durable storage**. It's sneakier than it looks. A write that returns successfully hasn't necessarily reached the disk; the operating system may be holding the bytes in memory until someone explicitly asks it to flush them ([`fsync`](https://pubs.opengroup.org/onlinepubs/9799919799/functions/fsync.html)). Even that isn't the end of it. In 2018, Postgres developers found that on Linux before 4.13, a failed `fsync` could be retried and falsely report success, which meant data could be lost without anyone being told. Postgres's answer was to [crash on a failed `fsync`](https://wiki.postgresql.org/wiki/Fsync_Errors) and recover from its log rather than trust the retry. This is also the one element an object store hands you for free. [RisingWave](https://risingwave.com/blog/how-we-built-risingwave-on-s3-a-deep-dive-into-s3-as-primary-storage-architecture/), a streaming database, uses S3 as its primary storage and builds the rest on top: its own log-structured storage engine, caches in memory and on local disk to hide S3's latency, and checkpoints ([design docs](https://risingwavelabs.github.io/risingwave/design/state-store-overview.html)).

Rewriting the whole file on every change gets slow, and a crash halfway through a rewrite leaves you with half of the old file and half of the new one. So instead you stop overwriting and start appending: every change goes on the end of a file, in order, and the current state is whatever you get by replaying it. That's **the log**. Postgres calls its version the write-ahead log, because it writes each change to the log, and gets that record to disk, before it writes the changed table pages ([Postgres docs](https://www.postgresql.org/docs/current/wal-intro.html)). Kafka goes further and makes the log the product: a topic is a log you append to and read back.

The app grows, and finding one record now means replaying or scanning everything. So you keep a second structure on the side, sorted so lookups are fast, which is what databases call an **index**. Postgres uses [B-trees](https://www.postgresql.org/docs/current/sql-createindex.html) for them by default, and SQLite stores its tables and indexes as [B-trees](https://www.sqlite.org/fileformat2.html) too. Nothing is free, though. Every write now has to update every index, so you're paying a little on each write to save a lot on reads.

Then a second user shows up. Two buyers try to book the same 10 a.m. tour of a house at the same moment, both see the slot open, and both get a confirmation. You need a way to decide when a change is final and who wins when two changes collide: **commit and concurrency control**. I wrote about the commit half on its own in [What Is a Commit, Really?](/blog/what-is-a-commit), so the post for this element picks up from there and spends its time on the collisions.

Then the app crashes again, this time halfway through a write. When it comes back up, some changes made it to disk, some didn't, and one might be half-written. You need a procedure for getting back to a state that matches what you promised before the crash, and that's **recovery**. Postgres does it by replaying its log from the last checkpoint, and the checkpoints are there so it doesn't have to replay everything since the day the database was created ([Postgres docs](https://www.postgresql.org/docs/current/wal-configuration.html)).

Finally, the one machine you've been running on dies for good, and you realize everything you had lived on it. So you add a second machine, and a whole new set of questions comes with it. Which machine is allowed to accept writes? How does the other one get a copy? And what happens when the network cuts them off from each other and both decide they're in charge? This is **ownership and replication**. Postgres keeps a single primary that takes writes and [streams its log](https://www.postgresql.org/docs/current/warm-standby.html) to read-only standbys, while Kafka gives every partition a [leader whose log the followers copy](https://kafka.apache.org/44/design/design/).

That's all seven, and each one showed up because the one before it left something broken.

## One write, every element

Our toy database picked up its elements one at a time. In Postgres, a single `UPDATE` leans on all of them. Here's a simplified picture:

![One write in Postgres leans on every element: the data model accepts the UPDATE, concurrency control checks the row, the table and its indexes change in memory, the log records the change, commit waits until that record is on disk, recovery replays the log after a crash, and replication streams the log to standbys.](/images/content/databases-01-one-write.svg)

Your `UPDATE` arrives as SQL, the shape the data model allows. Concurrency control checks that nobody else is changing the same row. Postgres updates the table and its indexes in memory and writes a record of the change to its log. When you commit, Postgres waits until that log record is on disk before it tells you the commit worked, and that moment is the commit point. (That's Postgres's default, [`synchronous_commit = on`](https://www.postgresql.org/docs/current/runtime-config-wal.html); you can trade it away for speed.) If the machine dies before the table itself reaches disk, recovery replays the log and puts your change back. And if there are replicas, the same log records stream out to them.

## What I'm leaving out

A few important topics didn't make my syllabus. Query processing, or how a database turns SQL into a plan and runs it, is the big one; Hellerstein, Stonebraker and Hamilton's paper covers it. Buffer management (which pages to keep in memory) and how to lay data out on disk (B-trees versus LSM trees, which buffer writes in memory and sort them into files later) are both covered in Petrov's book. Isolation levels (how much one transaction can see of another's unfinished work) get a cameo in the concurrency post, but only as much as I need to make sense of the collisions. For the full treatment, see Kleppmann and Riccomini.

## What comes next

The posts for each element lean on databases you've likely heard of (Postgres, SQLite, Kafka and friends) rather than anything exotic. When this series wraps up, I'll start another one, Inside CambiumDB, which walks through the log engine I'm building on object storage one design decision at a time. My hope is that this series stands on its own, but if you read it first, you'll have most of the background you need for that one.

## Further reading

If you'd rather go straight to the sources than follow my syllabus, here's where to look.

- Alex Petrov's [Database Internals](https://www.oreilly.com/library/view/-/9781492040330) (O'Reilly, 2019) goes deep on how storage engines and distributed databases work under the hood.
- Martin Kleppmann and Chris Riccomini's [Designing Data-Intensive Applications](https://www.oreilly.com/library/view/designing-data-intensive/9781098119058/), now in its second edition (O'Reilly, 2026), takes the wider view, covering data models, storage, replication and transactions and the trade-offs between them.
- Joseph M. Hellerstein, Michael Stonebraker and James Hamilton's [Architecture of a Database System](https://nowpublishers.com/article/Details/DBS-002) (Foundations and Trends in Databases, 2007) is free to read and explains how the major components of a relational database fit together in practice.
