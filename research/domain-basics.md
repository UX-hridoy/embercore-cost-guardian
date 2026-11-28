# AI Cloud Infrastructure: Domain Basics

_Research for the agentic feature project. Prices checked on **2026-11-23**. GPU prices change often, so treat them as a snapshot for realistic mock data, not as facts to show real users._

---

## 1. What "AI cloud infrastructure" is, and why it exists

- **GPU (Graphics Processing Unit):** a chip that does thousands of small calculations at once. AI models need exactly that kind of math, so GPUs are the "engine" of AI.
- **AI cloud infrastructure:** companies (RunPod, Lambda, CoreWeave, Modal, plus AWS/GCP/Azure) that own huge data centers full of GPUs and **rent** them out by the second or hour.
- **Why rent instead of buy?** A top GPU server (8 GPUs) costs hundreds of thousands of dollars, is often sold out, and needs special power and cooling. Renting is like using Figma in the browser rather than buying a render farm: pay only while you use it.

Three main things people do with rented GPUs:

| Activity | Plain-English meaning | Typical shape |
|---|---|---|
| **Training** | Teaching a model from scratch on huge data | Days to weeks, many GPUs, very expensive |
| **Fine-tuning** | Taking an existing model and adjusting it with your own data (like editing a template instead of drawing from scratch) | Hours to a day, 1–8 GPUs |
| **Inference / serving** | Running a finished model to answer requests (every ChatGPT reply is inference) | Runs all the time, must be fast, traffic goes up and down |

---

## 2. Building blocks a user deals with

### GPU types (NVIDIA dominates this market)

| GPU | Memory (VRAM) | When it's used |
|---|---|---|
| **B200** (Blackwell, newest widely sold) | ~180–192 GB | Largest training jobs and biggest models; most expensive |
| **H200** | 141 GB | Like H100 but more memory; big-model inference |
| **H100** | 80 GB | The industry "workhorse" for training and serious inference |
| **A100** | 40 or 80 GB | Previous generation; cheaper, still common for fine-tuning |
| **L40S** | 48 GB | Mid-range; inference, image generation, small fine-tunes |
| **A10 / L4 / T4** | 16–24 GB | Budget inference, small models, testing |
| **RTX 4090** | 24 GB | Consumer card; cheap experiments (mostly "community" clouds) |

- **VRAM (video memory):** the GPU's own working memory. Think of it as the artboard size: the model plus its data must fit on it, or the job crashes.
- **SXM vs PCIe:** two ways a GPU plugs into the server. SXM is faster for multi-GPU work and costs more.

### Compute and setup

- **Instance / VM (virtual machine) / pod:** one rented computer with 1–8 GPUs attached. Different providers use different words for the same idea. RunPod says "pod", Lambda says "instance".
- **Cluster:** many GPU machines wired together with very fast networking so they act as one big machine. Used for large training.
- **Container:** a sealed box holding the code plus everything it needs to run, so it behaves the same anywhere. Like a Figma component: packaged once, reused everywhere.
- **Image (container image):** the saved template a container starts from (e.g. "PyTorch 2.x + CUDA").
- **Job:** a single piece of work with a start and an end (e.g. "fine-tune this model for 3 hours"). It has a status: queued → running → succeeded / failed / cancelled.
- **Serverless GPU endpoint:** you hand over the model, and the provider starts GPUs only when requests arrive, then shuts them down. You pay per second of actual work. A cost trap: a **cold start** (the delay while a GPU wakes up and loads the model) can take seconds to minutes.
- **Autoscaling:** automatically adding or removing GPUs as traffic changes. "Scale to zero" means no GPUs, and no cost, when idle.

### Capacity types (how you rent)

| Type | What it means | Price | Risk |
|---|---|---|---|
| **On-demand** | Rent now, stop anytime | Full list price | May be sold out |
| **Spot / interruptible** | Leftover capacity at a discount | Often 30–70% cheaper (uncertain: varies widely) | Provider can take it back with short notice (AWS gives a [2-minute warning](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-instance-termination-notices.html)) |
| **Reserved / committed** | Commit to months or years | Big discount | Pay whether you use it or not |

### Other things

