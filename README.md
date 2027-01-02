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
| `TEXT_MODEL` | optional model that rewrites researched facts as narration, default `openrouter/free` (free) |
| `TTS_VOICE` | optional voice id for that model, default `nadine`; set `none` for models that reject a voice |

4. Redeploy so the variables take effect.

Without both `OPENROUTER_API_KEY` and `APP_PASSWORD` the AI panel stays disabled, so a public URL cannot spend your credits by accident.

## Research a topic (free)

Type a topic in **Research a topic** and tap **Research and build video**. The app finds the best matching Wikipedia article, picks the scenes, optionally rewrites them as narration with a free AI model, finds reference images on Wikimedia Commons for each scene, records the voice and builds the shots. Sources and image credits are listed under the shots; keep them when you share the video. If it picked the wrong article, tap one of the suggested alternatives. It needs only `APP_PASSWORD`; the narration rewrite and recorded voice also use `OPENROUTER_API_KEY`. If the free writer fails, the app uses sentences from the article.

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

## Feel and polish

The interface uses a few small motion details: squashing switches, hold-to-confirm for destructive actions (Clear all, Remove shot), magnetic buttons, a gliding tab pill, buttons that become progress bars, menus that grow from the button that opened them, an expanding image search, skeleton loaders that hand off to content, drag-to-reorder shots with tilt, and a liquid heart to save images (kept in this browser only). A light/dark switch sits in the header. All motion is switched off when the device asks for reduced motion.

## More features

- **Saved projects:** your shots, images, voices, music and settings save to this device automatically and come back when you reopen the app. The menu (three lines in the header) has New project and a quick tour.
- **Undo and redo:** header buttons, or Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z.
- **Audio:** voice and music volume, voice speed, music that ducks under the narration, and your own audio file as the soundtrack.
- **Captions:** word by word, plus font and colour choices.
- **Focus point:** in a shot's menu, tell the camera where to look.
- **Templates:** four one-tap starting points.
- **Art style:** AI clip prompts get a style description based on the reference look (flat character art, painted forest, neon city). The Images tab can paint a forest, neon street, town or character for free, and the title-card backdrops include the same scenes. The style text only steers the AI model; the best match comes from starting the clip from a frame painted in the app.
- **Voices menu (optional):** set `TTS_VOICES` to a comma-separated list of voice names your voice model supports, and a voice picker appears.
- **Offline:** after the first visit the editor opens offline. Web images, research, voices and AI clips need a connection.

## Version 3 additions

- **1080p and 60 fps:** Look panel, Quality and Frame rate. The export records in real time, so a slower phone may drop frames at 1080p 60. The app measures your device and warns you.
- **Autopilot (Auto tab):** type a topic. It researches Wikipedia, writes narration, searches Wikimedia Commons and Openverse, downloads photos into the app, records the voice, picks a look and builds the video. Optional: 1080p 60 and record straight away.
- **Inverted captions:** captions show the opposite colours of the video behind them. Caption font "Mix of 3" picks three fonts per video from the ten in your reference list (Integral, Couture, Thunder, Lemon Milk and Gerbil use close free look-alikes because the originals are licensed fonts).
- **Edit look (shot menu):** brightness, contrast, colour, blur, flip, camera move and strength, with Apply to all.
- **Camera moves:** slow spin, shake, diagonal drift, dolly rise (plus the earlier ones).
- **Effects:** light leaks, glitch, VHS, dust, rain, snow, sparkle, cinema bars, flash on cuts, watermark.
- **Timeline tools:** intro and end cards, reverse, shuffle, snap cuts to the beat, even lengths.
- **More images:** Openverse results join Commons results. The Images tab can also download an image from any public https link (check the rights yourself).
- **New templates:** Neon recap, Cinematic story, Ad spot, Top five.

## Motion pass

Panels ease in on load, shot cards glide to their new place when you reorder, add or remove them, dialogs fade and scale in and out, buttons and chips lift and press, the play button pops between play and pause, and the shot rail follows the playhead. New shortcuts: arrows to step, Home and End, L for loop, ? for the list. Everything respects the reduced-motion setting.

## Premium look and spring motion

Glass panels over a slow aurora backdrop, gradient accents, pill controls, rounded video stage and a frosted transport bar, in both light and dark. Motion uses real spring physics (built in, no library): buttons press and rebound, cards and tab panels settle with a spring, panels light up under the pointer, and the theme switch crossfades. The preview frame is no longer black before you press play.

