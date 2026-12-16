# Media Scraper

An ad-free media downloader for YouTube, Instagram, and X. Paste a link, choose a
format and quality, and save videos as MP4, MP3, or GIF, or photos as JPG, PNG, or ZIP.
Runs locally, as a portable Windows app, or on Vercel.

Browse available public Instagram profile previews at `/instagram`.

![Media Scraper home screen](docs/home.png)

## Tech stack

- **Frontend:** React, Vite, and Material UI.
- **Backend:** Node.js and Express.
- **Media processing:** yt-dlp, FFmpeg, sharp, and fflate.

## Getting started

Requires **Node.js 20+** and **npm**.

```bash
git clone https://github.com/jaguan2/media-grabber.git
cd media-grabber
npm install
npm run dev
```

Open [localhost:5173](http://localhost:5173). The API runs on port 5175.

- **Production:** Run `npm run build`, then `npm start`.
- **Windows app:** Run `npm run package:win`, then launch
  `dist-win/MediaScraper/MediaScraper.exe`.
- **Vercel:** Import the repository with the root directory set to `./`. Build and
  API settings are included in `vercel.json`. Long videos may time out when hosted.
