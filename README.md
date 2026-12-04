# Wavy

A Spotify-style music player with a twist: there is no audio library. Every track is synthesized live in the browser with the Web Audio API, so the whole app runs without samples, downloads or copyrighted audio.

Create an account, log in, search songs, save favourites and play music with a full player.

## Features
- Sign up and login with salted, hashed passwords (scrypt)
- Cookie-based sessions (HttpOnly)
- Favourite songs saved per user in an SQLite database
- Eight built-in tracks synthesized in the browser (melody, bass, pad, drums) with a 26-second loop each
- Discover, Favourites, Genres (filterable by flavour), Charts (ranked by plays), Radio (shuffled station) and a daily "For you" mix
- Animated vinyl with a live audio spectrum ring that reacts to the music
- Search, shuffle, repeat, seek and volume controls
- Upload your own audio files (played in the browser, not saved)
- Responsive layout with a card/list view, queue panel and mini-player
- No npm packages needed

## Tech stack
HTML, CSS, JavaScript, Node.js (built-in `http` and `node:sqlite`), SQLite, Web Audio API, Canvas

## Run it locally
You need Node.js 22.13 or newer.

```bash
git clone https://github.com/Debdoubiwalid20/wavy.git
cd wavy
npm start
```

Then open http://localhost:3000

If port 3000 is busy, run `PORT=3100 node server.js` instead.
The database file `wavy.db` is created automatically on first run.

## Project structure
- `server.js`: web server and REST API (signup, login, logout, likes)
- `music.js`: shared synth engine (track catalog, WAV generation, spectrum ring)
- `index.html` / `index.css`: landing page with a live preview player
- `login.html` / `login.css`: login and sign up
- `player.html` / `player.css`: the player app (views, queue, mini-player)
- `style.css`: shared design system (tokens, glass, vinyl, grain, motion)

## What I learned
- Building a REST API without a framework
- Password hashing and session cookies
- Saving user data in SQLite
- Synthesizing audio in JavaScript and driving real-time canvas visuals from an AnalyserNode

## Author
Walid Debdoubi, junior full-stack developer in Rabat, Morocco
debdoubiwalid@gmail.com
