# Users and Pain Points: GPU Cloud Platforms

*Research date: 2026-11-23. Scope: users of GPU clouds such as RunPod, Lambda, CoreWeave, Modal and Together AI.*

> **About the evidence.** Reddit blocked our research tool, and searches found no usable Hacker News threads. The evidence comes from surveys (VentureBeat, Pulumi), public user posts on provider forums (Google AI, Hugging Face, Lambda), Trustpilot reviews, independent reviews (SemiAnalysis), and engineering blogs. Many blogs are written by vendors who sell a fix, so they are marked **(vendor)**. Items marked **Weak evidence** need checking with real users.

**Quick glossary**
- **GPU**: the expensive chip that trains and runs AI models. It is billed by the hour or second.
- **Pod / instance**: one rented machine with GPUs, like one frame you "rent" in Figma.
- **Training job**: a long run that teaches a model. It can take hours or weeks.
- **Inference**: running a finished model to answer requests, for example serving a chatbot.
- **OOM (out of memory)**: the job crashes because the model doesn't fit in the GPU's memory (**VRAM**).
- **Spot / preemptible**: cheap GPUs that the provider can take back with seconds of warning.
- **Checkpoint**: a saved copy of training progress, like a version in Figma's version history.
- **Cold start**: the delay while a sleeping server wakes up to answer its first request.

---

## 1. User types (personas)

| | **Maya: ML engineer at an AI startup** | **Dev: Platform / MLOps engineer** | **Sam: Founder / CTO** | **Priya: Researcher / indie builder** |
|---|---|---|---|---|
| **Goal** | Train and fine-tune models quickly | Keep shared GPUs reliable, busy and governed | Ship the product without running out of money | Run experiments cheaply and get results |
| **Daily tasks** | Launch pods, run jobs, read logs, fix OOMs, compare runs | Set quotas, monitor clusters, handle failures, set up autoscaling (adding and removing servers automatically) | Check spend, approve bigger GPU reservations, review spend against the runway (months of money left) | Rent one GPU, run notebooks, often overnight |
| **Cares about** | Speed of iteration, GPU availability, clear errors | Utilization, uptime, guardrails, audit trail | Burn rate, cost per model or customer, no surprises | Low price, simplicity, not losing work |
| **Technical level** | High | Very high | Medium to high, but time-poor | Medium, varies a lot |
| **Bad day** | A job dies 7 hours in with a vague error | A cluster of nodes hangs and nobody knows which one is broken | An invoice comes in at 3x the forecast | Wakes up to a bill worth months of rent |

---

## 2. Top pain points (ranked by how often and how badly they come up)

