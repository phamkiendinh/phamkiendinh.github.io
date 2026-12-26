---
title: Notebook
kind: Offline notes app
summary: A private, offline notebook. Markdown notes with version history, checklists and images, stored as plain files on your own computer.
hue: 95
order: 11
languages: [Python, JavaScript]
stack: [Python (standard library), Vanilla JS, Markdown, PyInstaller]
highlights:
  - title: Plain files
    text: Every note is a Markdown file on disk, so your notes never depend on the app.
  - title: Version history
    text: Autosave, and up to 50 earlier versions of every note can be restored.
  - title: Use it from your phone
    text: A LAN mode prints a private link, protected by a token, to open the notebook from a phone on the same Wi-Fi.
draft: true
---

## The idea

A notes app that works offline, keeps everything on your own computer, and stores notes as plain
Markdown files, not in a database.

## Features

- Edit, Split and Read views, a toolbar and keyboard shortcuts.
- Autosave, plus version history for every note.
- Checklists you can tick in Read view, with progress in the note list.
- Images by paste or drag and drop, templates, notebooks, tags, pinning, full-text search and a
  trash you can restore from.
- Import Markdown files or a zip, and export everything as a zip.
- Light and dark themes, and a phone layout.

## How it is built

A Python standard-library HTTP server serves a vanilla JavaScript front end with no build step. It
includes its own Markdown renderer. On Windows it ships as a single `start.exe` built with
PyInstaller, so no Python install is needed. The tests start a real server on a random port and
exercise the store and the API.
