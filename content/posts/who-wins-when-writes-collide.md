---
title: "Who Wins When Writes Collide?"
description: "Part 6 of What Makes Up a Database: why two committed bookings can still lose one, and how locks, retries and constraints pick a winner."
publishedAt: "2026-12-22"
series: "What Makes Up a Database"
seriesPart: 6
image: "/images/content/who-wins-when-writes-collide-cover.png"
categories:
  - "Databases"
  - "Distributed Systems"
---

_Part 6 of [What Makes Up a Database](/blog/if-i-had-to-teach-databases), a series on the elements nearly every database has._

## Who gets the 10 a.m. tour?

[Part 5](/blog/how-do-you-find-things-fast) left the booking service in good shape for one buyer at a time. Now say buyers A and B both open home 7731's calendar on Friday night and tap "book" on the Saturday 10 a.m. tour at the same moment. Each request runs in its own transaction, and each one does the obvious thing:

```
     buyer A                          buyer B
1    read 10 a.m.: booked_by empty
2                                     read 10 a.m.: booked_by empty
3    write booked_by = A
4    commit, confirm to A
5                                     write booked_by = B
6                                     commit, confirm to B
```

Both requests found the slot open through the same index, both wrote, and both commits succeeded, so both buyers got a confirmation. The slot ends up with buyer B's name on it, and buyer A's booking is gone without anyone being told. Nothing crashed and nothing was half-written; two honest transactions raced, and the second one won by erasing the first.

This failure has a name. Berenson, Bernstein, Gray, Melton and the O'Neils, in ["A Critique of ANSI SQL Isolation Levels"](https://arxiv.org/abs/cs/0701157) (SIGMOD 1995), call it the lost update: it "occurs when transaction T1 reads a data item and then T2 updates the data item (possibly based on a previous read), then T1 (based on its earlier read value) updates the data item and commits." And "even if T2 commits, T2's update will be lost." Swap in the buyers (B is their T1, A is their T2) and that's Saturday's 10 a.m. tour.

So who wins when writes collide, and how does the loser find out? The race lives in the gap between reading the slot and writing it, and concurrency control is the database closing that gap, so that transactions touching the same data behave as if they ran one at a time. There are two classic ways to do it, and a third that hands the rule to the database. The database can make the second buyer wait until the first is done (locking, the pessimistic way), or it can let both run and reject whichever one read stale data when it tries to commit (the optimistic way). Waiting can leave two transactions stuck on each other, and rejecting means somebody has to retry. The third, and the most reliable, is a unique constraint on the home and slot: the second booking for the same slot fails at its insert, so the database picks the winner however the application was written. Whichever you choose, the loser gets an error instead of a confirmation, and the application either retries or tells the buyer the slot is gone. The rest of this post takes those one at a time, starting with why commit alone didn't help.

## Why didn't the commit stop it?

[What Is a Commit, Really?](/blog/what-is-a-commit) says a commit makes two promises: the change survives, and it's the only answer. Both commits in the timeline kept the first, since no crash could undo either write. They broke the second, and that post describes this exact case: two writers, no single authority to pick one and tell the other no, so A was told "ok" for a booking that no longer exists. The gap is between B's read at step 2 and B's write at step 5, which no single commit covers.

B's read wasn't wrong, either. Postgres's default isolation level is Read Committed, where a `SELECT` sees "a snapshot of the database as of the instant the query begins to run" ([Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html)). At step 2 the slot was open, so B saw it open. The answer was honest; it was just out of date by the time B acted on it. And the log from [Part 4](/blog/in-what-order-did-things-happen) can't help, because it records whichever writes land, in order, and as Part 4 put it, "the log doesn't know which of them should get it."

Isolation levels are the knob for how much of this the database prevents on its own, from Read Committed up to Serializable. Postgres's Table 13.1 lists them, and Kleppmann and Riccomini ([Part 1](/blog/if-i-had-to-teach-databases)'s pointer) give the full treatment; here I'll only name a level when a mechanism needs it.

## How does a lock make the second buyer wait?

The first fix is to stop B from reading the slot while A is in the middle of booking it. In Postgres, that's `SELECT ... FOR UPDATE`. Say A's transaction reads the 10 a.m. row with `FOR UPDATE`, which locks it. B's transaction asks for the same row the same way a moment later, and instead of an answer it gets a wait. The [Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html) docs describe what happens next: `SELECT FOR UPDATE` "will wait for a concurrent transaction that has run any of those commands on the same row, and will then lock and return the updated row." A writes its name and commits, which releases the lock, and B's read returns, showing `booked_by = A`. The booking service sees the slot is taken and tells B so.

