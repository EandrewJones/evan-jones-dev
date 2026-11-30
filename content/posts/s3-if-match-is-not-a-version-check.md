---
title: "S3 If-Match Is Not a Version Check"
description: "An S3 ETag identifies content, not a write. Why that let two CambiumDB writers both win the same commit, and how framing each write with a nonce fixed it."
publishedAt: "2026-12-15"
series: "Commit protocols"
seriesPart: 3
categories:
  - "Distributed Systems"
  - "CambiumDB"
  - "Rust"
---

_Part 3 of a series on commit, written while building [CambiumDB](https://github.com/EandrewJones/cambiumdb). Part 1: [What Is a Commit, Really?](/blog/what-is-a-commit) Part 2: [Commit Protocols: A Literature Tour](/blog/commit-protocols-a-literature-tour)._

In [part 1](/blog/what-is-a-commit) I argued that any store with a conditional write can hold a commit. That's true. This post is about the fine print: a conditional write is only as good as the thing it compares. I found that out the hard way.

## The setup

The first version of CambiumDB was a cache in front of S3, and S3 was the commit point. Writing a file went like this:

1. `HEAD` the object to get its current version and ETag.
2. `PUT` the new content with version + 1 and `If-Match: <etag>`.

If another writer got there first, the object's ETag would have changed and S3 would reject the second `PUT` with a 412. One winner, the other told no. That's the conditional-write authority from part 1, exactly as advertised.

Except it wasn't comparing what I thought it was.

## The bug

For a normal (non-multipart) upload, an S3 ETag is an MD5 hash of the object's bytes. It identifies **content**, not **a write**. `If-Match` doesn't ask "has anyone written this object since I read it?" It asks "does this object still have these bytes?" Those are different questions, and the difference breaks fencing in two ways.

**Same-content double commit.** Two writers read ETag E, and both write the same bytes. The first `PUT` lands, and the new ETag is... E, because the bytes are the same. The second writer's `If-Match: E` still passes. Both writers are told they won, and both bump the version.

![The bug: an S3 ETag is a hash of the bytes, so If-Match compares content, not writes. Two writers saving identical bytes both pass, and both win.](/images/content/commit-08-etag-double-commit.svg)

**Content ABA.** Content goes from X to Y and back to X. A writer holding X's old ETag passes `If-Match` against the _new_ X, and overwrites two writes it never saw.

Both break the second promise from part 1: a commit has one answer. Here, two writers each got a "yes" for the same slot.

## Finding it

The test that caught it was boring on purpose: two writers, same content, at the same time, then check that exactly one won. It also mattered _what_ it ran against. [LocalStack](https://github.com/localstack/localstack) 3.0 silently ignores conditional headers, so every conditional test passes against it no matter what. CambiumDB's integration tests now run on [SeaweedFS](https://github.com/seaweedfs/seaweedfs), which enforces them. A backend that ignores preconditions loses updates without any error, so CambiumDB checks for it at startup: it makes two create-only `PUT`s to the same name and refuses to start if the second one succeeds.

## The fix

If the ETag identifies bytes, make every write's bytes unique.

![The fix: frame every stored body with a fresh nonce, so each write's bytes, and therefore its ETag, are unique.](/images/content/commit-09-etag-fix.svg)

Every object CambiumDB stores is now framed: 4 magic bytes, then a fresh 16-byte random nonce, then the content. That's a fixed 20-byte header, stripped on read. Callers never see it, and sizes they get back are content sizes. Framed objects carry a format marker in their S3 metadata. An object without it is treated as legacy and upgraded on its next write. An unknown format value fails closed, as an error, never as garbage.

Now the same content written twice produces two different ETags, and `If-Match` fences the _write_ again.

This only works because nothing else reads the bucket. It's a database's on-disk format, not a public file share. If other tools read those objects directly, a 20-byte header would be a breaking change.

## What I didn't do

The obvious alternative is a distributed lock: take a lock, `HEAD`, `PUT`, release. I rejected it, for the reason in part 2. A lock holder can pause past its lease, and the only thing that can stop a stale writer is a check the storage does. On S3, that check _is_ the conditional write. So a lock would have needed the very fencing that was broken.

I did add an in-process lock per path. It's there only to save wasted round trips when two requests in the same process race. Correctness still comes from the conditional write.

## The bugs it uncovered

Fixing this surfaced more bugs, and they were all the same shape:

- The cache tiers could re-cache an entry after evicting a stale one, bringing old data back.
- One `HEAD` result was shared across tiers, which was itself a race. Each tier now checks for itself.

Every fix had the same root cause: several layers each kept their own idea of the current version, and they drifted apart. By part 1's definition, several things thought they were the authority.

That's the real lesson, and it's why the next post isn't about another patch. It's about stepping back and designing the storage layer a second time, around one owner and one log: _Design It Twice: Cache Tiers vs a Log on Object Storage_.
