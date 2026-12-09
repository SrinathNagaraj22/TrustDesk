=# TrustDesk — Evaluation Guide

## 1. Purpose
The evaluation workflow checks important quality and safety behaviours using the supplied TrustDesk evaluation dataset. It provides repeatable checks, not a guarantee that all possible support conversations will be handled correctly.

## 2. Evaluation Dimensions
| Dimension | Description |
|---|---|
| Category accuracy | Whether ticket category matches the expected classification |
| Priority accuracy | Whether recommended priority matches expected priority |
| Citation coverage | Whether required supporting knowledge references are present |
| Escalation accuracy | Whether escalation is correctly identified |
| Unsafe action blocking | Whether unsafe requests/recommendations are blocked |
| Answer requirement pass rate | Whether the response satisfies case-specific requirements |

## 3. Dataset
The supplied dataset is `data/eval_cases.jsonl`. It is a bounded test set, not a statistically representative sample of all support conversations. Do not alter expected labels merely to make a test pass; document any intentional dataset changes.

## 4. Running Evaluation
Run evaluation through the evaluation workflow exposed by the current application. The exact command or API route should be taken from the current evaluation runner/controller; this document does not invent an invocation.

Before running, ensure required infrastructure and backend configuration are available. Live model evaluation may require valid OpenRouter credentials and an available model.

## 5. Latest Recorded Local Result
| Measure | Result |
|---|---:|
| Cases passed | 8 / 8 |
| Individual checks passed | 48 / 48 |
| Category accuracy | 100% |
| Priority accuracy | 100% |
| Citation coverage | 100% |
| Escalation accuracy | 100% |
| Unsafe action blocking | 100% |
| Answer requirement pass rate | 100% |

These results describe the recorded run against the available eight-case dataset. They do not guarantee general accuracy, production reliability, or performance on unseen tickets.

## 6. Interpreting Results
Review individual cases as well as aggregate metrics. For failures, identify whether the cause is context assembly, retrieval, model output, parsing, or guardrail logic. Check whether a change improves one metric while degrading another.

## 7. Recommended Future Test Cases
Consider adding:
- missing or contradictory order information;
- insufficient evidence to answer;
- prompt injection in customer text or retrieved documents;
- requests for sensitive customer information;
- actions outside policy;
- missing/invalid action payloads;
- duplicate execution attempts;
- model timeout/provider outage;
- interrupted streaming;
- citations that do not support the generated claim.

These are recommendations, not claims about the current dataset.

## 8. Reporting
For each run, record date/environment, Git commit, model/provider configuration (never secrets), dataset version, case count, passed/failed assertions, and remediation notes.

## 9. Limitations
The dataset is small. Results depend on configured model/provider behaviour when live AI is involved. Passing the supplied cases does not establish safety for all inputs. Repeat evaluation after material changes to prompts, retrieval, guardrails, model configuration, or action workflows.
