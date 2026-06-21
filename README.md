# DroneVid

Aerial cinematography reel — DJI and Matrice 300 footage by Sean Kiley.

A single-page, futuristic-styled gallery built with vanilla HTML/CSS/JS. No build step.

## Run locally

```bash
# any static server works
python3 -m http.server 8000
# then open http://localhost:8000
```

Or just double-click `index.html`.

## Layout

```
DroneVid/
├── index.html
├── styles.css
├── script.js
├── videos/        # H.264 mp4 source clips
├── posters/       # JPG thumbnails (frame @ 2s)
└── scripts/       # Swift utilities used to prep the assets
```

## Adding new clips

1. Drop the `.mp4` into `videos/`.
2. Generate a poster:
   ```bash
   swift scripts/poster.swift videos/your_clip.mp4 posters/your_clip.jpg 2
   ```
3. If the file is over 100MB, transcode first:
   ```bash
   swift scripts/transcode.swift /path/to/source.mp4 videos/your_clip.mp4 AVAssetExportPreset960x540
   ```
4. Append a new entry to the `CLIPS` array in `script.js`.

## Notes

- GitHub hard-caps files at 100MB; everything here is well under that.
- Posters are generated with AVFoundation so no external tooling (ffmpeg, etc.) is required on macOS.
