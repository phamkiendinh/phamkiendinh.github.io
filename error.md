# Known issues: portfolio site

Reviewed on 2026-12-27 at commit `3b03ff7`. This branch only adds notes: no code was changed and nothing here is fixed yet.

I found no serious problem.

**Tested** = I ran it on a scratch copy and saw it happen. **Read** = found by reading the code, not run.

## Small problems

| Problem | Where | How to fix | Proof |
|---|---|---|---|
| Some details are out of date: "Five games" (the arcade has 29), "Next.js 14" and "React 18" (now 16 and 19), "Spring Boot 3" (now 4) | `index.html` | Update the text, or leave out the version numbers | Read |
| The GitHub button is the only way to get in touch, and visitors can see little there | `index.html:189` | Add an email address you are happy to make public, or LinkedIn | Read |
| No project has a picture or a demo to click | `index.html` | Add one screenshot per project, with made-up data | Read |
| Fonts load from Google, so Google sees the address of every visitor | `index.html:14` | Put the font files in the project | Read |

## Checked and fine

- There are no scripts, forms or cookies, so there is very little to attack.
- No secrets or private data in the files.
- The page works at phone size (390×844) without sideways scrolling.
