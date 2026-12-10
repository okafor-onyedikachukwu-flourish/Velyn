# Velyn

**Learn 50 languages with short lessons, quizzes, flashcards, daily streaks and a proverb every day.** An Android app built with Expo.

From Igbo, Yoruba, Hausa and Pidgin to Swahili, French, Arabic, Japanese and Haitian Creole: every language teaches the same eight units (greetings, meeting people, numbers, family, food, around town, time and useful phrases), 66 words and phrases in all.

## Features

- **Lessons**: learn each word on a card, then a quiz that mixes four kinds of question: pick the meaning, pick the word, listen and pick, and match the pairs. Missed questions come back once at the end.
- **Streaks and XP**: choose a daily goal (10–50 XP). Meet it each day to grow your streak.
- **Flashcards**: words from finished lessons come back just before you'd forget them (Leitner boxes).
- **Proverb of the day**: a real proverb in the language you're learning, with its meaning.
- **Audio**: Velyn uses the phone's text-to-speech voice when there is one. For languages without a voice (often Igbo, Yoruba and Hausa), you can **record your own voice** for any word. A native speaker can help!
- **Many languages at once**: each keeps its own progress.
- **Updates in the app**: Velyn checks this repo's Releases and offers new builds.
- **Dark mode**: follows your phone's setting.
- **Backup**: no account needed — save your progress to a file and restore it on a new phone.
- Works fully offline.

## Get the APK (from your phone)

1. Open this repo on GitHub → **Actions** → **Build APK** → **Run workflow**.
2. Wait about 15 minutes for the build to finish.
3. Open **Releases**, tap the newest `velyn-<number>.apk` and install it. Allow installing from your browser if Android asks.

Later builds install over the old one and keep your progress. Once Velyn is installed, it tells you itself when a new build is ready.

## Add a language

1. Add it to `src/content/languages.ts` (code, English name, its own name, text-to-speech tag, region).
2. Add its words and proverbs to a file in `src/content/langs/`, using the ids in `src/content/course.ts`. Write `native|romanization` for languages not written in Latin letters.
3. Import it in `src/content/index.ts`.
4. Run `npm run check-content`. It catches missing words, missing romanization and duplicate answers.

## Accuracy

The lessons were written with the help of AI and may contain mistakes, especially in less widely spoken languages. If you speak one of them, use **Me → Suggest a fix** in the app, or open an issue here.

## Development

```bash
npm install
npm run typecheck
npm run lint
npm run check-content
python3 tools/make_icons.py   # redraw the app icons
```
