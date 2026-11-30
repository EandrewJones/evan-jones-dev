---
title: "CambiumDB"
role: "Author (early development)"
github: "https://github.com/EandrewJones/cambiumdb"
active: true
priority: 0
categories:
  - "Rust"
  - "Byzantine Fault Recovery"
  - "DDIL / Edge Networks"
  - "Adversarial Simulation"
  - "Data Provenance"
  - "Object Storage"
---

CambiumDB is shared storage for writers you can't fully trust: field nodes on degraded, intermittent networks (DDIL) and AI agents writing to a common memory. It doesn't try to stop a Byzantine writer at the door, which isn't possible without a quorum. Instead it's designed to recover: every operation records what it read, so when a node is found to be compromised, CambiumDB can trace everything that depended on its data, quarantine it, and replay the clean history.

Under the hood it keeps an append-only log on an S3-compatible bucket, with one writer per namespace and exactly-once operations, and a deterministic simulator injects network faults and adversarial actors to measure how well recovery actually works.

It started as a side project inspired by a use case at Homa, but we ended up going a different direction and CambiumDB didn't fit.