The commit post listed a shorter fix, one statement that checks and writes at once:

```sql
UPDATE slots SET booked_by = 'B'
WHERE home_id = 7731 AND slot = 'Sat 10:00' AND booked_by IS NULL;
```

This one works even at Read Committed, and the reason is the same lock. If A's update got to the row first, B's update "will wait for the first updating transaction to commit or roll back," and once A commits, "the search condition of the command (the WHERE clause) is re-evaluated to see if the updated version of the row still matches" (the Transaction Isolation docs again). The updated row says `booked_by = A`, so `booked_by IS NULL` no longer holds, and B's update changes zero rows. All the booking service has to do is check the row count and tell B the slot's gone.

Both of these keep a rule that's older than either database. In 1976, Eswaran, Gray, Lorie and Traiger showed, in ["The Notions of Consistency and Predicate Locks in a Database System"](https://jimgray.azurewebsites.net/papers/On%20the%20Notions%20of%20Consistency%20and%20Predicate%20Locks%20in%20a%20Database%20System%20CACM.pdf) (_Communications of the ACM_ 19(11)), that for transactions to behave as if they ran one at a time, each one has to be "divided into a growing and a shrinking phase." It takes locks as it goes, and once it releases its first one it can't take any more. That's two-phase locking (not two-phase commit, which the commit post covered). Postgres keeps the rule for row locks by never releasing one early: they're released "at transaction end," so there's no shrinking phase to get wrong. The paper's own example is the booking problem with planes, where a consistent schedule means "no seat is sold twice."

