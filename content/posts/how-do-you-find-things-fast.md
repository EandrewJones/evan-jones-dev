---
title: "How Do You Find Things Fast?"
description: "Part 5 of What Makes Up a Database: what an index is, why it's nearly always a B-tree, why column order matters, and what every index costs."
publishedAt: "2026-12-20"
series: "What Makes Up a Database"
seriesPart: 5
image: "/images/content/how-do-you-find-things-fast-cover.png"
categories:
  - "Databases"
  - "Distributed Systems"
---

_Part 5 of [What Makes Up a Database](/blog/if-i-had-to-teach-databases), a series on the elements nearly every database has._

## Why can't the table answer every question?

[Part 4](/blog/in-what-order-did-things-happen) ended on a question the log answers badly: who has the 10 a.m. tour right now? Say the booking service keeps the latest values in a table, one row per tour slot, keyed by slot, the way the compacted slot log was. Who has the 10 a.m. tour of home 7731 on Saturday? That's one lookup by key. But the table is keyed by slot, not by buyer, so the only way to find buyer A's tours is still to read every slot and keep the ones they own. [Part 2](/blog/what-can-you-store-and-ask-for)'s house-hunting query, every three-bedroom home in Austin under $600,000, has the same problem, and Part 2 left it as a loop over every listing in your own code. Ask it in SQL instead and the database runs the same loop for you. SQLite calls that loop a [full table scan](https://www.sqlite.org/queryplanner.html) and points out that "if the table contained 7 million rows, a full table scan might read megabytes of content in order to find a single 8-byte number." A table is stored in one order, and the questions keep arriving in others.

So how do you find things fast? You keep a second copy of whatever you search on, sorted by it, with a pointer back to each row. That copy is an index. Nearly every database stores it as a B-tree, a sorted tree built out of the same fixed-size pages from [Part 3](/blog/how-do-bytes-survive-a-crash), wide and shallow enough that finding one row among a million takes a handful of page reads. Because it's sorted, it answers ranges ("under $600,000") as well as exact matches. Two things decide whether a given index helps: the order of its columns, which decides which questions it can answer, and the write it adds, since every index is one more structure that every insert and update has to change and log. The rest of this post builds the index from the booking service and then takes the B-tree, column order and the cost in turn.

## What is an index?

Say you keep a second list next to the slot table, with one entry per booking: the buyer, then the slot. You sort it by buyer, so all of buyer A's entries sit next to each other. To show buyer A their tours, you binary-search the list for the first entry for buyer A, read forward until the buyer changes, and follow each slot back to its row in the table. You never look at anyone else's bookings.

