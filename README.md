# Reelwright

Turn images and ideas into short videos.

- **Studio mode** (free, runs in the browser): camera moves, captions, grades, soundtrack, MP4/WebM export.
- **AI clip mode** (paid, per second): sends one image and a motion prompt to an AI video model on OpenRouter. Default model: `alibaba/wan-3.0`.

## Deploy to Vercel

1. Create a new OpenRouter API key at https://openrouter.ai/keys and add credits.
2. Push this folder to a GitHub repo and import it at https://vercel.com/new, or run `npx vercel` in this folder.
3. In the Vercel project, open Settings, then Environment Variables, and add:

| Name | Value |
|---|---|
| `OPENROUTER_API_KEY` | your new key (never put it in a file) |
| `APP_PASSWORD` | a code you choose; the app asks for it before spending credits |
| `VIDEO_MODEL` | optional, default `alibaba/wan-3.0` |
| `MAX_SECONDS` | optional, longest clip the server allows, default `10` |
| `TTS_MODEL` | optional voiceover model, default `heygen/heygen-voice-1-turbo:free` (free) |
| `TTS_VOICE` | optional voice id for that model, default `nadine`; set `none` for models that reject a voice |

4. Redeploy so the variables take effect.

Without both `OPENROUTER_API_KEY` and `APP_PASSWORD` the AI panel stays disabled, so a public URL cannot spend your credits by accident.

## Voiceover and web images

- **Build video from script** (Brief panel): write one sentence per shot. The app makes a shot per sentence, finds a free-licensed image for each one from Wikimedia Commons, records a voice line, and sizes each shot to fit its voice.
- **Find image** on any shot searches Commons for different pictures. **Find web images** adds one as a new shot.
- **Voiceover** (Look panel): Recorded voice is mixed into the exported video. Browser voice is a free preview that cannot be recorded.
- Web images come with licences that usually require credit. The list under the shots has them; keep it when you share the video.
- Image search needs only `APP_PASSWORD`. Recorded voice also needs `OPENROUTER_API_KEY`.

## Install on a phone

- iPhone (Safari): Share, then Add to Home Screen.
- Android (Chrome): menu, then Install app.

## Cost

Wan 3.0 starts at about $0.03 per second, so a 5 second clip costs about $0.15 or more depending on resolution. Check live pricing at https://openrouter.ai/collections/video-models.
