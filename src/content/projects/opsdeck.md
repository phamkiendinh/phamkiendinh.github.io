---
title: OpsDeck
kind: DevOps console
summary: A private ops console that runs on your own computer. Live server monitoring, split SSH terminals and a database client in one app, behind an encrypted vault.
hue: 205
order: 5
languages: [TypeScript]
stack: [TypeScript, Next.js 16, React 19, WebSocket, ssh2, xterm.js, PostgreSQL, MySQL, SQLite, AES-256-GCM]
highlights:
  - title: Agentless monitoring
    text: Live CPU, memory, disk, network and top processes for every SSH host, read from /proc over SSH. Nothing is installed on the servers.
  - title: Split SSH terminals
    text: Up to five panes, with multi-exec (one command to every pane) and broadcast typing.
  - title: Database client
    text: PostgreSQL, MySQL/MariaDB and SQLite, optionally through an SSH tunnel, with a query editor, inline CRUD and table structure.
  - title: Encrypted vault
    text: Hosts, keys and connections are encrypted with AES-256-GCM under a key derived from a master password with scrypt.
---

## The idea

Day-to-day server work usually means three separate tools: a monitoring dashboard, an SSH client and
a database client. OpsDeck puts all three in one local web app, with all secrets in one encrypted
file on your own machine.

## Three tools in one

- **Monitoring:** CPU, memory, disks, network, load and top processes for each SSH host and for this
  computer. It reads `/proc` over SSH, so no agent is installed. It works on any Linux, including
  BusyBox.
- **Terminals:** 1 to 5 split xterm.js terminals over a WebSocket. Multi-exec sends one command to
  every pane in a group, and broadcast typing mirrors your keystrokes. Sessions stay open while you
  switch pages.
- **Databases:** PostgreSQL, MySQL/MariaDB and SQLite, optionally through an SSH tunnel. It has a
  query editor with history, cancel and CSV export, inline editing with filters and paging, and a
  table view with columns, indexes, constraints, DDL and storage sizes.

## Security decisions

A tool that stores SSH keys and database passwords is a valuable target, so the design starts there:

- **Local only.** It listens on `127.0.0.1` and refuses requests addressed to any other host name,
  which blocks DNS-rebinding attacks from web pages.
- **Encrypted at rest.** Everything is stored in one vault file, encrypted with AES-256-GCM under a
  scrypt-derived key. Secrets are never sent back to the browser.
- **Auto-lock.** After 30 idle minutes it closes every terminal and database connection and forgets
  the key.
- **Trust on first use.** SSH host keys are pinned on the first connection. If a key changes, OpsDeck
  refuses to connect until you deliberately forget the old one.
- **Real read-only mode.** A connection marked read-only is opened read-only by the database itself,
  not just hidden in the UI.

## Engineering

A custom `server.ts` runs Next.js and the terminal WebSocket in one process. The tests are split into
unit tests, integration tests against real databases and SSH servers in Docker, and browser tests.
