# Wavy

A Spotify-style music player. Create an account, log in, search songs, save your favourites and play music with a full player bar.

## Features
- Sign up and login with salted, hashed passwords (scrypt)
- Cookie-based sessions (HttpOnly)
- Favourite songs saved per user in an SQLite database
- Search, shuffle, repeat, seek and volume controls
- Upload your own audio files (played in the browser, not saved)
- Demo songs generated in the browser, so there is no copyrighted audio
- No npm packages needed

## Tech stack
HTML, CSS, JavaScript, Node.js (built-in `http` and `node:sqlite`), SQLite

## Run it locally
You need Node.js 22.13 or newer.

```bash
git clone https://github.com/Debdoubiwalid20/wavy.git
cd wavy
npm start
```

Then open http://localhost:3000

The database file `wavy.db` is created automatically on first run.

## Project structure
- `server.js`: web server and REST API (signup, login, logout, likes)
- `index.html`: landing page
- `login.html`: login and sign up
- `player.html`: the music player

## What I learned
- Building a REST API without a framework
- Password hashing and session cookies
- Saving user data in SQLite

## Author
Walid Debdoubi, junior full-stack developer in Rabat, Morocco
debdoubiwalid@gmail.com