That list is an index, and SQLite describes its own in almost the same words: "An index is another table similar to the original 'fruitsforsale' table but with the content (the fruit column in this case) stored in front of the rowid and with all rows in content order." (The rowid is SQLite's key for a row in the table.) A lookup is two searches, one in the index to find the rowid and one in the table to find the row. Reading forward costs almost nothing next to either of them, "since the next row is often located on the same database page as the current row."

[Postgres](https://www.postgresql.org/docs/current/indexes-intro.html) compares an index to the one at the back of a book, and puts the work of writing it on you: "it is the task of the database programmer to foresee which indexes will be useful." Its indexes are all stored apart from the table (the heap, Postgres's name for the table's own storage), so while buyer A's entries sit together in the index, "the table rows they reference might be anywhere in the heap" ([Index-Only Scans](https://www.postgresql.org/docs/current/indexes-index-only-scans.html)).

What an index doesn't do is change the answer. In SQLite's words, "indices should never change the answer, only help SQLite to get to the answer more quickly". The same query returns the same rows with or without it, which is why Chen, back in Part 2, put indexes in the "access-path-dependent" layer below the data model, where they change how fast you get an answer but not what you can ask.

## Why is it nearly always a B-tree?

A sorted list in a file is fine until someone books a tour. A new entry for buyer B has to go in the middle, and everything after it has to shift down to make room, on every booking.

Douglas Comer's 1979 survey, ["The Ubiquitous B-Tree"](https://doi.org/10.1145/356770.356776) (_ACM Computing Surveys_ 11(2)), starts with a filing cabinet whose drawers are labelled "A-G," "H-R" and "S-Z" and whose folders are labelled by last name, so to find one employee you read a drawer label, then folder labels, and pull out one folder. An index works like the labels, and when it gets big, you index it too: "Usually the index itself is a file. If the index file is large, another index may be built on top of it to speed retrieval further, and so on." Keep doing that and you have a tree: a root page that points to pages of labels, which point to pages of entries.

R. Bayer and E. M. McCreight, "then at Boeing Scientific Research Labs," proposed the version that stuck in 1972 ([_Acta Informatica_ 1(3)](https://doi.org/10.1007/BF00288683)), and by 1979 Comer could write that "The B-tree is, de facto, the standard organization for indexes in a database system." (The authors never said what the B stands for. Comer lists "balanced," "broad," "bushy" and Boeing, and suggests it's "appropriate to think of B-trees as 'Bayer'-trees.")

Part 3 promised that pages would come back, and this is where. Each node of a B-tree is one page, so one disk read brings in many keys at once. In SQLite's [file format](https://www.sqlite.org/fileformat2.html), "An interior page contains K keys together with K+1 pointers to child b-tree pages," and with dozens or hundreds of keys on every page, each level multiplies the number of rows the tree can reach. Even a big table needs only a few levels, and a lookup reads one page per level.[^comer] Nearly all the pages are at the bottom: in Postgres, "Typically, over 99% of all pages are leaf pages," and "Each leaf page contains tuples that point to table rows" ([B-Tree Indexes](https://www.postgresql.org/docs/current/btree.html)).

What keeps the tree that shallow as bookings pour in? Comer: "The beauty of B-trees lies in the methods for inserting and deleting records that always leave the tree balanced," with every leaf at the same depth. The new entry for buyer B goes into the one leaf page where it belongs, and only that page changes. If the page is full, Postgres splits it in two and adds a pointer to the new page in its parent, which might split the parent in turn. Page splits "cascade upwards" that way, and a split at the root "adds a new level to the tree structure by creating a new root page". The tree grows from the top, so every path from the root to a leaf stays the same length. (SQLite goes further and keeps its tables in B-trees too, with the rows in the leaves.)

![A three-level B-tree index on listings keyed by city, bedrooms and price, with leaf pages linked left to right and each leaf entry pointing to a row in the listings table. To find three-bedroom homes in Austin under $600,000, the database descends once from the root to the leaf where Austin, 3 begins, reads forward along the leaves, and stops at the first entry at $600,000 or more.](/images/content/databases-05-btree.svg)

(LSM trees, which buffer writes in memory and sort them into files later, are the main alternative; [Part 1](/blog/if-i-had-to-teach-databases) left that comparison to Petrov's _Database Internals_.)

## Why not a hash table?

Part 1's toy database was a dictionary, which finds a key in one step with no tree to walk down. Why a tree?

Because the Austin query isn't an exact match. A hash scatters keys on purpose, so $575,000 and $576,000 land nowhere near each other, and "under $600,000" has nowhere to start. Postgres's docs on [hash indexes](https://www.postgresql.org/docs/current/hash-index.html) say: "Hash indexes support only the = operator, so WHERE clauses that specify range operations will not be able to take advantage of hash indexes." A B-tree, on the other hand, can "handle equality and range queries on data that can be sorted into some ordering" ([Index Types](https://www.postgresql.org/docs/current/indexes-types.html)), and because its leaves are already in order, it can hand rows back in order. "Of the index types currently supported by PostgreSQL, only B-tree can produce sorted output" ([Indexes and ORDER BY](https://www.postgresql.org/docs/current/indexes-ordering.html)). With an index on price, the app's "cheapest first" list, `ORDER BY price LIMIT 20`, reads the first twenty entries in the index and stops, without sorting every listing first.

Hash indexes have their uses. Postgres notes they can be much smaller than B-trees for long values like URLs, since each entry stores only a 4-byte hash, and they go straight to a bucket page without a descent. But equality is the only question they answer, so `CREATE INDEX` "creates B-tree indexes, which fit the most common situations."

## Which column goes first?

Here's the Austin query in SQL, which filters on three columns at once:

```sql
SELECT id, address, price
FROM listings
WHERE city = 'Austin' AND bedrooms = 3 AND price < 600000;
```

Say you index `(city, bedrooms, price)`. The B-tree sorts its entries by city, then by bedrooms within each city, then by price within each of those, the way a phone book sorts by last name and then first name. Every three-bedroom listing in Austin sits in one stretch of the leaves, already in price order. The database descends the tree once to the first entry for Austin with three bedrooms, reads forward, and stops at the first price of $600,000 or more. Every entry it reads is an answer. That's the run highlighted in the diagram.

Now flip the order to `(price, city, bedrooms)`. The index sorts by price first, so everything under $600,000 sits in one stretch, in every city, with every number of bedrooms. The database can start at the cheapest listing in the index and stop at $600,000, but in between it reads every cheap home in Dallas, Houston and everywhere else, and throws away most of them. It can still check city and bedrooms inside the index, so it doesn't visit the table for the homes it rejects, but those checks "do not necessarily reduce the portion of the index that has to be scanned."

Postgres states the rule ([Multicolumn Indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html)): "The exact rule is that equality constraints on leading columns, plus any inequality constraints on the first column that does not have an equality constraint, will always be used to limit the portion of the index that is scanned." City and bedrooms are equalities and price is the first inequality, so in that order all three narrow the scan. An index on `(city, price, bedrooms)` would narrow by city and price and then check bedrooms entry by entry. (Both Postgres and [SQLite](https://www.sqlite.org/optoverview.html) can sometimes "skip scan" past a leading column with few distinct values, so the rule bends a little.)

Two more things follow from the sort order. An index on `(city, bedrooms, price)` already answers anything an index on `(city)` would, so SQLite's rule of thumb is that "your database schema should never contain two indices where one index is a prefix of the other." And if you add the columns the query returns to the end of the index (Postgres has an `INCLUDE` clause for this), the database can answer from the index alone without visiting the table. SQLite calls that a "covering index," and calls it "just a refinement" next to adding the index in the first place.[^covering] Postgres's advice is to go easy: "Multicolumn indexes should be used sparingly."

## What does every index cost?

Go back to the booking service, which now has the slot table and a `(buyer, slot)` index. When buyer B books the 10 a.m. slot, the database changes two B-trees, not one, and Part 4's rule covers both, since Postgres writes changes to "data files (where tables and indexes reside)" only after they're in the log. Every index adds a page change, and more to log, to every write that touches it.

Now index the listings by price, and every price drop moves an entry from one place in the index to another. In Postgres it costs more than that, because Postgres writes a new version of the row on every update (Part 6 comes back to why), and the [B-tree docs](https://www.postgresql.org/docs/current/btree.html) spell out what that means for indexes: "Changing the value of only one column covered by one index during an UPDATE always necessitates a new set of index tuples — one for each and every index on the table." Postgres can skip that work with what it calls a [HOT update](https://www.postgresql.org/docs/current/storage-hot.html), but only when "The update does not modify any columns referenced by the table's indexes" and the new version fits on the same page. You pay for an index on a column that changes often, like price or a listing's status, on every change, which is why Postgres advises that "indexes that are seldom or never used in queries should be removed."

You can shrink the bill. A partial index covers only the rows you search, say active listings and not sold ones, so it's smaller and "will also speed up many table update operations because the index does not need to be updated in all cases" ([Partial Indexes](https://www.postgresql.org/docs/current/indexes-partial.html)). Some indexes come for free: Postgres builds one for every primary key and unique constraint, because a unique index "is the mechanism that enforces the constraint" ([Unique Indexes](https://www.postgresql.org/docs/current/indexes-unique.html)), so an index can enforce a rule as well as speed up a search. A foreign key gets no such help: "the declaration of a foreign key constraint does not automatically create an index on the referencing columns" ([Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)). If `saved_homes` points at buyers, then "show me the homes buyer A saved" is a full scan of `saved_homes` until you add an index on its buyer column.

## When does the database ignore your index?

Sometimes you add the right index and the database doesn't use it, and usually that's the query planner doing its job. The planner (the part of the database that turns SQL into a plan, which this series leaves to Hellerstein, Stonebraker and Hamilton) decides for each query whether the index is worth the trip.

On a small table it rarely is. The [Postgres docs](https://www.postgresql.org/docs/current/indexes-examine.html) warn that "selecting 1 out of 100 rows will hardly be, because the 100 rows probably fit within a single disk page, and there is no plan that can beat sequentially fetching 1 disk page." On a big table, it depends on how much of it you want. Following an index means jumping to a different spot in the table for every row, while a scan reads pages in order, so "Indexes are more useful when only a few rows need be fetched" ([Indexes and ORDER BY](https://www.postgresql.org/docs/current/indexes-ordering.html)). If most of the app's listings are in Texas, an index on state won't help "every listing in Texas," because the database would read most of the table anyway, and a scan reads it faster.[^explain]

When an index isn't helping, ask the database what it's doing. "You can use the EXPLAIN command to see what query plan the planner creates for any query" ([Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)), and before you trust what it says, "Always run ANALYZE first," so the planner has statistics to work from.

In my experience, forgetting an index for an important query does happen, especially for queries run by background workers that you may not always think about as being on the hot path but that still put constant pressure on your database. Those are easy to catch, though: most databases will alert on table (or collection) scans, or the metrics will show you an unoptimized query. Column order is more subtle: the `(price, city, bedrooms)` index above can still get used, so nothing alerts, even while it reads every cheap home in every city. As for too many indexes, I've never run into it. That's usually a sign you're trying to do too much with a single table.

## So where does this leave us?

So how do you find things fast? You keep a sorted copy of what you search on, with a pointer back to each row, in a B-tree of pages shallow enough that a lookup reads a handful of them. Put its columns in the order your questions use them, equalities first and the range last, and expect to pay for it on every write that touches it.

Look at what one booking does now, though. It changes the slot table and the buyer index, and the log records both. That's fine while buyers book one at a time. But say buyers A and B both open the calendar for home 7731 and find the same open 10 a.m. slot at the same moment. Both look it up and find it empty, and both write. The index made finding the slot fast, but it didn't decide who gets it, and that's [Part 6](/blog/who-wins-when-writes-collide): who wins when writes collide?

[^comer]: Comer works through the numbers: "A B-tree of order 50 which indexes a file of one million records can be searched with only 4 disk accesses in the worst case," and "simple implementation techniques lower the worst case cost to 3". (A B-tree of order 50 holds between 50 and 100 keys on every page but the root.)

[^covering]: SQLite puts the gain from a covering index at "roughly a doubling of the speed," against the "one-million-fold increase" its example got from indexing the table in the first place ([Query Planning](https://www.sqlite.org/queryplanner.html)).

[^explain]: Postgres's own walkthrough shows the switch on a 10,000-row test table with an index on `unique1`: `WHERE unique1 < 7000` gets a sequential scan, `WHERE unique1 < 100` uses the index, and `WHERE unique1 = 42` uses it to fetch a single row ([Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)).
