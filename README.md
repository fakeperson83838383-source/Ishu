# For Ishika 🌸

A two-phase surprise website: a night garden with an animated lily and blue lotus, then a bouquet and a letter.
Plain HTML, CSS and JavaScript. No build step, no backend.

```
ishika-surprise/
├── index.html
├── style.css
├── script.js
├── animations/   lily.js, blue-lotus.js
├── images/       garden-background.webp, garden-portrait.webp, bouquet.webp
└── audio/        song1.mp3   ← you add this
```

## Run it
Open `index.html` in a browser after unzipping the whole folder.
(Some Android file viewers open only the single HTML file; if it looks unstyled, test on GitHub Pages instead.)

## Upload from an Android phone
Use **Chrome**. The phone cannot upload folders, so you create each folder first.

1. In the **Files** app, tap the ZIP and choose **Extract**.
2. Go to github.com, sign in, tap **+ → New repository**.
   Name: `ishika-surprise`. Choose **Public**. Tick **Add a README file**. Create.
3. If buttons are missing, open Chrome's ⋮ menu and tick **Desktop site**.
4. **Add file → Upload files**. Select `index.html`, `style.css`, `script.js`. Tap **Commit changes**.
5. Create the `animations` folder: **Add file → Create new file**, type `animations/note.txt` as the name,
   type any letter inside, commit.
6. Open the `animations` folder, then **Add file → Upload files**: `lily.js`, `blue-lotus.js`. Commit.
7. Repeat steps 5–6 for `images` (all three `.webp` files).
8. Repeat for `audio`: upload your song there.

**The song's name must be exactly `song1.mp3`** — all lowercase, not `Song1.mp3`, not `song1.mp3.mp3`.
The folder must be `audio`. Keep it under 25 MB (ideally under 5 MB so it loads fast).

## Turn on GitHub Pages
1. Repository → **Settings → Pages**.
2. Source: **Deploy from a branch**. Branch: **main**, folder: **/ (root)**. **Save**.
3. Wait 1–5 minutes. Your link: `https://YOUR-USERNAME.github.io/ishika-surprise/`

## Test before sending her the link
Open it in a private/incognito tab on your phone, on mobile data:

- [ ] Name, both flowers and background appear
- [ ] Tapping the water makes ripples; dragging turns the lotus; double tap blooms again
- [ ] Music starts on the first tap; pause and volume work
- [ ] "Open Your Surprise" shows the bouquet and the music does not restart
- [ ] The letter appears when you scroll down

Changed a file but see the old version? Wait a few minutes and reload in a new private tab.

## Good to know
- Browsers block sound until the visitor taps. That is expected.
- A **public** repository and its site can be seen by anyone. Don't add surnames, photos or private details.
- Uploading a commercial song to a public repository can get it removed for copyright.
- The handwriting fonts load from Google Fonts; offline, a fallback font is used.
- Wanted to change the letter? Edit the text inside `<article class="letter">` in `index.html`.
