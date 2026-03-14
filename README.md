# Crash Game

Multiplayer crash/rocket game with real-time multiplier curve. Players place a bet, watch the multiplier climb on an exponential curve, and must cash out before the round crashes. The crash point is determined server-side via CSRNG and is never revealed to the client until the round resolves.

## Tech Stack

- Vanilla JS (no framework, no build step)
- Bootstrap 5 (CDN)
- Tailwind CSS (CDN)

## Run

No build step required. Serve the directory with any static file server:

```bash
npx serve .
```

Or open `index.html` directly in a browser (note: GDK calls require a running RGS backend).

## Docker

```bash
docker build -t test-crash-game .
docker run -p 8080:80 test-crash-game
```

The game will be available at `http://localhost:8080`.

## Integration

Connects to HopperRGS via the GDK client library (`shared/gdk-client.js`). Set the RGS URL in `game.js` (`RGS_BASE_URL` constant) or configure it through your deployment environment.

See `.env.example` for configuration variables.

## Project Structure

```
index.html            Main game page
game.js               Game logic and GDK integration
styles.css            Custom styles (neon theme, animations)
sounds/               Sound effects (cashout, crash)
shared/gdk-client.js  HopperRGS GDK client library
shared/asset-registry.js  SHLOTS centralized asset registry
Dockerfile            Production container (nginx)
nginx.conf            nginx configuration
```

## Note

Extracted from the SHLOTS platform repo. See SHLOTS for platform-level orchestration.
