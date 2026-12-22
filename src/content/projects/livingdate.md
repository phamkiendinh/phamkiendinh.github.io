---
title: LivingDate
kind: Playful web app
summary: Plan a date as a little game. Build a "quest" of playful steps, send it as a link, and get the answers back as a date "ticket". No server and no account.
hue: 300
order: 10
languages: [JavaScript]
stack: [React 19, Vite, lz-string, localStorage]
highlights:
  - title: The data lives in the link
    text: The whole quest is compressed into the URL fragment, and the answers come back the same way. There is no backend at all.
  - title: Seven kinds of steps
    text: Pick one, this-or-that, riddle locks, a wheel to spin, sliders, open questions and a scratch card.
  - title: English and Vietnamese
    text: The builder and the player each have their own language, and template content comes in both.
draft: true
---

## The idea

Planning a date by text message is dull. LivingDate turns it into a short game: you build a quest of
playful steps, send a link, and the other person plays it on their phone. At the end, they get a link
to send back with their choices laid out as a date "ticket".

## No server, by design

The entire quest is packed, compressed and validated into the URL fragment (`#q=`), and the answers
travel back the same way (`#r=`). Because a fragment is never sent to a server, the app is a static
site that can be hosted anywhere for free. Drafts and opened answers are kept in the browser's local
storage.

## Details

- A codec module packs each step type compactly and validates everything it reads back, so a broken
  or edited link fails safely.
- The player opens in the language the creator chose, whatever the phone is set to, and can still
  switch.
- Tests cover the codec and the summary that turns answers into the plan text.