SQLite takes the idea about as far as it goes. It "implements serializable transactions by actually serializing the writes. There can only be a single writer at a time" ([Isolation In SQLite](https://www.sqlite.org/isolation.html)). Connections "have to take turns," and `BEGIN IMMEDIATE` lets a transaction take its turn up front.

Buyers browsing home 7731's calendar don't queue behind a booking, though. Postgres keeps old versions of each row around (multiversion concurrency control, or MVCC), so "reading never blocks writing and writing never blocks reading" ([Concurrency Control](https://www.postgresql.org/docs/current/mvcc-intro.html)), and its row locks "block only writers and lockers to the same row." A plain read of the calendar sees the last committed version and moves on, much like the SQLite reader's end mark in Part 4.

## What if two buyers wait on each other?

Waiting has its own failure. Say the app lets a buyer book a morning of tours in one go, and two buyers want the same two slots. Buyer A's transaction locks home 7731 at 10 a.m. and then asks for home 1042 at 11 a.m. At the same moment, buyer C's transaction has locked 1042 at 11 a.m. and asks for 7731 at 10 a.m. Each is waiting for a lock the other holds, and neither will let go until it commits, so neither ever will. That's a deadlock.

Postgres doesn't let them wait forever. It "automatically detects deadlock situations and resolves them by aborting one of the transactions involved, allowing the other(s) to complete," with the warning that "exactly which transaction will be aborted is difficult to predict and should not be relied upon." The aborted one gets error `40P01`, and the docs suggest retrying it.

The better fix is not to get there. "The best defense against deadlocks is generally to avoid them by being certain that all applications using a database acquire locks on multiple objects in a consistent order." For the booking service, that means always locking a morning's slots in the same order, say by home ID and then by time, so A and C both reach for 1042 first, and one simply waits for the other.

There's one more way waiting goes wrong, and it's a human one. Short of a deadlock, a transaction waiting for a lock "will wait indefinitely," which is why the docs call it "a bad idea for applications to hold transactions open for long periods of time (e.g., while waiting for user input)." If the booking service locks the 10 a.m. row and then shows buyer A a confirm dialog, every other buyer who taps that slot waits for as long as A stares at the screen.[^nowait] So the booking service takes the lock after A taps confirm, not before it shows the dialog.

## Why not let both run and check at the end?

The other way flips the bet. H. T. Kung and John Robinson, in ["On Optimistic Methods for Concurrency Control"](https://www.eecs.harvard.edu/~htk/publication/1981-tods-kung-robinson.pdf) (_ACM Transactions on Database Systems_ 6(2), 1981), called their methods "optimistic" because they rely mainly on undoing transactions after the fact, "hoping" conflicts won't happen. Each transaction runs in three phases: "a read phase, a validation phase, and a possible write phase." During the read phase, its writes go to "local copies" nobody else sees. Validation then checks whether anything it read has changed underneath it, and if so, "the transaction will be backed up and start over again as a new transaction" (backed up is their term for rolled back and restarted).

You can build the same thing yourself on one row. Give each slot a version number. The booking service reads the 10 a.m. slot and its version, say 7, and writes back with a condition:

```sql
UPDATE slots SET booked_by = 'B', version = 8
WHERE home_id = 7731 AND slot = 'Sat 10:00' AND version = 7;
```

If A got there first, the version is already 8, B's update touches zero rows, and the booking service reads the slot again and decides again (this time, that it's taken). That's the conditional write from the commit post, and the same check as Git refusing a push because the branch moved since you last looked. Version checks get subtle once the store doing the checking isn't a database; [S3 If-Match Is Not a Version Check](/blog/s3-if-match-is-not-a-version-check) is about one place they went wrong in CambiumDB.

Postgres can also do the checking for you. Its Serializable level is snapshot isolation plus "nonblocking monitoring for dangerous patterns of read/write conflicts" ([Data Consistency Checks](https://www.postgresql.org/docs/current/applevel-consistency.html)). If Postgres spots a pattern that couldn't have happened had the transactions run one at a time, it rolls one of them back with error `40001`. It tracks reads with predicate locks, but "in PostgreSQL these locks do not cause any blocking and therefore can not play any part in causing a deadlock."

So which should you use? Kung and Robinson's answer starts from the difference: "In a locking approach, transactions are controlled by having them wait at certain points, while in an optimistic approach, transactions are controlled by backing them up." "The major difficulty in locking approaches is deadlock," and in an optimistic approach "the major difficulty is starvation," a transaction that keeps getting backed up and never finishes. They concluded that optimistic methods "may well be superior to locking methods for systems where transaction conflict is highly unlikely." Most tour slots are never contested, so most bookings would sail through without a retry. But the first Saturday slot on a hot new listing might be, and under that kind of load, Postgres warns, "it is possible that completion of a transaction may take many attempts." The booking service's own choice comes in the next section.

## What if there's nothing to lock?

So far each slot has been a row that exists before anyone books it. Say bookings are rows you insert instead, one per booking. Now when buyers A and B each check whether 7731 is free at 10 a.m., the fact they both read is that no booking exists yet, and there's no row for `FOR UPDATE` to lock.

Eswaran and his co-authors saw this coming in 1976. If a transaction checks for a tuple (a row) that isn't there, "'it' should be locked to insure that no other transaction will create such a tuple" before the first one finishes: "In this case the 'nonexistence' of the tuple is being locked. Such nonexistent tuples are called phantoms." Snapshot isolation (Postgres's Repeatable Read) doesn't lock it. Berenson et al. are direct about it, "However, Snapshot Isolation does not preclude P3" (P3 is their phantom), and their example has the same shape, with job tasks instead of tours: two transactions each read a total, each add a task, and because they're "inserting different data items (and different index entries as well, if any), this scenario is not precluded by First-Committer-Wins and can occur in Snapshot Isolation." Serializable would catch it, with a `40001` and a retry for one buyer.

There's a simpler fix, and it's the one [Part 2](/blog/what-can-you-store-and-ask-for) argued for: put the rule in the database.

```sql
ALTER TABLE bookings ADD UNIQUE (home_id, slot_start);
```

Now the two buyers' inserts are no longer different index entries. In Postgres, adding a unique constraint "will automatically create a unique B-tree index," the structure Part 5 built, and both bookings want the same key in it. Say A's insert gets there first and A hasn't committed yet. Postgres's notes on [index uniqueness checks](https://www.postgresql.org/docs/current/index-unique-checks.html) say what B's insert does: "If a conflicting row has been inserted by an as-yet-uncommitted transaction, the would-be inserter must wait to see if that transaction commits. If it rolls back then there is no conflict." If A commits, B's insert fails with `23505 unique_violation`, whatever isolation level B ran at and whichever code path did the inserting. That's the commit post's "A unique key in a database rejects the second insert," except that the loser may wait a moment first. If you'd rather the loser got a quiet no than an error, `INSERT ... ON CONFLICT DO NOTHING` "simply avoids inserting a row," and the booking service sees zero rows inserted.

For the booking service, I'd use the unique constraint on (home, slot) and let the database pick the winner. The booking service has other rules too, about the buyer's other tours, overlapping times and daily limits. Those I'd enforce at read time: a slot that would break one is never shown to the buyer. You can resolve write-time conflicts by enforcing read-time constraints. Obviously, filtering at read time narrows the race for those rules rather than closing it, since one buyer with two tabs open could still book two overlapping houses at once. The cost is low because the only person affected is that buyer, while the rule that protects other buyers, one owner per slot, is enforced at write time.

That split is also why this doesn't break the rule from [Part 2](/blog/what-can-you-store-and-ask-for), never to enforce a business rule for a shared resource on the caller's side. The slot is the shared resource, so its rule lives in the database, where every caller, now or later, runs into it. A buyer's own calendar belongs to one buyer. If some future caller forgets the read-time check, the worst case is a buyer with two tours at the same time on their own calendar, never a buyer who loses a slot to somebody else.

This is Ousterhout's deep module from Part 2 again. Every writer, including the data-fix script someone writes three years from now, loses the race correctly without knowing there was one.

## What does the loser see?

Every approach above gives the loser something other than a confirmation: a wait, a changed row, zero rows or an error.

![Buyers A and B race for the Saturday 10 a.m. tour of home 7731, four ways. With no concurrency control, both are confirmed but B's write erases A's. With a lock, B waits for A's commit and is told the slot is taken. With a check at commit, B's commit fails with 40001 and its retry finds A's booking. With a unique constraint, B's insert waits for A's commit and fails with 23505.](/images/content/databases-06-collisions.svg)

| How the winner is picked          | What the loser gets                                                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Lock, or one conditional `UPDATE` | Waits, then reads the winner's row or updates zero rows                                                                              |
| Version check                     | Zero rows updated; re-read and decide again                                                                                          |
| Deadlock detected                 | `40P01 deadlock_detected`                                                                                                            |
| Serializable                      | `40001 serialization_failure`                                                                                                        |
| Unique constraint                 | May wait for the first insert's transaction, then `23505 unique_violation` at the `INSERT` (zero rows with `ON CONFLICT DO NOTHING`) |
| SQLite                            | `SQLITE_BUSY` or `SQLITE_BUSY_SNAPSHOT`                                                                                              |

Postgres's [Serialization Failure Handling](https://www.postgresql.org/docs/current/mvcc-serialization-failure-handling.html) says what to do with these. A retry has to rerun "the complete transaction, including all logic that decides which SQL to issue and/or which values to use," since the data behind those decisions has changed, and that's why "PostgreSQL does not offer an automatic retry facility." Unique violations need more care than serialization failures, "since they might represent persistent error conditions rather than transient failures."

For the booking service, that's the difference between retrying and telling the buyer. A `40001` or a version-check miss means the booking service should read the slot again and decide again, and the second time through, the slot might still be open. A `23505` on (home, slot) means someone else owns 10 a.m., and no number of retries will change that, so the right move is to tell buyer B and offer 11 a.m. instead. Either way, it's the rejected `git push` from the commit post: B finds out before anyone tells B the tour is booked.

## So where does this leave us?

So who wins when writes collide? Whoever the database picks, either by making the second writer wait for the first, by rejecting the one that read stale data when it tries to commit, or by enforcing a rule only one of them can satisfy. The loser gets an error and the application decides whether to retry or tell the buyer, and the log from Part 4 writes down the winner in the order everyone agrees on.

All of that assumed the machine stayed up, though. Say it's Saturday, 9:05 a.m., and the power goes out at the booking database. Buyer D's 9 a.m. booking had committed, and its commit record was in the log, but the page holding the 9 a.m. slot hadn't reached disk yet. Buyer C's 11 a.m. booking was still in progress, not committed, but the database had already written its changed page out. When the database comes back, the disk holds a booking that never committed and is missing one that did. Which of those is real? That's [Part 7](/blog/how-do-you-get-back-to-the-truth-after-a-crash): how do you get back to the truth after a crash?

[^nowait]: Postgres lets a transaction refuse to wait at all: "With NOWAIT, the statement reports an error, rather than waiting, if a selected row cannot be locked immediately" ([SELECT](https://www.postgresql.org/docs/current/sql-select.html)).