| # | Pain point | Who feels it most | Strength of evidence |
|---|---|---|---|
| 1 | Idle or forgotten GPUs and surprise bills | Sam, Priya | **Strong** |
| 2 | Poor utilization (paying for GPUs that do little) | Dev, Sam | **Strong** (surveys) |
| 3 | Failed jobs that are hard to debug | Maya, Dev | Medium (vendor plus practitioner) |
| 4 | Capacity shortages ("sold out") | Maya, Sam | Medium to strong |
| 5 | OOM errors and choosing the right GPU | Maya, Priya | Medium |
| 6 | Misleading observability (metrics that look fine but aren't) | Dev, Maya | Medium |
| 7 | Spot interruptions that lose progress | Maya, Priya | Medium (vendor guides) |
| 8 | Inference scaling: cold starts versus paying to keep servers warm | Dev, Sam | **Weak** (mostly vendor) |

### 1. Idle or forgotten GPUs and surprise bills
Users leave GPUs or storage running, or an overnight job costs far more than expected. Budget alerts arrive after the money is spent.
- A student's overnight fine-tune turned into a bill of about £11,550 despite a £5 budget alert. They wanted hard spending stops and "a clear, real time estimate of the costs" ([Google AI forum](https://discuss.ai.google.dev/t/how-a-4-hour-overnight-fine-tune-for-my-boyfriend-became-a-11-550-google-cloud-bill-and-what-i-learned/88535)).
- On Hugging Face, A100s ran for more than 140 hours even though a sleep timer was set, costing over $840: "these charges are financially devastating to me" ([HF forum](https://discuss.huggingface.co/t/urgent-unintended-high-billing-usage-zombie-processes/170826)).
- On RunPod's Trustpilot (about 3.5/5), reviewers complain about paying for storage on stopped pods. RunPod replied that it needs to be "more transparent and proactive with alerts or reminders" ([Trustpilot](https://ca.trustpilot.com/review/runpod.io)).
- RunPod's own guide: it is "easy to forget a running GPU node" ([RunPod, vendor](https://www.runpod.io/articles/guides/cloud-gpu-mistakes-to-avoid)).

### 2. Poor utilization
- 79% of companies running AI in production (172 of 218) say their GPUs are busy "half the time or less" ([VentureBeat, Oct 2026](https://venturebeat.com/ai/ai-bubble-update-79-of-companies-say-their-gpus-sit-idle-at-least-half-the-time-yet-most-plan-new-ai-platforms)). The respondents chose to take part, so the sample may be skewed.
- 44% assign GPU workloads by hand or have no utilization strategy ([ClearML 2025 report, via HackerNoon](https://hackernoon.com/nearly-half-of-enterprises-waste-millions-on-underutilized-gpu-capacity)).
- A claim that average GPU utilization is 5% traces back to Cast AI but couldn't be verified (**weak evidence**) ([TechRadar](https://www.techradar.com/pro/5-utilization-is-a-math-fail-millions-of-gpus-worth-billions-are-mostly-sitting-idle-report-finds)).

### 3. Failed jobs that are hard to debug
- Multi-node jobs (one job spread across several machines) "hang indefinitely without throwing a clear error code" ([Crusoe support](https://support.crusoecloud.com/hc/en-us/articles/46061806112155-NCCL-Hangs-and-Multi-Node-Training-Stalls-Caused-by-Failed-nvidia-fabricmanager)).
- At Databricks, a run failed seven hours in. The cause was one network port that dropped once and recovered ([Databricks](https://databricks.com/blog/how-we-keep-gpus-reliable-across-databricks-ai)).
- CoreWeave says these errors are "symptoms, not causes" ([CoreWeave, vendor](https://coreweave.com/blog/why-distributed-training-fails-at-scale)). In ByteDance data, 42.5% of jobs hit slowdowns from slow machines holding back the rest ([CoreWeave](https://coreweave.com/blog/stragglers-synchronization-and-stalled-gpus-how-enterprise-ai-training-fails-quietly)).

### 4. Capacity shortages
- On Lambda's forum, a user said there had been no capacity "for all GPU instances" for 2-3 days. Staff advised retrying launches until one succeeds ([Lambda forum, 2023](https://deeptalk.lambda.ai/t/lambda-labs-is-out-of-capacity-for-all-instances-how-long-will-this-persist/3899)).
- SemiAnalysis testers "mostly saw sold-out screens" for Lambda on-demand ([ClusterMAX](https://clustermax.semianalysis.com/cloudreview/lambda)). Spheron argues the 2026 shortage is about capacity you can actually book, not a lack of hardware ([Spheron, vendor](https://www.spheron.network/blog/gpu-shortage-2026/)).

### 5. OOM errors and choosing the right GPU
- The usual cause is a "batch size too large for available GPU memory" ([NVIDIA troubleshooting](https://build.nvidia.com/playbooks/fine-tuning/troubleshooting.md)). A batch is how much data the model processes at once.
- Memory needs vary hugely by method. A 70B model needs about 48GB with QLoRA (a memory-saving fine-tuning method) but about 500GB for a full fine-tune ([Lyceum](https://lyceum.technology/magazine/cuda-out-of-memory-fine-tuning-llama)). Users have to work this out themselves before choosing a GPU.

### 6. Misleading observability
Observability means being able to see what your system is doing.
- nvidia-smi, the standard monitoring tool, reports 100% "GPU-Util" if any work ran at all. One test showed 100% while the GPU delivered only 39% of its rated speed ([ITNEXT](https://itnext.io/100-gpu-utilization-39-of-rated-fp16-ce97ba1b88f0); [arthurchiao](https://arthurchiao.art/blog/understanding-gpu-performance)).
- **Design implication:** a simple "% busy" number can mislead both users and an agent.

### 7. Spot interruptions
- Providers give 30 seconds to 2 minutes of warning. A script that isn't prepared "leaves no checkpoint at all" ([Qovery, vendor](https://www.qovery.com/blog/survive-spot-gpu-reclaim-without-losing-training-run); [GKE](https://dev.to/googlecloud/surviving-the-eviction-how-to-build-interrupt-resilient-ai-workloads-on-gke-5581)).

### 8. Inference scaling (weak evidence)
- vLLM (a popular model-serving tool) once took 5 minutes to cold start on RunPod; RunPod got it down to 90 seconds ([RunPod, vendor](https://www.runpod.io/blog/cut-vllm-cold-starts-runpod-serverless)). Keeping servers warm "adds continuous cost" ([PremAI](https://blog.premai.io/9-best-serverless-gpu-providers-for-llm-inference-2026)). We found no direct user complaints.

---

## 3. Jobs-to-be-done

1. When **I leave a job running overnight**, I want to **know the worst-case cost and have it stop at a limit I set**, so I can **sleep without risking a huge bill**.
2. When **a GPU or storage volume has been idle for a while**, I want to **be told and offered a one-click shutdown**, so I can **stop paying for nothing**.
3. When **a job fails or hangs**, I want **a plain-language cause and a suggested fix**, so I can **get it running again in minutes, not hours**.
4. When **I start a new training or fine-tuning run**, I want **a recommended GPU type and count for my model and method**, so I can **avoid OOM errors and overpaying**.
5. When **the GPU I want is sold out**, I want **alternatives, such as another region, GPU type or a waitlist**, so I can **keep my project moving**.
6. When **I use spot GPUs**, I want **progress saved automatically before an interruption**, so I can **get the discount without losing work**.
7. When **I review monthly spend**, I want **to see which team, project or job drove the cost and what was wasted**, so I can **defend the budget and cut the waste**.
8. When **traffic to my model changes**, I want **scaling that balances response time against cost**, so I can **serve users without paying for idle servers**.

---

## 4. Where an agent helps, and where users won't trust it

**What the evidence says about trust**
- Of 510 engineers surveyed, 63% say they trust agents to change production infrastructure. In practice, 62% require approval and only 19% let agents act on their own. The summary: "agents suggest, people approve" ([Pulumi](https://www.pulumi.com/state-of-agentic-infrastructure/)).
- Trust in agents acting without review dropped from 75% to 56% between July and August 2026. The share expecting to keep a human reviewer long-term doubled, from 20% to 42% ([VentureBeat](https://venturebeat.com/ai/the-share-of-enterprises-trusting-ai-agents-to-make-production-changes-on-their-own-has-fallen-from-75-to-56-vb-intelligence-finds)).
- Idle detection can misfire. Data loading or CPU-heavy steps can make a busy job look idle ([BGU HPC docs](https://hpc.bgu.ac.il/docs/general/faq/workspace/browser/stopped.html); [GeekChamp](https://geekchamp.com/how-to-reduce-gpu-cloud-costs-when-ai-jobs-sit-idle/)). An auto-shutdown that kills real work destroys trust quickly. **Weak evidence:** this is an inference from documentation, not from user complaints.
- Users ask for hard limits, not just alerts (see the £11,550 case above).

| Agent helps (low risk, high value) | Users won't trust it to act alone |
|---|---|
| Spotting idle resources and estimating the waste | Terminating pods or deleting storage, because data loss can't be undone |
| Explaining failed jobs from logs | Spending money (reservations, scaling up) without a limit |
| Recommending a GPU size before launch | Restarting a production model server |
| Cost forecasts and "what if" estimates | Changing quotas or permissions |
| Drafting a fix or a config change for review | Any action without an audit trail |

**What users need in order to trust it**
1. **Approval before action.** Default to "suggest, then approve". Let users opt in to automation per rule, for example "auto-stop dev pods after 2 hours idle".
2. **Explanation.** Show what the agent saw, why it acted, the cost impact in dollars, and its confidence.
3. **Undo and safety.** Prefer "stop and snapshot" over "delete". Show what can and can't be undone.
4. **Limits.** Spending caps, scope (dev environments only), and time windows.
5. **Activity log.** A clear record of every agent action and who approved it.

---

## 5. Opportunity areas for an agentic feature

| # | Opportunity | Problem | Who it's for | Value | Risk |
|---|---|---|---|---|---|
| 1 | **Idle and waste watchdog** | Forgotten GPUs and storage drain money | Sam, Priya, Dev | Direct, measurable savings ("$X saved this week") | False "idle" detection kills real work; must snapshot first and ask before acting |
| 2 | **Spend guardrails and cost forecast** | Bills arrive after the damage is done | Sam, Priya | Prevents the worst user stories; builds trust in the platform | A hard cap that stops a critical job at the wrong moment |
| 3 | **Failed-job diagnosis** | Vague errors and hangs waste hours | Maya, Dev | Faster recovery; feels like magic when it's right | A confident but wrong diagnosis; root causes are often hardware |
| 4 | **GPU right-sizing advisor** | OOM errors and over-provisioning (renting more than needed) | Maya, Priya | Fewer failed launches and lower cost | Wrong memory estimates; needs details about the model and method |
| 5 | **Capacity finder** | "Sold out" blocks work | Maya, Sam | Keeps projects moving: other regions, GPU types, or alerts when capacity frees up | Depends on real inventory data; hard to fake convincingly |
| 6 | **Spot safety net** | Interruptions lose progress | Maya, Priya | Cheaper GPUs without the fear | Needs hooks into the user's code; harder to show in a prototype |
| 7 | **Utilization insights** | "100% busy" hides waste | Dev, Sam | Better use of GPUs already paid for | Technical; harder for a newcomer to understand |

**Recommendation for the 4-day prototype:** combine **#1 (idle watchdog)** and **#2 (spend guardrails)** into one "Cost Guardian" agent. It has the strongest evidence, is easy to show with mock data, and is a natural fit for the trust patterns above: suggest, approve, snapshot, undo, and activity log.
