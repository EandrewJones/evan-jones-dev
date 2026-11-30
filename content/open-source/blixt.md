---
title: "Blixt"
role: "Former contributor"
organization: "Cloud Native Computing Foundation"
github: "https://github.com/kubernetes-retired/blixt"
active: false
priority: 3
image: "/images/content/blixt.png"
categories:
  - "Rust"
  - "Kubernetes"
  - "eBPF"
  - "Gateway API"
---

An experimental [layer 4](https://en.wikipedia.org/wiki/OSI_model) load-balancer for [Kubernetes](https://kubernetes.io). The control-plane is built using [Gateway API](https://gateway-api.sigs.k8s.io) and written in [Golang](https://go.dev) with [Operator SDK](https://sdk.operatorframework.io/)/[Controller Runtime](https://github.com/kubernetes-sigs/controller-runtime). The data-plane is built using [eBPF](https://www.tigera.io/learn/guides/ebpf/ebpf-xdp/) and is written in [Rust](https://rust-lang.org) using [Aya](https://aya-rs.dev).

Blixt was a Kubernetes SIG project meant to help facilitate the development of the [Gateway API](https://gateway-api.sigs.k8s.io) project and to be a fun and safe place for contributors to contribute and try out newer technologies. It was [archived](https://github.com/kubernetes-retired/blixt) in September 2025.