- **Storage / volumes:** disks attached to the machine. A **container disk** is erased when the machine stops. A **persistent volume / network storage** survives. Storage is billed even when GPUs are off.
- **Region:** the physical data center location (e.g. US-East, EU-West). This affects speed, price, data-privacy rules and GPU availability.
- **Quota:** the maximum GPUs an account is allowed to use (e.g. "8 H100s max"). New accounts often start low. Hitting a quota blocks launches.

---

## 3. How billing works

- **Per-second or per-hour billing:** RunPod pods and Modal both bill **per second** ([RunPod](https://www.runpod.io/pricing), [Modal](https://modal.com/pricing)).
- **GPU-hour:** one GPU running for one hour. 8 GPUs × 3 hours = 24 GPU-hours. This is the core unit of cost.
- **Idle cost:** a running GPU costs the same whether it's working or sitting idle. This is the #1 source of waste.
- **Storage:** charged per GB per month. RunPod charges $0.10/GB/mo for a volume while running and $0.20/GB/mo while idle, and network storage from $0.05–0.07/GB/mo ([RunPod](https://www.runpod.io/pricing)).
- **Egress:** a fee for moving data out of the provider's network. Big clouds (AWS/GCP/Azure) charge for it. Many GPU-specialist clouds advertise low or zero egress fees. The pricing pages checked here don't state an egress fee (**uncertain**).
- **Hidden extras:** Modal keeps containers alive 60 seconds after the last request by default, and that time is billed. Choosing a specific region costs 1.15–1.75× the base price ([Modal](https://modal.com/pricing)).

### Current on-demand prices (per GPU, per hour, checked 2026-11-23)

| GPU | RunPod Secure Cloud | RunPod Community Cloud | Lambda (1× instance) | Modal (serverless) |
|---|---|---|---|---|
| B200 | $7.99 | $5.98 | $7.99 | $6.25 |
| H200 | $5.29 | $3.59 | not listed | $4.54 |
| H100 SXM | $4.39 | $2.69 | $4.89 (8×: $4.59) | $3.95 |
| A100 80GB | $2.19 (SXM) | $1.39 | $3.19 (8× only) | $2.50 |
| L40S | $1.09 | $0.79 | — | $1.95 |
| RTX 4090 / A10 | $0.89 (4090) | $0.34 (4090) | $1.29 (A10) | $1.10 (A10) |

Sources: [runpod.io/pricing](https://www.runpod.io/pricing), [lambda.com/pricing](https://lambda.com/pricing), [modal.com/pricing](https://modal.com/pricing). Modal hourly prices are calculated as the per-second price × 3,600. The Lambda multi-GPU column mapping is our reading of their page (slightly **uncertain**). RunPod serverless is pricier than its pods (H100 about $5.89/hr), because you pay for convenience and scale-to-zero.

**Rule of thumb for mock data:** H100 ≈ $2.70–4.90/hr, A100 80GB ≈ $1.40–3.20/hr, L40S ≈ $0.80–1.95/hr, B200 ≈ $6–8/hr. An 8× H100 node left on overnight (12 h) costs about $260–470.

---

## 4. Key metrics users watch

| Metric | What it is | Healthy | Wasteful / alarming |
|---|---|---|---|
| **GPU utilization** | % of time the GPU is busy computing | Training: 80–95%+. Inference: 40–80% (spiky) | < 10–20% for a long time = paying for idle |
| **VRAM usage** | How full the GPU memory is | 60–90% | ~100% → out-of-memory crash risk. < 30% → GPU is too big for the job |
| **Temperature** | Chip heat | ~40–80 °C | > 85 °C sustained → throttling (auto slow-down) **(uncertain: limits vary by model)** |
| **Power draw** | Watts used, against the card's max (H100 SXM up to ~700 W) | Near max while training | Near idle-level watts on a "running" job |
| **Job status** | queued / running / succeeded / failed | — | Failed, or stuck in "queued" |
| **Queue time** | Wait before a job starts | Seconds to minutes | Hours = capacity shortage |
| **Throughput** | Work done per second, e.g. **tokens/sec** (a token ≈ ¾ of a word) | Depends on model; tens to thousands of tokens/sec per GPU | Sudden drops |
| **Latency** | Time to answer one request. **TTFT** = time to first token | Chat: TTFT < ~0.5–1 s | Multiple seconds; cold starts |
| **Error rate** | % of failed requests | < 0.1–1% | > 1–5% |
| **Cost** | $/hour, $/day, month-to-date vs budget | Within budget | Spend climbing while utilization is low |

**Reality check on waste:** utilization is low across the industry. In a VentureBeat survey, ~80% of enterprises running AI in production said their GPUs sit idle at least half the time ([VentureBeat](https://venturebeat.com/ai/ai-bubble-update-79-of-companies-say-their-gpus-sit-idle-at-least-half-the-time-yet-most-plan-new-ai-platforms)). Cast AI's 2026 telemetry across 23,000 Kubernetes clusters found an average GPU utilization of about **5%** ([TechRadar](https://www.techradar.com/pro/5-utilization-is-a-math-fail-millions-of-gpus-worth-billions-are-mostly-sitting-idle-report-finds)). That figure covers big-cloud Kubernetes only, so it may not represent every user.

---

## 5. Workload lifecycle, and where it goes wrong

1. **Provision:** pick a GPU type, count, region, image and storage, then launch. _Goes wrong:_ GPU sold out in that region, quota too low, wrong GPU picked (too small means a crash, too big means waste).
2. **Run:** the job or server starts. _Goes wrong:_ **OOM (out-of-memory)** error when the model doesn't fit in VRAM, bad config or code crashes, slow cold starts, data still downloading while the GPU sits idle.
3. **Monitor:** watch utilization, logs (the running text record of what the program did), cost and errors. _Goes wrong:_ nobody watching, so a stalled job burns money for hours.
4. **Scale:** add or remove GPUs as needed. _Goes wrong:_ scaling up is too slow during traffic spikes, or scaling down never happens.
5. **Stop / clean up:** shut down and save results. _Goes wrong:_ forgetting to stop (the classic "left it on all weekend" bill), orphaned storage volumes still billing, results not saved before the machine is deleted.

**The most common pains, ranked by how often they cost money:**
- Idle GPUs left running (the biggest single waste)
- Cost overruns with no budget alert
- Spot interruptions killing long jobs that have no **checkpoint** (a saved progress snapshot, like auto-save)
- Out-of-memory crashes, then a retry on a bigger, pricier GPU
- Capacity shortages: the GPU you want isn't available
- Failed jobs that are discovered late

---

## 6. Glossary

| Term | Meaning |
|---|---|
| **GPU** | Chip that does many calculations in parallel; the engine of AI |
| **VRAM** | The GPU's own memory; the model must fit in it |
| **Instance / VM / Pod** | One rented machine with GPUs attached |
| **Node** | One physical server in a cluster (often 8 GPUs) |
| **Cluster** | Many nodes networked together to act as one |
| **Container** | Sealed package of code and dependencies |
| **Image** | Saved template a container starts from |
| **Job** | One unit of work with a start, an end and a status |
| **Training** | Teaching a model from data |
| **Fine-tuning** | Adjusting an existing model with your own data |
| **Inference / serving** | Running a trained model to answer requests |
| **Endpoint** | A web address where a served model receives requests |
| **Serverless** | Provider starts and stops GPUs per request; pay per second used |
| **Cold start** | Delay while an idle serverless GPU wakes up and loads the model |
| **Autoscaling** | Automatically adding or removing GPUs with demand |
| **On-demand** | Pay-as-you-go, full price, stop anytime |
| **Spot / interruptible** | Discounted spare capacity that can be taken back |
| **Reserved** | Discounted capacity committed for months or years |
| **GPU-hour** | One GPU used for one hour; the core billing unit |
| **Egress** | Data leaving the provider's network; sometimes billed |
| **Quota** | Max resources an account is allowed to use |
| **Region** | Physical data center location |
| **OOM** | "Out of memory": the job crashed because VRAM ran out |
| **Checkpoint** | Saved snapshot of training progress, for resuming after a crash |
| **Tokens/sec** | Speed of a language model; a token ≈ ¾ of a word |
| **TTFT** | Time to first token; how fast a reply starts appearing |
| **Utilization** | % of time the GPU is actually busy |
| **Throttling** | Automatic slow-down when a chip runs too hot or power-limited |
