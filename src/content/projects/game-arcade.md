---
title: Game Arcade
kind: Games
summary: A web arcade of mini-games with user accounts, personal best scores and a leaderboard for each game.
hue: 330
order: 9
languages: [JavaScript]
stack: [React, Vite, React Router, Express, JWT, bcrypt, MySQL, Docker]
highlights:
  - title: Thirteen games
    text: Snake, 2048, Memory Match, Chess against the computer, Flappy Bird, Pac-Man, Asteroids, Pong, Dino Run and more, each a React component.
  - title: Accounts and scores
    text: JWT sign-in with bcrypt-hashed passwords, and every game-over saves the score.
  - title: Pluggable storage
    text: One setting switches the backend between a plain JSON file and MySQL.
cover:
  src: ../../assets/projects/game-arcade/home.png
  alt: Game Arcade home page with game cards, each with Play and Leaderboard buttons
gallery:
  - src: ../../assets/projects/game-arcade/2048.png
    alt: A game of 2048 in progress
  - src: ../../assets/projects/game-arcade/chess.png
    alt: Chess board at the start of a game against the computer
  - src: ../../assets/projects/game-arcade/leaderboard.png
    alt: The 2048 leaderboard ranking players by best score
    caption: Each game has its own leaderboard. Player names are demo accounts.
---

## The idea

A small arcade that is fun to play and still built like a real app: accounts, protected API
routes, per-game leaderboards and storage you can swap.

## How it fits together

- **Frontend:** React, Vite and React Router. Each game is a component that receives an
  `onGameOver(score)` callback, so adding a game takes three steps: write the component, register
  it, and add its id to the backend's list so scores validate.
- **Backend:** Express with JWT authentication and bcrypt-hashed passwords. The REST API covers
  sign-up and sign-in, score submission, "my scores" (best score, plays and last played per game)
  and a leaderboard for each game.
- **Storage:** one setting, `DB_DRIVER`, picks a readable JSON file (no setup) or MySQL in Docker.
  The backend creates its tables on start and retries while the database container boots.

## Making scores comparable

Every leaderboard sorts the same way: higher is better. Games where lower is better are converted
to fit that rule. Memory Match turns moves and time into a score, and Chess scores captured
material (×10) plus a bonus for a win (+200) or a draw (+50).