## Essentials and fix-it tools

- **Theme change**: switching dark/light dissolves the old colours away with a soft bloom from the switch (falls back to a quick fade where the browser lacks view transitions; skipped for reduced motion).
- **Essentials**: save and open a whole project as a `.reelwright` file (pictures, voices, music included), subtitles as `.srt`, save the current frame as PNG, Help and FAQ, Privacy and credits, Install app, a friendly error toast.
- **Fix a video you do not like**: *Check my video* finds problems (voice longer than the shot, very short/long shots, repeated camera moves, dark/bright/small/heavily cropped pictures, duplicate pictures, no sound, too long) with Fix and Fix all. Also *Split at playhead*, *Fit to length* (15 to 90 s), *Remix moves*, *Remix look*.
- **More options**: text overlays (font, size, position, colour incl. inverted, start and length), picture fit (fill or fit with blurred background), filter presets plus warm tint, hue shift, black and white, caption size and position, fade in/out toggle, record your own voice for a shot.

## Smoothness pass

- Theme change is an opacity-only crossfade (old look stays, new look fades in over about one second); browsers without view transitions get a fading veil.
- The page background no longer animates, and glass blur is used only on mouse and big-screen devices, so touch devices scroll and animate at 60 fps.
- The preview is drawn at 720p so playback stays smooth even when 1080p/60 is chosen; recording and Save frame use the full chosen size.
- Hover spotlight is throttled per frame and no longer restyles every child; shot progress bars use transforms.
- Fixed: undo history could record half-finished edits while the Add text or Edit look window was open.

## Eye trace, voices, fonts, attention recipe, stock pictures, more sources

