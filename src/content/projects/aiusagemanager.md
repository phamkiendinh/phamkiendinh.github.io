---
title: AIUsageManager
kind: AI cost tracking
summary: A Python library, CLI and local dashboard that tracks, prices and budgets LLM token usage across Anthropic, OpenAI and Gemini.
hue: 228
order: 8
languages: [Python]
stack: [Python (standard library only), SQLite, Vanilla JS dashboard, Go launcher]
highlights:
  - title: One line to track
    text: Wrap an Anthropic, OpenAI or Gemini client, and every call, including streams and async calls, is recorded and priced.
  - title: Budgets that can block
    text: Daily to monthly budgets by project, model or user. Warn at 80%, or stop calls before they are sent once the budget is used up.
  - title: Predict and optimise
    text: Predicts a prompt's output tokens and cost from your own history, and suggests cheaper prompts that keep the meaning.
  - title: Claude Code import
    text: Reads Claude Code session logs, so you can see what your coding sessions cost. Safe to run again without double-counting.
cover:
  src: ../../assets/projects/aiusagemanager/dashboard-dark.png
  alt: AIUsageManager dashboard in dark mode, showing spend, tokens, requests and a daily spend chart by model
gallery:
  - src: ../../assets/projects/aiusagemanager/budgets-models.png
    alt: Budget progress bars, spend by project, and a per-model table of tokens, latency and cost
    caption: Budgets with warn or block actions, spend by project, and a cost breakdown per model.
  - src: ../../assets/projects/aiusagemanager/dashboard-light.png
    alt: The same dashboard in light mode
    caption: Light mode. All screenshots use synthetic demo data.
---

## The idea

LLM bills add up quietly. AIUsageManager records every call your code makes, prices it (Anthropic list
prices are built in, and others take one command to add), and shows where the money goes. You can also set budgets that warn you or stop calls
outright. It needs only the Python standard library.

## Tracking without changing your code

Wrap an SDK client once, and everything else passes through untouched. Sync, async and streamed
calls are all recorded. For streamed OpenAI chat completions, it asks the API to include usage so
nothing is missed. Failed calls are recorded too, and the exception is re-raised. Calls can be
tagged by project, user and feature for reporting.

## Normalising tokens across providers

Anthropic reports input tokens without cached tokens. OpenAI and Gemini include cached tokens in their
prompt counts. AIUsageManager converts both into one form: uncached input, cache reads and cache
writes stored separately, and output that includes reasoning tokens. Reasoning tokens are never
charged twice.

## Budgets, predictions and suggestions

- **Budgets** by period, project, model or user, measured in dollars or tokens. Warning budgets alert
  at 80%. Blocking budgets raise an error *before* a request is sent once the limit is reached.
- **Predict** counts input tokens from the prompt. Output tokens are predicted from your own history:
  the most specific scope with at least five calls, narrowed to similar prompt sizes, reported as a
  median with a 10th-to-90th percentile range.
- **Optimise** rewrites a prompt without changing its meaning (JSON minify, whitespace, optionally
  repeated paragraphs), and lists priced suggestions, separating free savings from trade-offs.

## The dashboard

`ai-usage-manager dashboard` serves a single self-contained page from the standard library's HTTP
server. It shows spend over time, breakdowns, budget progress and unpriced models, in light and
dark mode. The CLI also covers summaries, CSV export and import, manual entries, repricing and
purging old data.
