---
title: "What Can You Store, and What Can You Ask For?"
description: "Part 2 of What Makes Up a Database: what a data model is, why it outlives the code around it, and the questions to ask before you pick one."
publishedAt: "2026-12-09"
series: "What Makes Up a Database"
seriesPart: 2
image: "/images/content/what-can-you-store-and-ask-for-cover.png"
categories:
  - "Databases"
  - "Distributed Systems"
---

_Part 2 of [What Makes Up a Database](/blog/if-i-had-to-teach-databases), a series on the elements nearly every database has._

## Why start with the data model?

In [Part 1](/blog/if-i-had-to-teach-databases), the toy database was a dictionary in memory: keys, values, `get` and `put`. Say it backs a home-search app, the kind a buyer's brokerage like [Homa](https://tryhoma.com), where I work, puts in front of people looking for a house. Every home for sale goes in under its listing ID, and asking for listing 1042 gets you the house right away, because that's the one question a dictionary was built to answer.

Nobody shops for a house by listing ID, though. A buyer wants every three-bedroom home in Austin under $600,000, and the dictionary has no operation for that, so you write a loop over every listing in your own code. Then you write another loop for "homes I saved that dropped their price," and another for "homes most buyers saved this week." Each loop is logic the database could have handled, more efficiently, if its data model matched the questions. Instead it lives in application code, and someone has to maintain it.

That someone isn't only you, and the people who pay for the wrong data model aren't only today's users. Every engineer who touches the code after you inherits those loops, and every future user lives with what they can and can't ask. You can migrate to a better model later, and you will, but migrating to a new model or a new system is often among the most complex things a company ever does, relatively speaking. LLM agents are lowering the time and risk of large migrations and refactors, and that helps, but it doesn't change where the data model sits. It's at the literal core of the business: it's where the business's understanding of the world (what's true about us, about our customers, about the homes we help them buy) shows up in the code. You'll always get it a little wrong, because requirements change and nobody can see the future. Getting it a little more right the first time pays dividends forever.

So how should you think about a data model? My answer, and the thread for the rest of this post, is that a data model has two halves: the shape the data takes and the operations you can run on it. Together they decide which questions the database answers for you and which ones you're left answering yourself. The rest of this post is the questions I'd ask before picking one.

## What is a data model, exactly?

The clearest definition I've found comes from Edgar Codd, who invented the relational model. In a short 1980 paper, ["Data Models in Database Management"](https://sigmodrecord.org/publications/sigmodRecord/8102/pdfs/960126.806891.pdf) (_ACM SIGMOD Record_ 11(2)), he says a data model is "a combination of three components": a collection of data structure types, a collection of operators "to retrieve or derive data," and a collection of integrity rules, "which implicitly or explicitly define the set of consistent database states." He was annoyed that other authors described their models by the structures alone. That, he wrote, "is like trying to understand the way the human body functions by studying anatomy but omitting physiology."

Codd's three parts fold neatly into two halves. The structures and the integrity rules together are the shape: the rules say which shapes are allowed (a price is a positive number; every listing has an address). The operators are what you can ask. Our dictionary has a shape, a key pointing to a blob, and two operations, but no rules at all. It will happily store a listing with no address and a price of negative four dollars.

Codd makes a second point in the same paper that's easy to miss. "Many people have the erroneous impression that the hierarchical and network models preceded the relational model," he writes. The hierarchical and network systems came first, and their models were written down afterward, by abstracting from the products; the hierarchic model was abstracted from IBM's IMS. Relational systems went the other way, built on a model that existed first. That's the sense of "data model" I mean in this series. It's not a product. It's the idea a product implements, and you can reason about it before you've picked any software at all.

The idea also has more than one layer. Peter Chen's 1976 paper on the [entity-relationship model](https://www.comp.nus.edu.sg/~lingtw/papers/tods76.chen.pdf) separates "information concerning entities and relationships which exist in our minds" from the data structures that represent them, and both from the "access-path-dependent" structures (indexes, search schemes) underneath. Around the same time, the ANSI/SPARC committee gave the top layer a name, the conceptual schema: "a long-term view of the enterprise independent of its databases or information processing applications" ([NBS SP 500-76](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nbsspecialpublication500-76.pdf), describing the committee's reports). That long-term view is the business's understanding of the world again, and the data model is how it gets written down.

## What exists, and what makes two things the same thing?

Chen's definition of an entity is short: "An entity is a 'thing' which can be distinctly identified." The hard part is "distinctly identified," and the home-search app runs into it right away.