- **Eye trace** (Walter Murch's rule): every cut is graded smooth, ok or jump by how far the subject moves on screen. *Cut flow* in the Look panel picks Smooth, Energy or Off. *Match eye trace* fixes jumps, *Show eye trace* draws the guide on the preview, and Check my video reports jumps. Moves you pick yourself are never overwritten. The subject is found by a colour and contrast guess, not face detection, so adjust the focus point when it guesses wrong.
- **Caption font picker**: every font in the list is shown in its own style (bold names are bold) so you see what it looks like before choosing.
- **Voices**: tap a voice and it says "Hello there, this is my voice." *Studio* voices (Kokoro, free) run on your device after a one time download of about 90 MB and are recorded into the video. *Server* voices need the server. *Device* voices are preview only because browsers cannot record them.
- **Attention recipe** (Look panel, Style recipe, on by default), taken from the six reference videos: loudness about -14 LUFS with no dead air (shared compressor and limiter, voices levelled, music ducked), 1 to 3 captions words at a time at about 70% of the height, a change or push-in every 2 to 3 s, a 2.4 s hook, quick 0.2 s transitions, pictures that do not fill the frame shown whole over a blurred copy, and cuts that follow the eye. Optional: a red arrow that points at the subject.
- **Stock illustrations** (`stock.js`, loaded only when used): 20 built in pictures (Subscribe/Like/Comment/Share card, icon sets, arrows, sparkles, tech backgrounds). Add them from the Images tab, add the Subscribe card from the shot tools or Autopilot, and the app uses a matching one when a script line has no photo.
- **More sources**: image search now also covers NASA, the Art Institute of Chicago, the Cleveland Museum of Art and the Met (public domain or CC0 only). `api/page.js` reads one public web page (text and pictures) to start a video; it only fetches public https addresses.
- Files to upload when updating: `index.html`, `stock.js`, `sw.js`, `README.md`, `vercel.json`, and in `api`: `images.js`, `imgfetch.js`, `page.js`.

## Voice delivery (from two reference voiceovers)

Measured from the two videos you sent: the energetic explainer speaks about 2.6 to 3 words a second with phrase breaks of about 0.25 s and nothing longer than 0.65 s; the deep chess narrator has a lower voice (about 117 Hz) and steadier breaks of 0.3 to 0.5 s. Both sit near -15 to -17 LUFS with a gentle dynamic range. The Sound panel's *Delivery* setting copies that:

- **Punchy explainer** (default): speed 1.1, sentence gap 0.3 s, shots follow each other with 0.26 s of room, slight warmth and softer top end.
- **Deep narrator**: normal speed, sentence gap 0.46 s, more warmth.
- **Natural**: the old behaviour.
- Studio voices speak sentence by sentence so the app controls the pauses. Voices marked "Closest" in the list (Puck, Adam) are the nearest matches. Studio voices cannot clone a real person.

## Storybook art and the host

Built from the pictures and videos you sent. The app now paints its own backgrounds, in a flat storybook style, for every line that has no photo, and your character is the presenter in every shot.

- **Scenes** (painted in the browser, free): forest clearing, neon street at night, cobblestone town, cosy room, desert, sunset sea, mountains, space, and a chalkboard that shows a short phrase with a rising or falling arrow for number lines. The app picks one from the words in the line.
- **Host**: the character PNG is stored as `host` inside `stock.js`. He stands on one side (alternating, or fixed in the panel), slides in at the start of every shot and bobs with the voice level. Other people in a line (crowd, farmers, family, team and so on) are drawn in his style.
- **Controls**: Images tab, Storybook art and host panel (pictures mode: storybook, web photos first, or photos only; host on or off; side; add a scene; paint empty shots; host on every shot). In a shot's menu: Repaint scene, Host to the left or right, Hide host, Show host.
- **Limits**: these are free procedural paintings, not AI images and not 3D renders, so they match the flat look of your pictures but not the 3D look of the two videos. The chalkboard uses a handwriting font that needs a connection the first time.
- Files to upload when updating: `index.html`, `stock.js`, `sw.js`, `README.md`.

## Fixes in the bug-hunt update

- Storybook scenes repaint themselves when you change the format (9:16, 1:1, 4:5, 16:9) or switch to 1080p, so they never look stretched or soft.
- Scripts with Japanese or Chinese full stops (and similar) now split into lines properly. If a script has more than 12 lines, the status says how many were left out.
- Remix moves never swaps a smooth cut for a jump (it was occasionally doing that).
- The host is drawn without a blur shadow, so playback is smoother on phones. Export waits for the host image if it is still loading.
- Wrong access codes now get an answer after a short pause, which makes guessing the password slow. Pick a long password.
- Removed a harmless vibration warning that appeared before the first tap.
- Files to upload: `index.html`, `sw.js`, `README.md`, and in `api`: `_lib.js`.

## "Missing Authentication header" on AI clips

That message comes from OpenRouter and means the key stored in Vercel is malformed (cut short, missing the `sk-or-v1-` start, or wrapped in quotes). The server now cleans spaces, quotes and a pasted "Bearer " prefix, and shows a plain fix-it message if the key still isn't valid. Upload `api/_lib.js` and `api/research.js`, then in Vercel re-paste `OPENROUTER_API_KEY` (whole key) and redeploy.


## Viral playbook (short-video formula)
A new "Viral playbook" panel sits in the Look tab, under the attention recipe. Everything is on by default and can be switched off with the first checkbox.
- **Bait glimpse**: a 0.6 second shot of your last picture is put first, then the video restarts from the beginning. Needs at least 3 shots and a picture on the last one.
- **Written hook**: 5 to 8 words on a yellow label in the first 2.4 seconds, readable on mute. It is made from your first line. "New hook" cycles other openers. Type your own and it is kept.
- **Re-hook**: shots change at most every 3.2 seconds and a push-in comes every 2.3 seconds.
- **Seamless loop**: turns Loop on, removes the fade out at the end, and skips the Subscribe card in Autopilot.
- **Length target**: Pure funny 7 to 15 s, or Story 18 to 30 s. Long videos are shortened to fit, short ones are never stretched.
- **Who would send this?**: pick the person (broke friend, gym bro, mom, coworker, family group chat, someone who needs this today, or your own).
- **Posting kit**: caption with an open loop, a send line, two pinned-comment options and hashtags, each with a Copy button.
- **30-day plan**: a checklist for the research steps, a log for two posts a day, and a verdict after 48 hours: under 40% watched = kill it, sends above likes = double down. It is saved on this phone only.
- **Check my video** now also flags: nothing of yours in it, no hook, no send target, a "follow" outro with loop on, and a length outside the target.

Files to upload for this update: `index.html`, `sw.js`, `README.md` (root folder). Close and reopen the app once afterwards.
