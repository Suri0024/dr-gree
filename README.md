# Dr Gree – MBBS Study Buddy

*Greeshma's Little Doctor Diary*: a cute, pastel, installable study companion for MBBS final-year theory exams. It works offline and keeps everything on the device, with no login and no backend.

## Features
- **Dashboard**: greeting, next exam with a live countdown, today's goal (3 sessions by default, adjustable), Start Study, quick links, streak, stars, flowers and a daily quote.
- **Exam schedule**: all nine exams (28 Dec 2026 – 20 Jan 2027, 10:00 AM–1:00 PM, reporting 9:15 AM), live countdowns from the device clock, and All / Upcoming / Completed filters.
- **Exam detail and topic tracker**: add, rename and delete topics, mark each one Not Started / Studying / Completed, and see a preparation percentage.
- **Pomodoro timer**: 25 / 5 / 15 minutes with start, pause, resume, reset and skip. You pick the exam or subject for each session. The timer is based on timestamps, so it stays accurate in the background and after the app is reopened. Optional screen wake lock, chime and vibration.
- **Celebrations and rewards**: one star per focus session, a flower for each day the goal is met, bonus flowers for 3/7/14-day streaks, milestones at 5/10/25/50 sessions, and messages from the cat. Rewards never decrease.
- **Progress Garden**: flower pots that bloom with today's sessions, a field with one flower per session, growth stages and stats.
- **Notes**: create, edit, delete and search notes, organised by subject.
- **Morning routine**: 5:45 AM checklist plus optional reminders at 5:45 AM and 9:30 PM, with an explanation of browser notification limits.
- **Settings**: daily goal, sound and vibration, notification permission, install button, backup and restore (JSON), and reset controls.
- **PWA**: `manifest.json`, a service worker that caches the app shell and images for offline use, maskable icons, and Android "Add to Home screen".

## Tech
Plain HTML, CSS and vanilla JavaScript with no build step and no dependencies. Data is stored in `localStorage`. Fonts are self-hosted (Grandstander + Nunito). Illustrations are served through the Netlify Image CDN as WebP. Hosted on Netlify (publish directory `public/`).

## Run locally
Serve the `public/` folder with any static server, for example:

```bash
npx netlify dev        # or: npx serve public
```

Image URLs use `/.netlify/images`, which works on Netlify and under `netlify dev`.