What's the thing in our app: a home, or a listing? They sound like the same thing until a house sells in 2019 and comes back on the market today. Now there's one house and two listings, each with its own ID, its own asking price and its own open houses. If the app keys everything by listing ID, the house's history splits in two. A buyer who saved it in 2019 has saved a listing that no longer exists, and the app can't tell whether today's listing is a price drop on a house it knows about or a house it's never seen. Key everything by home instead and you have the opposite problem: you need a reliable way to decide that two listings are the same house, and an address that's typed slightly differently each time won't give you one.

Neither choice is wrong, and Chen says so. In a footnote he points out that some people may treat a marriage as an entity and others as a relationship between two people, and calls that "a decision which has to be made" by whoever designs the database, "so that the distinction is suitable for his environment." William Kent spent a whole book, [_Data and Reality_](https://www.bkent.net/Doc/darxrp.htm) (1978), on how slippery that decision gets, and his verdict is the one I keep coming back to: "Data models are tools. They do not contain in themselves the 'true' structure of information."

So the first question isn't which database to use. It's what your business believes exists, and what makes two of them the same. Get that wrong and every later question, from price history to saved homes, is answered about the wrong thing.

## How are things related?

Once you know what exists, the relationships between those things decide a lot of the shape.

Some relationships are one-to-many and owned. A listing has rooms, photos and open houses, and each of those belongs to exactly one listing. That's a tree, and a tree is what a document database like [MongoDB](https://www.mongodb.com/docs/manual/core/document/) stores: a document whose values can be "other documents, arrays, and arrays of documents." The listing and everything it owns live together, and MongoDB makes a write to one document [atomic](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/), so a price cut and its line in the price history land together or not at all.

Other relationships are many-to-many. A buyer saves many homes, and a home is saved by many buyers. A tree can't hold that without repeating something. Put saved homes inside each buyer and a home's details are copied into every buyer who saved it; put buyers inside each home and the same buyer is copied across every home. This is an old problem. In ["What Goes Around Comes Around"](https://people.cs.umass.edu/~yanlei/courses/CS691LL-f06/papers/SH05.pdf), Michael Stonebraker and Joseph Hellerstein walk through IBM's IMS, a hierarchical database from the 1960s, and its first two problems are exactly these: "Information is repeated," which "offers the possibility for inconsistent data," and "Existence depends on parents," so a part nobody currently supplies can't be stored at all. (In our app: a home nobody has listed can't exist in a tree of listings.) Their second lesson is blunt: "Tree structured data models are very restrictive."

Codd's relational model was the way out. A many-to-many relationship gets its own table, `saved_homes`, with one row per buyer per home, and a [join](https://www.postgresql.org/docs/current/tutorial-join.html) puts the pieces back together when you ask: every home this buyer saved, at today's price. Nothing is copied, so nothing can disagree.

Documents bring the tree back, and Stonebraker and Andrew Pavlo's 2024 sequel, ["What Goes Around Comes Around... And Around..."](https://db.cs.cmu.edu/papers/2024/whatgoesaround-sigmodrec2024.pdf), isn't shy about it: "Document DBMSs are essentially the same as object-oriented DBMSs from the 1980s and XML DBMSs from the late 1990s." The problems with storing data pre-joined date back to the 1970s, they write: "if the join is not one-to-many, then there will be duplicated data." That's a fair warning, but it's also a test you can apply. If the relationships inside a record really are one-to-many and owned, a tree fits them. The trouble starts when a many-to-many relationship gets forced into one. In the home-search app, a listing's rooms and open houses belong inside the listing's document, but the buyers who saved it don't. Copy the listing into every buyer who saved it instead, and a price drop means finding and updating every copy; miss one, and that buyer is still looking at last week's price.

## Do you model the world or the questions?

So far I've been modelling the world: what exists and how it relates. There's a whole school of database design that starts somewhere else.

The DynamoDB docs put the contrast plainly. "For an RDBMS, you can go ahead and create a normalized data model without thinking about access patterns," they say, but "you shouldn't start designing your schema for DynamoDB until you know the questions it will need to answer" ([AWS](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-general-nosql-design.html)). The Cassandra docs go further: "you don't start with the data model; you start with the query model" ([Cassandra](https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/data-modeling_rdbms.html)). You list the questions first and lay the data out so each one is a single fast lookup.

Redis is a small, clear example of the query-first approach. "Which homes did the most buyers save this week?" is a question you know you'll ask, so you keep a [sorted set](https://redis.io/docs/latest/develop/data-types/sorted-sets/) with one member per listing, scored by its saves, and Redis keeps it in order as saves arrive. The ten most-saved homes come back from `ZRANGE saved_this_week 0 9 REV` without your app reading a single listing. The catch is that the answer is only that fast for the question you designed it around. "Which three-bedroom homes in Austin are under $600,000?" was never planned for, and Redis has no way to ask it.

That's the trade in one sentence: query-first makes known questions cheap and unknown questions expensive, and entity-first makes every question possible and leaves the database to work out how fast. Codd's 1970 paper was an argument for the second. Its abstract opens with "Future users of large data banks must be protected from having to know how the data is organized in the machine," and a relational query says what it wants and leaves the how to the database. So the question to ask yourself is how well you know your questions. A buyer's search filters change every time the product team has a new idea, which argues for the world. A leaderboard of saved homes is the same question every day, which argues for the query. Most apps have both kinds of questions, and this is why almost all applications end up using a blend of different databases for different use cases, based on the requirements.

## Where do the rules live?

Codd's third component, the integrity rules, is the one people most often skip, and it's where the cost to future engineers is easiest to see.

Say the business rule is that every listing has a price above zero. You can put that rule in the database. Postgres lets you declare [`price numeric CHECK (price > 0)`](https://www.postgresql.org/docs/current/ddl-constraints.html), and "if a user attempts to store data in a column that would violate a constraint, an error is raised." Every program that writes a listing, now or in ten years, runs into the same rule, whether or not its author has heard of it.

Or you can put the rule in application code, in the service that imports listings. That works until a second service starts writing listings, say a tool for fixing bad data by hand, written three years later by an engineer who never saw the first one. The rule is now one person's memory away from being broken, and when it breaks, the bad price is already in the data, where every service that reads it will trust it.

John Ousterhout has a name for the better design in [_A Philosophy of Software Design_](https://web.stanford.edu/~ouster/cgi-bin/book.php): a deep module, one that hides a lot of work behind a simple interface so that the people using it don't have to know about that work. A database that enforces the price rule is deep in exactly that sense. Every writer gets the rule for free just by inserting a row, and nobody has to remember it. Put the rule in the importer instead and the database becomes shallow, and every caller, present and future, is responsible for knowing a rule it may never have heard of. So the lesson I'd take well beyond databases is to never enforce a business rule for a shared resource on the caller's side, even when you're the only caller today. You won't be the only one forever, and the next caller won't know to look.

Not every database wants to hold your rules, and that's a deliberate choice, not an oversight. MongoDB uses a [flexible schema](https://www.mongodb.com/docs/manual/core/schema-validation/): "by default, documents in a collection don't need the same fields or data types," and you add validation once your schema settles. SQLite will, by default, [store text in a column declared INTEGER](https://www.sqlite.org/flextypegood.html) unless you ask for a STRICT table. Flexibility is useful while you're still finding out what exists. The question is whether you ever go back and write the rules down, and where.

## Is the truth the current state, or what happened?

What's a listing's price? The obvious answer is a single number, the price right now. Every model so far stores the current state: change the price and the old one is gone.

But the buyer who saved that home doesn't care much about the current price. They care that it dropped, and when, and by how much. Overwrite the price and the drop is gone with it. The other answer is to store what happened: listed at $625,000, dropped to $599,000, went under contract. The current price is then something you work out from the history, not the other way round.

[Kafka](https://kafka.apache.org/intro) is built on that second answer. Its unit is an event, which "records the fact that 'something happened,'" and events are appended to a topic and read back in order, each reader keeping its own place as an offset, "just a single integer" ([design docs](https://kafka.apache.org/44/design/design/)). An alerts service reads every price drop and tells the buyers who saved that home; the search page reads the same events to keep its listings current; and either one can "deliberately rewind back to an old offset and re-consume data" after a bug. What Kafka won't do is tell you which three-bedroom homes in Austin are under $600,000 right now. For that, someone has to read the events and build the current state somewhere else.

State and history aren't rivals, and plenty of databases keep both: Postgres, from Part 1, answers queries from its tables and writes every change to its log first. That log gets its own post ([Part 4](/blog/in-what-order-did-things-happen)).

## So how do you choose?

There's no checklist that picks a data model for you, but there is a habit, and it's from Ousterhout's book again. He calls it "the 'design it twice' principle": it's easier to see what matters most when you have more than one option to choose among. For a data model, that means sketching at least two before you build either. Model the home-search app around listings, then again around homes with listings underneath. Walk each sketch through the questions above: what exists, how it relates, which questions you know and how often new ones are likely to show up, where the rules live, and whether you need the current state, the history or both. The sketch that answers more of them, with less code around it, is the one to build.

You'll still get it wrong in places, because the business will change its mind about what's true and you'll learn more about the "world". The point of designing it twice isn't to get it perfect. It's to get it a little more right, and in the data model, a little more right compounds for as long as the business runs on it.

Whatever model you pick, it's a set of promises: this shape, these rules, these questions answered. None of them are worth much if the data disappears when the process does, and our toy database still lives entirely in memory. That's where [Part 3](/blog/how-do-bytes-survive-a-crash) picks up: how do bytes survive a crash?
