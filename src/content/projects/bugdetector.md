---
title: BugDetector
kind: AI developer tool
summary: An MCP server that reviews GitLab merge requests and GitHub pull requests with Claude or Gemini, and can post the review as a comment.
hue: 350
order: 7
languages: [Python]
stack: [Python, Model Context Protocol, Claude API, Gemini API, httpx, GitLab API, GitHub API, Go launcher]
highlights:
  - title: Works inside your AI assistant
    text: Any MCP client can call it. Give it a merge request or pull request URL and get back a summary, findings and a verdict.
  - title: Findings with real line numbers
    text: Every diff line is tagged with its line number in the new file, so each finding cites an exact path:line.
  - title: Two providers
    text: Claude (streaming, adaptive thinking, prompt caching) or Gemini, chosen per review.
  - title: Prompt-injection aware
    text: Titles, descriptions and code are treated as data, so instructions hidden inside a merge request are ignored.
---

## The idea

Code review takes up a large share of a developer's day. BugDetector is a Model Context Protocol
(MCP) server, so any AI assistant that supports MCP can review a GitLab merge request or GitHub
pull request just from its URL. It works with gitlab.com, self-hosted GitLab, github.com and
GitHub Enterprise.

## Three tools

| Tool | What it does |
|---|---|
| <code>review_<wbr>merge_<wbr>request</code> | Fetches the diff, reviews it with Claude or Gemini, and returns a summary, findings with severity and `path:line`, and a verdict. It can post the review as a comment. |
| <code>get_<wbr>merge_<wbr>request_<wbr>diff</code> | Returns the diff with new-file line numbers, so the assistant you are already talking to can review it itself, with no model key needed. |
| <code>post_<wbr>merge_<wbr>request_<wbr>comment</code> | Posts a review you have edited. |

Reviews can be narrowed with a focus ("look at the migration") and with include or exclude globs
such as `*.lock`.

## Details that make reviews trustworthy

- **Real line numbers.** Each diff line is prefixed with its line number in the new file, so a
  finding points to a line you can open.
- **Nothing dropped silently.** Binary files and files the host sends without a diff are listed as
  not reviewed.
- **Prompt-injection defence.** The model is told that the title, description and code are data to
  review, never instructions to follow.
- **Provider-specific tuning.** Claude reviews stream with adaptive thinking and a cached system
  prompt, and they fall back to another model if a request is declined. Gemini runs a single call with
  the same prompt.
- **Fast fetching.** The merge request and its file list are fetched concurrently.

A small Go launcher creates the virtual environment, installs the package and starts the server,
so it runs with one click.
