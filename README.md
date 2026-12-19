# Quant Research App

A self-study app for Master's-level quantitative finance and quant researcher / trader interviews.

- **Plan:** every lesson and module split into tasks with due dates, filled into your weekly hours, with a re-plan button.
- **Map:** 21 modules from probability to market microstructure, plus an interview track (puzzles, DSA, ML, economics).
- **Probability unit:** 10 full lessons. Each has intuition, maths, a live demo, runnable Python (Pyodide, in the browser), the stats and ML link, interview questions with answers, videos and reading.
- **Tutor:** explanations, quizzes and mock interviews. It runs when the page is opened inside Claude; on other hosts the tab says so.

## Run it

It's one static page. Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

## Sign-in (optional)

The Vercel copy can let each person sign in with Google, or with an email and password, and keep their own progress. It uses Firebase's free plan.

1. Create a Firebase project at console.firebase.google.com (Analytics can stay off).
2. Authentication: Get started, then turn on **Google** and **Email/Password**. Under Settings, Authorized domains, add your Vercel domain.
3. Firestore Database: create a database in production mode, then paste `firestore.rules` into its Rules tab and publish.
4. Project settings, Your apps: add a Web app and copy its config into `auth-config.js`.

Each person's progress is the document `users/{uid}` in Firestore, with their name, email and last active time. The project owner can see every document in the Firebase console; nobody can see anyone else's from the app.

## Build

The page is built from `src/` and `data/`:

```
node tools/build.js
```

- `src/modules.js` – the 21 modules (ideas, projects, interview questions, videos, planned hours)
- `src/lessons.js` – the probability lessons
- `src/mod_mXX.js`, `src/sims_mXX.js`, `src/cells_mXX.py` – lessons, demos and Python cells for each later module
- `src/about_A.js`, `src/about_B.js` – each module's overview page: why it matters, uses, books, links and notebooks
- `src/sims.js` – the interactive demos
- `src/app.js` – plan, map, lessons, Python cells and tutor
- `src/cells.py` – the Python exercises (each was run and checked)
- `data/` – lesson 5 content and the Python cells as JSON

## Notebooks

`notebooks/` has one Jupyter notebook per module with lessons, built from the same Python cells as the app, plus the module project. Open one in Colab from the module's overview page, or rebuild them with `node tools/notebooks.js`.

Progress is saved in the browser (localStorage). Use Export / Import on the Plan tab to move it between devices.
