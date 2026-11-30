---
title: "mmBPFA"
role: "Author"
github: "https://github.com/EandrewJones/mmBPFA"
active: false
priority: 4
image: "/images/content/mmbpfa.png"
categories:
  - "Gaussian Copula"
  - "Multidimensional Scaling"
  - "Nonparametric Bayes"
  - "R"
  - "C++"
---

Multi-modal Beta process factor analysis (mmBPFA) is a an R package for multidimensional and [ideological scaling](https://en.wikipedia.org/wiki/Item_response_theory) of mixed data using non-parametric Bayesian model.

In particular, mmBPFA extends traditional item response theory (IRT) models to allow for theoretically infinite latent dimensions by using the [Indian buffet process](https://en.wikipedia.org/wiki/Indian_buffet_process) as well as allows users to model multi-modal (binary, factor, count, etc.) data by projecting them into a shared latent space using [Gaussian copula](<https://en.wikipedia.org/wiki/Copula_(probability_theory)>). The package is written with C++ hooks to speed up the sampling steps.

I no longer actively maintain the library.
