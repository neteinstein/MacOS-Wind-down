# The README's video

Made with [/brag](https://github.com/latent-spaces/brag) (`/brag-slim`): the story is in
[`brag-plan.md`](brag-plan.md), and the share text in [`share-copy.txt`](share-copy.txt).

- [`index.html`](index.html) draws every frame as a function of time, with the website's own
  stylesheet (`site/styles.css`), its night demo and maths, the app's icon and the screenshots in
  `docs/screenshots`.
- [`music.py`](music.py) writes the soundtrack (numpy): a 90 BPM groove that is muffled and turned
  down at bedtime and comes back at 07:00.
- [`render.mjs`](render.mjs) renders the frames with Playwright into ffmpeg;
  [`preview.py`](preview.py) makes the README's looping preview (Pillow).

To render it again, from this folder:

```bash
node render.mjs video /tmp/video.mp4 4.8
```

```bash
python3 music.py /tmp/audio.wav
```

```bash
ffmpeg -i /tmp/video.mp4 -i /tmp/audio.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 22 -tune film -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ../wind-down.mp4
```

```bash
python3 preview.py ../wind-down.mp4 ../wind-down-preview.webp 960 24 72
```

`index.html` asks for Inter and JetBrains Mono, which stand in for Apple's system fonts on Linux.
