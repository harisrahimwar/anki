# Daily Quiz Mini App — Technical Documentation

> **Living document.** Updated every time a feature is added or changed.
> Last updated: **2026-12-09** — covers everything up to the `is_Dev` fix, plus the 15-second question timer.

## Contents

1. [Overview](#1-overview)
2. [Tech stack](#2-tech-stack)
3. [Setup and configuration](#3-setup-and-configuration)
4. [Project structure](#4-project-structure)
5. [Architecture](#5-architecture)
6. [Screens and user flow](#6-screens-and-user-flow)
7. [State model](#7-state-model)
8. [External APIs](#8-external-apis)
9. [Database (Supabase)](#9-database-supabase)
10. [Module and function reference](#10-module-and-function-reference)
11. [Game logic](#11-game-logic)
12. [Design system and styling](#12-design-system-and-styling)
13. [Testing tools and how to test](#13-testing-tools-and-how-to-test)
14. [Security notes and known limitations](#14-security-notes-and-known-limitations)
15. [Game rules: implementation status](#15-game-rules-implementation-status)
16. [Changelog](#16-changelog)

---

## 1. Overview

A daily multiple-choice trivia quiz that runs as a **mini app inside the CelcomDigi app**.

- The CelcomDigi host app provides the **CDSDK** (`window.cdsdk`). The quiz uses it to identify the customer by their phone number (**MSISDN**).
- **Supabase** stores the question bank (`quizquestions`) and the players (`quizusers`, with Spark Points and streaks).
- First-time players pick a display name. A **Home page** shows the player's name, Spark Points and streak, with a "Take the Daily Quiz!" button.
- Each finished quiz earns **Spark Points**, which are saved to the player's row and carry over between sessions.
- An **Admin page** adds questions and has temporary testing tools.

The app started as an "Anki flashcards" project. The flashcard features were removed in commit `1a6675f`. Some old names remain: the browser tab title "Anki Flashcards", the npm package name `p1`, and an outdated `README.md`.

---

## 2. Tech stack

| Area | Technology | Version (package.json) | Notes |
|---|---|---|---|
| UI | React | ^19.3 | Function components and hooks only |
| Routing | react-router | ^8.5 | `createBrowserRouter`, nested routes, `Outlet` context |
| Language | TypeScript | ^7.0 | Strict typing; `npx tsc -b` typechecks the project |
| Build/dev server | Vite | ^8.3 | `npm run dev`, `npm run build`, `npm run preview` |
| Database/API | @supabase/supabase-js | ^2.119 | Talks to Supabase's REST API (PostgREST) |
| Host SDK | CelcomDigi CDSDK | v1-0-0 | Loaded by a `<script>` tag in `index.html` |
| Fonts | Google Fonts | — | Montserrat (headings), Lato (body) |

There is no state-management library. App-wide state lives in `App.tsx` and is passed to the pages through the router's `Outlet` context.

---

## 3. Setup and configuration

### Run locally

```bash
npm install
npm run dev
```

The preview configuration in `.claude/launch.json` starts the dev server on port 5173, falling back to another port if 5173 is busy.

### Environment variables (`.env.local`)

`.env.example` is the template:

| Variable | Used by | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | `src/lib/supabase.ts` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `src/lib/supabase.ts` | Public (publishable) key for the browser |

- The `VITE_` prefix makes a variable visible to browser code, so **anyone can read these values**. Never put a Supabase `service_role` or secret key in a `VITE_` variable.
- Restart `npm run dev` after changing `.env.local`.
- `VITE_GEOAPIFY_API_KEY` is still in some local `.env.local` files, but nothing uses it any more. It belonged to the old flashcard map feature.

### CDSDK script (`index.html`)

```html
<script src="https://get.celcomdigi.com/global-assets/cd-sdk/v1-0-0/bundle.js"></script>
```

The SDK only works inside the CelcomDigi app. In a normal browser `window.cdsdk` is missing, so the app runs in **guest mode** (see [§7](#7-state-model)).

---

## 4. Project structure

```
index.html              HTML shell; loads fonts, the CDSDK script and src/main.tsx
src/
  main.tsx              Router setup (routes → components)
  App.tsx               Root component: app-wide state, data loading, screen gating
  Start.tsx             Start (landing) page
  Username.tsx          First-visit "pick a name" screen
  Home.tsx              Home page: name, Spark Points, streak, "Take the Daily Quiz!"
  StreakWeek.tsx        Monday–Sunday streak tracker shown on Home
  Leaderboard.tsx       Leaderboard page: top-3 podium + ranked list of all players
  Rewards.tsx           Rewards page: simulated voucher shop + "My vouchers" (no backend)
  CategoryBackground.tsx Big faded category icon behind each quiz question (kit art)
  components.tsx        React versions of the kit's components (PageHeader, Button3D, TabBar, Dialog…)
  Quiz.tsx              The quiz: rounds, answering, results, points
  icons.tsx             <Icon name="…"/>: the kit's icon set (+ shield for Admin)
  Admin.tsx             Admin page: add questions, question table, testing tools
  styles/
    index.css           Style entry point (imports the files below, in order)
    ds/                 The designer's kit CSS, copied as-is: tokens, base,
                        components, screens, motion. Don't edit; override in app.css
    app.css             App-only styles built from the kit's tokens (start page,
                        forms, admin, small adaptations)
  assets/start/*.webp   Start page images (globe, passport, ticket, airplane)
  lib/
    supabase.ts         Supabase client + typed table definitions
    cdsdk.ts            CDSDK wrapper: captureMsisdn()
    questions.ts        Question types, difficulties, column list
    users.ts            Player functions: find, create, record completion, leaderboard, delete all
    points.ts           Spark Points rules: POINTS, calculatePoints()
    time.ts             Malaysia time (UTC+8): today / yesterday as "YYYY-MM-DD", date label
    rewards.ts          Rewards shop (simulation): voucher catalogue and prices
docs/
  TECHNICAL.md          This document
```

---

## 5. Architecture

```mermaid
flowchart TD
  subgraph Host["CelcomDigi app (host)"]
    SDK["window.cdsdk<br/>getUserInfo()"]
  end

  subgraph Mini["Quiz mini app (React)"]
    App["App.tsx<br/>state + gating"]
    Start["Start.tsx"]
    User["Username.tsx"]
    Home["Home.tsx"]
    Quiz["Quiz.tsx"]
    Admin["Admin.tsx"]
    Board["Leaderboard.tsx"]
    UI["components.tsx<br/>kit components"]
    libC["lib/cdsdk.ts"]
    libU["lib/users.ts"]
    libQ["lib/questions.ts"]
    libP["lib/points.ts"]
    libS["lib/supabase.ts<br/>getSupabaseClient()"]
  end

  subgraph SB["Supabase (Postgres + REST)"]
    TQ[("quizquestions")]
    TU[("quizusers")]
  end

  App --> Start & User
  App -- "Outlet context" --> Home & Quiz & Admin & Board
  Home & Quiz & Board & Admin --> UI
  Board --> libU
  App --> libC --> SDK
  App --> libU --> libS
  App --> libS
  Quiz --> libP
  libS -- "HTTPS REST" --> TQ & TU
```

**Key design points**

- **`App.tsx` owns all shared state:** the MSISDN, the player, and the question bank. Pages never call Supabase directly. They call functions that `App` passes down (`onAdd`, `onCompleteQuiz`, `onResetUsers`), so `App`'s copy of the data stays current.
- **Supabase code lives in `src/lib/`:** each file exports plain async functions that throw on error. The UI catches the errors and shows a message.
- **The client is created once:** `getSupabaseClient()` builds a single Supabase client the first time it's called and reuses it.
- **Status values describe each async process.** For example, `MsisdnStatus` and `PlayerStatus` are TypeScript *discriminated unions*: a value is one of several states, each with its own fields. So the UI can't, for example, read `player.user` unless the state is `"registered"`.

---

## 6. Screens and user flow

### Routes (`src/main.tsx`)

| Path | Component | Notes |
|---|---|---|
| `/` | `App` → `Home` (index route) | Name, Spark Points, streak, "Take the Daily Quiz!" |
| `/quiz` | `App` → `Quiz` | The daily quiz |
| `/leaderboard` | `App` → `Leaderboard` | Top-3 podium and every player's rank and points |
| `/rewards` | `App` → `Rewards` | Simulated rewards shop: buy vouchers with Spark Points (in memory only) |
| `/admin` | `App` → `Admin` | Admin panel |

**Tab bar (`TabBar` in `components.tsx`, the kit's DQ/TabBar)**: Home, Leaderboard, Rewards and Admin each draw it at the bottom of their screen, with their own tab marked active. The quiz has no tab bar, so a round can't be left by tapping a tab. The Admin icon is always red. (The kit's bar has a Friends tab; that feature doesn't exist yet.)

All routes are children of `App`, so **every route goes through `App`'s gating** (start page, then profile).

### Flow when the app opens

```mermaid
flowchart TD
  open([App opens]) --> cap["captureMsisdn()<br/>CDSDK getUserInfo"]
  cap -- "no SDK / no idNumber / error" --> guest["player = guest"]
  cap -- "MSISDN captured" --> look["findUserByMsisdn()<br/>SELECT from quizusers"]
  look -- "row found" --> reg["player = registered"]
  look -- "no row" --> new["player = new"]
  look -- "request failed" --> err["player = error"]

  open --> startPage["Start page"]
  startPage -- "Let's play" --> gate{player state?}
  gate -- "waiting / checking" --> loading["'Loading your profile...'"]
  gate -- "new" --> uname["Username screen"] -- "createUser() INSERT" --> reg2["player = registered"] --> home
  gate -- "error" --> retry["Error + Try again"] -- "lookUpPlayer()" --> gate
  gate -- "registered / guest" --> home["Home (/)"]
  home -- "Take the Daily Quiz!" --> quiz["Quiz (/quiz)"]
  quiz -- "back / Back to home" --> home
  home <-- "tab bar" --> board["Leaderboard (/leaderboard)"]
  home <-- "tab bar" --> admin["Admin (/admin)"]
```

The MSISDN capture and the player lookup run **in the background while the start page is showing**. By the time the player presses the button, the answer is usually ready.

### Screens

| Screen | File | Shown when | What it does |
|---|---|---|---|
| Start | `Start.tsx` | Always first (`hasStarted === false`) | "CelcomDigi Daily Quiz" top bar, hero art, "Test your knowledge every day" + "Let's play". Has two **temporary** debug lines: `MSISDN: …` and `Player: …`, and a **testing-only** "Log in with an MSISDN" form |
| Loading profile | inline in `App.tsx` | Start pressed while the player is `waiting` or `checking` | Placeholder text |
| Username | `Username.tsx` | Player is `new` | Name input (2–20 characters) → creates the `quizusers` row |
| Profile error | inline in `App.tsx` | Player is `error` | Error message + Try again |
| Home | `Home.tsx` | `/`, player is `registered` or `guest` | Header "Hi, {name}" (guests: "Hi, Guest"). Stat pills (day streak, Spark Points; guests see "–" and a note), the navy quiz hero card with "Take the Daily Quiz!" (goes to `/quiz`, or opens the "played today" dialog), then "This week" with the week strip. Tab bar |
| Rewards | `Rewards.tsx` | `/rewards` | Navy summary card (spendable points, vouchers collected), Shop / My vouchers tabs, voucher rows; tapping one opens the voucher sheet (Exchange, or Claim now). Simulation only |
| Leaderboard | `Leaderboard.tsx` | `/leaderboard` | Navy header "Leaderboard". Top-3 podium, then "All players" with rank, name and points; your own row highlighted |
| Quiz | `Quiz.tsx` | `/quiz` | 5-question round, results, points. Back button and "Back to home" return to `/` |
| Admin | `Admin.tsx` | `/admin`, after the start gate | Add a question, question table, "Reset all players". "Back to home" link |

---

## 7. State model

### `MsisdnStatus` (`src/lib/cdsdk.ts`)

| State | Fields | Meaning |
|---|---|---|
| `loading` | — | `getUserInfo()` hasn't answered yet |
| `captured` | `msisdn: string` | The SDK returned a number (raw, as the SDK sent it) |
| `unavailable` | `reason: string` | No SDK, no `idNumber`, or the SDK call failed |

### `PlayerStatus` (`src/lib/users.ts`)

| State | Fields | Meaning |
|---|---|---|
| `waiting` | — | Waiting for the MSISDN |
| `checking` | — | Looking up the MSISDN in `quizusers` |
| `registered` | `user: QuizUser` | Player row found or just created; points can be saved |
| `new` | — | No row for this MSISDN, so the name prompt is needed |
| `guest` | — | No MSISDN, so nothing can be saved (normal browser) |
| `error` | `message: string` | The lookup failed |

### `App.tsx` state

| State | Type | Source |
|---|---|---|
| `questions` | `QuizQuestionRow[]` | All `quizquestions` rows, loaded once on start |
| `isLoading`, `loadError` | `boolean`, `string \| null` | Question loading status |
| `hasStarted` | `boolean` | Whether the start page button has been pressed |
| `msisdn` | `MsisdnStatus` | CDSDK capture |
| `player` | `PlayerStatus` | Player lookup, registration and points updates |

### `AppOutletContext` (what the pages receive)

Pages read it with `useOutletContext<AppOutletContext>()`.

| Field | Type | Used by |
|---|---|---|
| `msisdn` | `MsisdnStatus` | (available for later features) |
| `player` | `PlayerStatus` | Home (name, points, streak), Quiz (streak pill and points chip in the top bar) |
| `questions` | `QuizQuestionRow[]` | Quiz (question bank), Admin (table, category suggestions) |
| `isLoading` / `loadError` | `boolean` / `string \| null` | Quiz, Admin |
| `onAdd(question)` | `(NewQuizQuestion) => Promise<void>` | Admin form |
| `onCompleteQuiz(earned)` | `(number) => Promise<QuizUser \| null>` | Quiz results. Adds the points and +1 streak; returns the updated player row, or `null` for a guest |
| `onResetUsers()` | `() => Promise<number>` | Admin testing tools; returns the number of players deleted |

---

## 8. External APIs

### 8.1 CDSDK: `window.cdsdk.getUserInfo()`

| | |
|---|---|
| Called from | `captureMsisdn()` in `src/lib/cdsdk.ts`, once when `App` mounts |
| Returns | `Promise<{ idNumber?: string, … }>` |
| Field used | `idNumber`, treated as the customer's **MSISDN** (as the earlier login screen did) |
| Logging | The full response is logged as `[cdsdk] getUserInfo:`; failures as `[cdsdk] getUserInfo failed:` |
| Outside the app | `window.cdsdk` is `undefined` → `{ state: "unavailable" }` → guest mode |

> **To confirm on a real device:** check the console log for every field `getUserInfo()` returns. If it has a dedicated `msisdn` or phone field, switching to it is a one-line change in `captureMsisdn()`.

Other CDSDK functions the project has used before but doesn't use now: `openLocationPicker` (old flashcard country picker).

### 8.2 Supabase REST API

All calls go through `@supabase/supabase-js`, which sends HTTPS requests to `{VITE_SUPABASE_URL}/rest/v1/{table}` with the publishable key in the `apikey` header. Below, each SDK call is shown with the HTTP request it sends.

| # | Function (file) | SDK call | HTTP request | When |
|---|---|---|---|---|
| 1 | `loadQuestions` (App.tsx) | `.from("quizquestions").select(QUESTION_COLUMNS).order("created_at", {ascending:true})` | `GET /rest/v1/quizquestions?select=id,question,…&order=created_at.asc` | App start |
| 2 | `addQuestion` (App.tsx) | `.from("quizquestions").insert(q).select(QUESTION_COLUMNS).single()` | `POST /rest/v1/quizquestions` (`Prefer: return=representation`) | Admin form submit |
| 3 | `findUserByMsisdn` (users.ts) | `.from("quizusers").select(USER_COLUMNS).eq("msisdn", n).limit(1).maybeSingle()` | `GET /rest/v1/quizusers?select=…&msisdn=eq.{n}&limit=1` | After the MSISDN is captured; Try again; after a reset |
| 4 | `createUser` (users.ts) | `.from("quizusers").insert({msisdn, name}).select(USER_COLUMNS).single()` | `POST /rest/v1/quizusers` | Username screen submit |
| 5a | `recordQuizCompletion` step 1 (users.ts) | `.from("quizusers").select("points, streak, last_date_played").eq("id", id).single()` | `GET /rest/v1/quizusers?select=points,streak,last_date_played&id=eq.{id}` | Quiz finished (registered players only). If `last_date_played` is today and not `is_Dev`, stops with `AlreadyPlayedError` |
| 5b | `recordQuizCompletion` step 2 (users.ts) | `.from("quizusers").update({points, streak, last_date_played}).eq("id", id).or("last_date_played.is.null,last_date_played.neq.{today}").select(USER_COLUMNS).maybeSingle()` | `PATCH /rest/v1/quizusers?id=eq.{id}&or=(last_date_played.is.null,last_date_played.neq.{today})` | Straight after 5a. The `or` filter (left off for `is_Dev` players) only matches if not played today, so a second save the same day updates nothing (→ `AlreadyPlayedError`) |
| 8b | `setLastPlayed` (users.ts) | `.from("quizusers").update({last_date_played}).eq("id", id).select(USER_COLUMNS).single()` | `PATCH /rest/v1/quizusers?id=eq.{id}` | Admin "Clear last played date" / "Set last played to yesterday" (**testing**) |
| 7 | `resetPoints` (users.ts) | `.from("quizusers").update({points: 0, streak: 0}).eq("id", id).select(USER_COLUMNS).single()` | `PATCH /rest/v1/quizusers?id=eq.{id}` | Home "Reset Points" button (**testing**) |
| 8 | `fetchLeaderboard` (users.ts) | `.from("quizusers").select("id, name, points").order("points", {ascending:false}).order("id", {ascending:true})` | `GET /rest/v1/quizusers?select=id,name,points&order=points.desc,id.asc` | Every time the Leaderboard page opens |
| 6 | `deleteAllUsers` (users.ts) | `.from("quizusers").delete().gte("id", 0).select("id")` | `DELETE /rest/v1/quizusers?id=gte.0` | Admin "Reset all players" (testing) |

**Error handling:** every Supabase call returns `{ data, error }`. The `lib` functions `throw error`. The caller catches it and stores the message (for example, `PlayerStatus.error`, the quiz `SaveStatus.error`, or the Admin `saveError` / `resetMessage`).

**Useful helpers:**

- **`.single()`** expects exactly one row. Zero or more than one is an error.
- **`.maybeSingle()`** gives one row or `null`. A missing row is not an error.
- **`.select(...)` after an insert, update or delete** asks Supabase to return the affected rows (`Prefer: return=representation`).
- **`.returns<T>()`** only sets the TypeScript type of `data`. It doesn't change the request.

---

## 9. Database (Supabase)

Typed in `src/lib/supabase.ts` (`Database` type). **If you change a table in Supabase, update that type too.**

### `quizquestions`: the question bank (100 rows when this was written)

| Column | Type | Notes |
|---|---|---|
| `id` | number | Primary key, auto-generated |
| `question` | text | |
| `category` | text | Currently: Science, Countries, Animals, History, Sports, General Knowledge, Arts & Music, Geography, Food & Drink, Technology, Literature |
| `difficulty` | text | `easy` / `medium` / `hard` (the app's list: `DIFFICULTIES` in `questions.ts`) |
| `options` | array of text | 2 options (True/False, 22 rows) or 4 options (78 rows) |
| `answerIndex` | number | **0-based** index into `options` of the correct answer |
| `created_at` | timestamp | Used to sort the questions |

### `quizusers`: players

| Column | Type | Notes |
|---|---|---|
| `id` | number | Primary key, auto-generated |
| `msisdn` | **numeric** | Stored as a number: `+60 12-345 6789` → `60123456789`. **Leading zeros are lost.** |
| `name` | text | Display name, 2–20 characters (checked in the app) |
| `points` | number (real) | Spark Points total. Supabase default 0 |
| `streak` | number (bigint) | Default 0. **Simple counter:** +1 for every completed quiz (not yet tied to calendar days) |
| `created_at` | timestamp | |
| `is_Dev` | boolean | **Developer account** (testing): may play more than once a day. Set by hand in Supabase. Loaded with the player (`USER_COLUMNS`). Note the capital D: the column name is case-sensitive (`is_dev` doesn't exist). |
| `last_date_played` | date, nullable | Malaysia date (`YYYY-MM-DD`) of the player's last completed quiz; `null` = never. Set by `recordQuizCompletion`. "Played today" = equals today in Malaysia, so it resets by itself at midnight. Replaced `day_completed` (2026-12-08); the old column is still in the table but unused and can be dropped. |

### Permissions needed (row-level security)

With the publishable key, the app needs these permissions:

| Table | select | insert | update | delete |
|---|---|---|---|---|
| `quizquestions` | ✅ load questions | ✅ Admin add | — | — |
| `quizusers` | ✅ lookup, points read | ✅ register | ✅ add points | ✅ Admin reset (**testing only**) |

---

## 10. Module and function reference

### `src/lib/supabase.ts`

| Export | Description |
|---|---|
| `getSupabaseClient()` | Returns a single shared Supabase client, created on first use from the `VITE_SUPABASE_*` variables. Throws if they're missing. |
| *(type)* `Database` | Row/Insert/Update types for `quizquestions` and `quizusers` |

### `src/lib/cdsdk.ts`

| Export | Description |
|---|---|
| `captureMsisdn(): Promise<MsisdnStatus>` | Calls `cdsdk.getUserInfo()`, reads `idNumber`, and returns `captured` or `unavailable`. Never throws. |
| *(type)* `MsisdnStatus` | See [§7](#7-state-model) |

### `src/lib/questions.ts`

| Export | Description |
|---|---|
| *(type)* `QuizQuestionRow` | One `quizquestions` row (without `created_at`) |
| *(type)* `NewQuizQuestion` | `QuizQuestionRow` without `id` (for inserts) |
| `DIFFICULTIES` | `["easy", "medium", "hard"]` |
| `QUESTION_COLUMNS` | The column list for selects |

### `src/lib/users.ts`

| Export | Description |
|---|---|
| *(type)* `QuizUser` | One `quizusers` row |
| `toMsisdnNumber(msisdn)` | Strips non-digits and returns a `number`. Throws if no digits are left. |
| `findUserByMsisdn(msisdn)` | Returns the `QuizUser` or `null` (API call 3) |
| `createUser(msisdn, name)` | Inserts a player (points and streak use their defaults) and returns the new row (API call 4) |
| `recordQuizCompletion(userId, earned)` | Saves a finished quiz for **today in Malaysia**: reads points, streak, `last_date_played` and `is_Dev`; throws `AlreadyPlayedError` if already played today (**unless `is_Dev`**); otherwise writes `points + earned`, `streak` (unchanged if today already counted, which only happens for devs; +1 if last played yesterday; else 1) and `last_date_played = today` in **one** update. Non-devs' update carries the not-played-today filter (API calls 5a, 5b) |
| `resetPoints(userId)` | **Testing only.** Sets `points` and `streak` to 0 (API call 7). It doesn't update `App`'s copy of the player, so the screen shows the old values until the app reloads. |
| *(type)* `LeaderboardEntry` | `{ id, name, points, rank }`. No MSISDN, since every player sees this list. |
| `fetchLeaderboard()` | All players, highest points first (ties: lower id first), each given a rank (API call 8). **Competition ranking:** equal points share a rank and the next rank skips, e.g. 50, 50, 40 → 1, 1, 3. |
| `hasPlayedToday(user)` | `last_date_played` equals today in Malaysia |
| `canPlayToday(user)` | `user.is_Dev \|\| !hasPlayedToday(user)`. The one rule Home and the quiz page use to allow a quiz |
| `currentStreak(user)` | The streak as it stands now: the saved `streak` if they played today or yesterday, otherwise 0 (a missed day breaks it) |
| `AlreadyPlayedError` | Thrown when today's quiz was already completed. Message: "You've already completed today's quiz. Come back tomorrow!" |
| `setLastPlayed(userId, date \| null)` | **Testing only.** Sets or clears `last_date_played` (API call 8b) |
| `deleteAllUsers()` | **Testing only.** Deletes every player and returns the count (API call 6) |
| *(type)* `PlayerStatus` | See [§7](#7-state-model) |

### `src/lib/rewards.ts`

**Simulation only:** nothing here talks to Supabase.

| Export | Description |
|---|---|
| *(types)* `Voucher`, `OwnedVoucher` | A voucher on sale (`id`, `brand`, `title`, `detail`, `cost`, `icon`) and one bought this session (`voucherId`, `purchasedAt`) |
| `VOUCHERS` | 9 vouchers: ZUS Coffee and Tealive (70 pts), Grab (75), GrabFood, foodpanda and Shopee (80), Lazada, Touch 'n Go eWallet and GSC (85). **Pricing:** about a week of play at 60% correct buys one: a day at 3 of 5 right is 5 + 3 × 2 = 11 points, so a week is about 77. |
| `findVoucher(id)` | The voucher with that id, or `undefined` |

### `src/lib/time.ts`

The quiz day runs from **midnight to midnight in Malaysia** (`Asia/Kuala_Lumpur`, UTC+8, no daylight saving), whatever time zone the phone is in.

| Export | Description |
|---|---|
| `MALAYSIA_TZ` | `"Asia/Kuala_Lumpur"` |
| `malaysiaDate(at?)` | `"YYYY-MM-DD"` in Malaysia for a moment (uses `Intl.DateTimeFormat("en-CA", { timeZone })`). Same format as the Supabase `date` column, so they compare directly. **Don't** use `toISOString()`: that's the UTC date, which changes at 8am in Malaysia. |
| `todayInMalaysia()` / `yesterdayInMalaysia()` | Today's / yesterday's Malaysia date |
| `todayLabelInMalaysia()` | Home hero label, e.g. "Tue 8 Dec" |
| Limitation | Uses the phone's clock, so a changed clock could play twice in one real day. The fix is a Supabase function that takes the date from the database (see limitation #10). |

### `src/lib/points.ts`

| Export | Description |
|---|---|
| `POINTS` | `{ completeQuiz: 5, perCorrect: 2, perfectBonus: 5 }` |
| `calculatePoints(correct, total): PointsAward` | Returns `{ lines: [{label, points}], total }` (see [§11](#11-game-logic)) |
| *(types)* `PointsLine`, `PointsAward` | Breakdown types |

### `src/App.tsx`

| Function | Description |
|---|---|
| `App()` | Root component. Holds the state, runs the two effects on start, and picks the screen (numbered steps 1–5 in the code comments). |
| effect: capture → lookup | `captureMsisdn()`, then `lookUpPlayer()` if a number was captured; otherwise the player becomes `guest`. Uses an `isMounted` flag so a late reply can't update an unmounted component. |
| effect: `loadQuestions()` | API call 1 |
| `lookUpPlayer(number, isCurrent?)` | Sets `checking`, then `registered`, `new` or `error` |
| `testLogin(number)` | **Testing only** (Start page `onTestLogin`). Keeps the digits; throws if there aren't 8–15. Sets `msisdn` to `captured` with that number (as if the CDSDK gave it), clears the rewards simulation, runs `lookUpPlayer`, then starts the app: Home for an existing player, the name screen for an unknown number (which then creates a player with it). Sets the `usedTestLogin` ref so a late CDSDK result can't overwrite it with `guest`. |
| `registerPlayer(name)` | Used by the Username screen. `createUser()`, then `registered`. Throws if there's no MSISDN. |
| `addQuestion(question)` | Used by Admin. API call 2, then adds the row to `questions`. |
| `setLastPlayedForTesting(when)` | Used by Admin (`onSetLastPlayed`, testing). `"never"` clears `last_date_played`; `"yesterday"` sets it to yesterday (Malaysia). Updates `player` with the returned row. |
| `completeQuiz(earned)` | Used by Quiz (`onCompleteQuiz`). Returns `null` for non-registered players; otherwise `recordQuizCompletion()`, updates `player` (so Home and the quiz top bar refresh), and returns the updated row with this session's voucher spending taken off its points. |
| `vouchers`, `spentPoints` (state) | **Rewards simulation.** Vouchers bought this session (`OwnedVoucher[]`, newest first) and the points spent on them. Memory only: reloading the app empties both. |
| `buyVoucher(voucherId)` | Used by Rewards (`onBuyVoucher`). Throws with a message for the player if: the voucher doesn't exist, the player is a guest, they already own it (**one of each**), or they can't afford it. Otherwise adds the cost to `spentPoints` and the voucher to `vouchers`. No Supabase call. |
| `shownPlayer` | The `player` every page receives: for registered players, `points` = saved points − `spentPoints` (never below 0), and `streak` = `currentStreak()` (0 after a missed day). So Home, the quiz top bar and Rewards all show the same values. |
| `resetUsers()` | Used by Admin (testing). `deleteAllUsers()`, clears the simulated vouchers and spending, then looks up the current number again (so the player becomes `new`). |
| `resetPoints()` | Used by Admin (testing). Sets points and streak to 0 in Supabase and clears `spentPoints` (vouchers are kept). |
| `renderScreen()` | Returns the screen for the current step (1–5). `App` wraps it in the kit's `.app` frame (phone-width, full height; each screen scrolls inside it). Loading uses the kit's skeletons; the error uses its EmptyState card with "Try again". |

### `src/Quiz.tsx`

| Item | Description |
|---|---|
| `QUESTIONS_PER_ROUND` | `5` |
| `shuffle(items)` | Fisher–Yates shuffle; returns a new array |
| `buildRound(pool)` | Shuffles the question bank, takes 5, shuffles each question's options and remaps `answerIndex` ([§11](#11-game-logic)) |
| `choose(optionIndex)` | Locks the answer (one tap per question, no separate "Check" step); adds 1 to `score` if correct and records right/wrong in `outcomes` (colours the progress segments). Ignored once the question is answered or timed out |
| Timer (effect) | `QUESTION_MS = 15_000`. While `isPlaying` (a question showing, not answered, not finished, not blocked) it sets a deadline and ticks every `TIMER_TICK_MS` (100 ms) into `msLeft`. At 0: `timedOut = true` and a `false` outcome (wrong). Restarts for each question (`index`); cleared when answered or the page closes |
| `timedOut`, `msLeft` (state) | Whether the current question ran out of time, and the time left. `isAnswered` = an answer tapped **or** timed out. `next()` resets `timedOut` |
| `formatSeconds(seconds)` | "0:15"-style text for the timer (the kit's format) |
| `next()` | Moves to the next question. On the last question it calls `calculatePoints`, shows the results and calls `savePoints` |
| `savePoints(earned)` | Calls `onCompleteQuiz` and sets `SaveStatus` (`saving` / `saved {points, streak}` / `guest` / `error`). Results text: "Saved! You now have N Spark Points and a N-day streak." An `AlreadyPlayedError` shows as the save error. |
| `alreadyPlayed` (state) | Worked out once when the page opens: registered and `!canPlayToday` (so devs are never blocked). If true, the page shows only an EmptyState card "You've played today!" with "Back to home", so opening `/quiz` directly can't start a second round. (Checked once, so finishing today's quiz doesn't replace the results.) |
| `resultTitle(score, total, name?)` | "Perfect score, {name}!" / "Brilliant, {name}!" / "Nice work, {name}!" / "Good try, {name}!" (no name for guests) |
| Question UI | Kit's Quiz screen: shrink header with back to Home; **QuizTopBar** (Timer=On: 5 progress segments, grey to-do, blue current, green/red answered; streak pill; the player's points chip, registered only; then the 15-second timer bar and "0:15" text, red and pulsing in the last 5 s); "QUESTION n OF 5 · CATEGORY"; question, with the **CategoryBackground** art for its category behind it; **AnswerTile**s A–D (tones default → correct / wrong / disabled). After a tap or time running out, the **FeedbackPanel** slides up: "Correct!" (green) with a "+2 pts" chip and the category/difficulty, "Not quite" (red) or "Time's up!" (grey, timer icon) with "The answer is X."; button "Continue" / "Got it" / "See results". |
| Results UI | Kit's **ResultsCard** (final state, no tally animation): navy band with title, total pts, "n of 5 correct" and the segments; **ScoreLine**s for the breakdown and total; save status line ("Try saving again" on error); buttons "See leaderboard" and "Back to home". **No "Play again"** (one quiz a day). |
| Leaving | The back button throws away the current round; coming back starts a new one. (The kit's "leave quiz?" confirmation isn't built yet.) |

### `src/Home.tsx`

Layout follows the kit's Home screen (Q-01).

| Item | Description |
|---|---|
| `Home()` | Reads `player` from the Outlet context. `user` = `player.user` when `registered`, otherwise `null` (guest). |
| Header | `PageHeader` "Hi, {name}" / "Hi, Guest" with "Welcome to the Daily Quiz" under it |
| Stat pills | `StatPill` streak (`user.streak`, "day streak") and points (`user.points`, "Spark Points"), or "–" for guests. Values come from the `quizusers` row loaded at start-up and updated after each quiz. No extra API call. (The kit's third pill, weekly rank, isn't shown yet.) |
| Hero card | Kit's QuizHeroCard (Ready): "Today · {date}", a "{n}-day streak" chip when the streak is above 0, "Daily Quiz", and the yellow "Take the Daily Quiz!" button. It calls `startQuiz()`: if `!canPlayToday(user)` (played today in Malaysia, and not a dev) it opens the dialog; otherwise `navigate("/quiz")`. Guests always go to the quiz. |
| This week | `SectionTitle` + `<StreakWeek streak={user ? user.streak : 0} />` |
| `showDoneMessage` (state) | `true` while the "You've played today!" `Dialog` (kit's CD/Dialog, blue info icon) is open. "Got it" or a tap on the scrim closes it. |
| Date | Hero card label from `todayLabelInMalaysia()` |

### `src/StreakWeek.tsx`

| Item | Description |
|---|---|
| `StreakWeek({ streak })` | The kit's WeekStrip: seven DQ/StreakDay circles labelled M T W T F S S. `filled = min(streak, 7)`. Each day is `done` (index < filled: yellow, flame), `today` (index == filled: yellow ring, flame) or `future` (grey). The kit's `missed` state isn't used yet. |
| Current behaviour | **Simple counter**, same as the streak: it fills from Monday by the number of completed quizzes, not by the days actually played. A streak of 7 or more shows all seven filled. |
| Later | Fill by the real days played this week (needs per-day records, e.g. the parked `quizattempts` design). |

### `src/Leaderboard.tsx`

| Item | Description |
|---|---|
| `Leaderboard()` | Calls `fetchLeaderboard()` in an effect each time the page opens (with an `isCurrent` flag against late replies). Status: `loading` / `loaded{entries}` / `error{message}`. Doesn't go through `App`, because the list isn't shared state. |
| `Podium({ entries })` | Kit's DQ/Podium: the first 1–3 entries, left-to-right 2nd, 1st (crown, larger avatar), 3rd. Each place: initial avatar, name, points, and a block showing the **place** (1, 2, 3) as in the kit, so with tied points it can differ from the rank in the list. Missing places keep their space. |
| `LeaderRow({ entry, isYou })` | Kit's DQ/LeaderRow: rank, initial avatar, name, "N pts". Your row is highlighted with "You" under the name. |
| Ranked list | Every player (top 3 included). If you're on the board, your row is also **pinned** above the tab bar (the kit's pinned "you" row); guests have none. |
| Loading / error | Kit's skeletons / EmptyState card |
| Empty state | "No players yet. Be the first to take the quiz!" |

### `src/CategoryBackground.tsx`

| Item | Description |
|---|---|
| `CategoryBackground({ category })` | The kit's DQ/CategoryBackground (Style=Big icon): one large line icon per category, tilted −12° and cropped into the bottom-right of the quiz area, behind the question (kit CSS `.category-bg`, colour Bright-blue/50). Drawn by Quiz inside `.quiz-stage` for the current question. |
| `PATHS` | Art for the 11 kit categories, path data copied verbatim from `ds category-art.js`: Science, Countries, Animals, History, Sports, General Knowledge, Arts & Music, Geography, Food & Drink, Technology, Literature. These match the `quizquestions` categories exactly (checked 2026-12-07). |
| Unknown category | Draws nothing, so a new category added on Admin shows no art (no error). The name must match exactly, including case and "&". |
| Clip id | `useId()` gives each instance its own `clipPath` id |

### `src/components.tsx`

React versions of the designer's kit components (`ds components.js`). Each outputs the kit's markup and class names, so the kit's CSS styles it. Only the ones the app uses are here; add more from the kit as features need them.

| Export | Kit component | Notes |
|---|---|---|
| `PageHeader({ title, sub?, variant?, backTo? })` | NGCA Page Header | `default` (big title) or `shrink` (quiz). `backTo` adds the round back button; without it the nav row is left out. `sub` is an app addition (Home greeting). |
| `SectionTitle({ title })` | CD/SectionTitle | No "See all" link yet |
| `Button3D({ variant, type?, … })` | DQ/Button3D | `variant`: primary / success / error / yellow / secondary; disabled turns grey. `type` stays the HTML button type (`"submit"` in forms). |
| `SmallButton({ variant, … })` | DQ/SmallButton | primary / secondary / success |
| `StatPill({ type, value, label })` | DQ/StatPill | streak / points / rank |
| `MultiplierChip({ type })` | DQ/MultiplierChip | points / streak / speed / combo / double |
| `ProgressSegment({ state })` | DQ/ProgressSegment | todo / current / correct / wrong |
| `ScoreLine({ type, label, value })` | DQ/ScoreLine | default / bonus / multiplier / total |
| `Avatar({ name, size? })` | Profile picture | Shows the player's **initial** on the yellow circle (no pictures yet) |
| `TabBar({ active })` | DQ/TabBar | Home / Leaderboard / Rewards / Admin (red icon). The kit's Friends tab isn't included yet. |
| `Badge({ kind })` | Badge (library) | primary / success / gray |
| `TabsPrimary({ items, value, onChange })` | NGCA tabs (Primary) | Pill-shaped segmented tabs |
| `Sheet({ title, onClose, children })` | CD/SheetHeader + sheet | Bottom sheet over the screen; the scrim or ✕ closes it |
| `Toast({ kind, top?, children })` | DQ/Toast | Success or error pill near the bottom; `top` moves it to the top while a sheet is open. The page controls how long it shows. |
| `Dialog({ icon, tone?, title, body, onClose, children })` | CD/Dialog | `tone="info"` = blue icon (kit's is red); children are the buttons |
| `EmptyCard({ icon, title, text, warn?, actionLabel?, onAction? })` | DQ/EmptyState | Empty and error states |
| `Skeleton({ height, style? })` | DQ/Skeleton | Loading placeholder |

### `src/icons.tsx`

| Export | Description |
|---|---|
| `Icon({ name, size?, className? })` | One component for every icon. The paths are the kit's icon set (`ds icons.js`, from Figma: 24×24, stroke 2, colour from `currentColor`), plus `shield` (Admin tab, app addition). |
| *(type)* `IconName` | Every available name (check, x, flame, star, zap, trophy, crown, home, clock, wifi-off, …) |

### `src/Rewards.tsx`

Follows the kit's Rewards screen (Q-60) and reward sheet (Q-61). **Simulation:** purchases live in App's memory only.

| Item | Description |
|---|---|
| Summary card | Kit's `rewards-summary`: "{points} Spark Points" (spendable) and "{n} vouchers collected"; guests see "Playing as a guest" |
| Tabs | `TabsPrimary`: **Shop** and **My vouchers (n)** |
| Shop | Every voucher as a kit RewardRow (icon tile, brand, what you get, badge). Badge: "Owned" (green), "{cost} pts" (blue if affordable, grey if not) |
| My vouchers | Bought vouchers, newest first, "bought {time}" and a green "Ready to use" badge. Empty: EmptyState card with "Go to shop" |
| Voucher sheet | Kit reward detail: tile, brand, title, badge, details box (Details + Cost or Bought). Shop button: yellow "Exchange for {cost} pts", or a disabled button saying why not ("Already in My vouchers", "Guests can't exchange points", "Need {n} more points"). My vouchers button: **"Claim now"**, which only shows the error toast **"Nope you cant haha"**. |
| `buy(voucher)` | Calls `onBuyVoucher`; success closes the sheet and toasts "{brand} voucher added to My vouchers"; an error toasts its message |
| Toast | Shown for 2.5 s (`TOAST_MS`); at the top of the screen while a sheet is open |

### `src/Admin.tsx`

| Item | Description |
|---|---|
| Add-question form | Question, Category (with existing categories as suggestions), Difficulty, Answers A–D (C and D optional), Correct answer (lists only the answers that have text) |
| `setOption(slot, value)` | Updates one answer; clears the correct-answer choice if that answer is emptied |
| `addQuestion(event)` | Checks the form, drops empty answer slots and **remaps the chosen slot to its saved position**, then calls `onAdd` |
| `resetUsers()` | `window.confirm`, then `onResetUsers`, then shows "Deleted N players" |
| Questions table | All the questions, with the correct answer's text |
| Layout | `PageHeader` "Admin", the form in a white card, "Testing tools" in a red-tinted card (kit library buttons: red "Reset all players", outlined "Reset Points" / "Clear last played date" / "Set last played to yesterday"), a "Last played: … · Today (Malaysia): … · Developer (is_Dev): …" line, "Question bank (N)" table, tab bar |

### `src/Username.tsx`

| Item | Description |
|---|---|
| `NAME_MIN` / `NAME_MAX` | 2 / 20 |
| `handleSubmit` | Checks the length, disables the button while saving, calls `onSubmit(name)`, shows any error |

### `src/Start.tsx`

| Item | Description |
|---|---|
| `Start({ msisdn, player, onStart })` | The landing page from the earlier "Pocket Passport" prototype, restyled with the new kit (navy hero band, kit text styles, `Button3D`). Daily Quiz copy: "Test your knowledge every day", "Let's play", "5 questions · about 2 minutes". The hero images are still the old travel ones. |
| `describePlayer(player)` | Text for the temporary `Player:` debug line |
| `TestLogin({ onTestLogin })` | **Testing only.** Dashed card under the debug lines: "Phone number (MSISDN)" field and "Log in". Shows the error from `testLogin` (e.g. too few digits). Remove before launch. |

---

## 11. Game logic

### Building a round (`buildRound`)

1. Shuffle the whole question bank and take the first 5 (all of them if there are fewer than 5).
2. For each question, shuffle the **positions** `[0..n-1]` (for example, to `[3, 2, 0, 1]`), then:
   - `options = order.map(i => original[i])`
   - `answerIndex = order.indexOf(originalAnswerIndex)`

   Shuffling positions instead of answer text keeps track of where the correct answer went, even if two options have the same text.
3. A new round is built when the quiz page loads. (There's no "Play again": one quiz a day.)

### Answering

- The first tap locks the answer. All the options are then disabled and can't be changed (rule 2).
- The correct answer shows green ✓, a wrong pick shows red ✗, and the other options fade.
- **15 seconds per question** (rule 2). The countdown starts when the question appears and stops when it's answered.
  - It counts down to a fixed deadline (`Date.now() + 15 s`) and redraws every 100 ms, so it stays accurate on a slow phone and keeps running if the app goes to the background.
  - The kit's timer bar shrinks from full to empty with "0:15 … 0:00"; in the **last 5 seconds** it turns red and pulses (`is-low`).
  - **Time's up = wrong:** the question locks, the correct answer is shown, the segment turns red, it scores 0 points, and the grey "Time's up!" panel appears with a blue "Continue".
  - Leaving the page (back button) stops the timer and throws the round away, as before.

### Spark Points (`calculatePoints`)

| Item | Points | Condition |
|---|---|---|
| Quiz completed | +5 | Always, when the round is finished |
| Each correct answer | +2 × correct | |
| Perfect score bonus | +5 | `correct === total` |

Examples: 5/5 = **20**, 4/5 = **13**, 0/5 = **5**.

**When points are awarded:** in `next()`, when "See results" is pressed on the last question. This is a click handler, not a `useEffect`, so React StrictMode's double-run of effects can't award the points twice.

**Saving:** `onCompleteQuiz` → `App.completeQuiz` → `recordQuizCompletion` (read, then write points **and** streak together). Home and the header pill update from the returned row. Guests get the breakdown but nothing is saved.

### Daily rules and streak (Malaysia time)

- **One quiz per day**, where a day is midnight to midnight in Malaysia (`lib/time.ts`). `quizusers.last_date_played` holds the Malaysia date of the last completed quiz.
  - Home's button opens the "You've played today!" dialog when `hasPlayedToday`.
  - The quiz page shows a "You've played today!" card instead of questions (covers opening `/quiz` directly).
  - There's no "Play again".
  - Saving refuses a second completion the same day (`AlreadyPlayedError`), including two saves racing, thanks to the update's not-played-today filter.
  - **Developer accounts** (`is_Dev = true`) skip all three checks (Home, quiz page, save) so they can replay for testing. A same-day replay adds the points but leaves the streak unchanged.
  - An attempt only counts when finished: leaving halfway lets you start again (the open decision "count at start or at finish" is still the player-friendly one).
- **Day streak**, saved in the same update as the points:
  - last played **yesterday** → `streak + 1`;
  - anything else (first quiz, or a missed day) → `1`.
  - Shown streak = `currentStreak()`: the saved value if they played today or yesterday, otherwise **0**, so a broken streak shows 0 straight away even before they play again.
- **Not yet:** the +10 (3-day) and +30 (7-day) streak bonuses; the week strip still fills from Monday by the streak count, not the actual days played.

**Persistence:** points are stored only in Supabase. On every app start, `findUserByMsisdn` loads the latest total.

---

## 12. Design system and styling

**Source (2026-12-07 onwards):** the designer's kit `cd-daily-quiz-web` (Figma page "CD Mini Daily Quiz", file `1Y8xPgXBkQyZkMdDiqpN7f`). **All UI work follows this kit from now on.** It replaced the earlier "Pocket Passport" prototype styles (`src/style.css`, deleted).

- **How it's brought in:**
  - `src/styles/ds/*.css` are the kit's CSS files **copied unchanged**: `tokens.css` (Figma variables), `base.css` (text styles, app frame, header, tabs, dialog, sheet), `components.css` (one block per `DQ/*` component), `screens.css`, `motion.css` (keyframes, 3D press). Don't edit them; override in `app.css`, so a new kit version can be dropped in.
  - `src/styles/app.css` holds what the kit doesn't cover (start page, form fields, admin cards and table, initial avatars, the 3-tab bar with the red Admin icon, the info dialog icon), built only from the kit's tokens.
  - `src/components.tsx` and `src/icons.tsx` are React versions of the kit's `components.js` / `icons.js` (see [§10](#10-module-and-function-reference)).
- **Tokens:** bright blue (`--bright-blue-500` #0064dc, `-700` for 3D bases), navy (`--navy-blue-900` #000d42 for hero cards), Digi yellow (`--digi-yellow-400` #ffe633), success/error/gray scales; radii `--rounded-lg/2xl/full`, `--radius-dialog`; 3D base heights `--base-chip/tile/hero` (3/4/6 px).
- **Type:** Montserrat 700 headings (`.t-h1`–`.t-h5`), Lato 400/700 body (`.t-lg-b`, `.t-base-b/-r`, `.t-sm-b/-r`, `.t-xs-b/-r`, `.t-xxs-b`); `.c-secondary` / `.c-tertiary` colours.
- **"Playful 3D" look:** buttons, tiles and pills have a solid darker bottom edge (`box-shadow: 0 Npx 0`); `.dq-press` pushes them down on tap.
- **Layout:** `.app` (max 480 px, full height, centred) holds one `.screen` at a time; `.screen__scroll` scrolls, the tab bar / pinned row / feedback panel stay fixed at the bottom.
- **Kit parts not used yet** (features don't exist): check-before-submit, other question types (multi-select, true/false, fill-in, match, order), points pop-ups and confetti, results tally animation and rank, streak sheet, friends, invite card, rewards filters and month groups, review screen, leaderboard filters, "leave quiz?" dialog, reduce-motion switch, profile pictures (`assets/avatars/`).
- **Images:** the four start-page images from the old prototype stay in `src/assets/start/*.webp`.

---

## 13. Testing tools and how to test

### Temporary debug UI (remove before launch)

| Where | What |
|---|---|
| Admin → Testing tools | **Reset Points**: sets the current player's points and streak to 0 (reload to see it, because App's `player` copy isn't updated) |
| Admin → Testing tools | **Clear last played date** (play today's quiz again; streak shows 0) and **Set last played to yesterday** (play today and see the streak carry on +1). The "Last played · Today (Malaysia)" line shows both dates. Updates the screen straight away |
| Start page | **Log in with an MSISDN**: type any number to log in as that player (or create one with it). Works in a normal browser, no CDSDK needed |
| Start page | `MSISDN: …` line (CDSDK result) and `Player: …` line (lookup result, e.g. `Haris (id 1, 13 pts, streak 0)`) |
| Admin → Testing tools | **Reset all players**: asks for confirmation, then deletes every `quizusers` row |
| Console | `[cdsdk] getUserInfo:` with the SDK's full response |

### Testing in a normal browser

- **No SDK, so guest mode:** the quiz works and points are calculated, but nothing is saved.
- **To try the registered flow without the host app,** define a fake SDK before the app's code runs, for example:
  ```js
  window.cdsdk = { getUserInfo: () => Promise.resolve({ idNumber: "60123456789" }) };
  ```
  This must happen before `main.tsx` runs (for example, in an iframe or an injected script).

### Testing in the CelcomDigi app

1. Open the app: the start page shows your MSISDN and player status.
2. New player: pick a name, then check that the row appears in `quizusers` with `points = 0`.
3. Home shows your name, points and streak. Press "Take the Daily Quiz!".
4. Finish a round: the results say "Saved! You now have N Spark Points.", the ⚡ pill updates, and the Supabase row matches. "Back to home" shows the new total.
5. Close and reopen: Home and the pill show the same total.
6. Admin → Reset all players → you get the name prompt again.

### Typecheck

```bash
npx tsc -b
```

---

## 14. Security notes and known limitations

| # | Issue | Impact | Possible fix |
|---|---|---|---|
| 1 | The publishable key is in the browser bundle, and the tables allow public read/write | Anyone can read every player (MSISDNs, points), change points, or delete players | Move writes to Supabase Edge Functions or RPCs that check the user; tighten the security rules (row-level security) |
| 2 | The Admin page has no authentication | Anyone can add questions or reset players | Add admin authentication; remove the testing tools before launch |
| 3 | One quiz a day uses the phone's clock | Changing the phone's date could allow a second quiz the same real day | Move the save into a Supabase function (RPC) that takes the date from the database |
| 4 | `recordQuizCompletion` reads, then writes (two steps) | The not-played-today filter stops a double save on the same day, so points can't be lost that way any more; it's still two requests | The same Supabase function as #3 (one locked update) |
| 10 | Daily rules run in the browser | The date, the once-a-day check and the streak are decided by the app (Supabase only filters the update), and the table is publicly writable | A Supabase function `complete_quiz` using `(now() at time zone 'Asia/Kuala_Lumpur')::date` |
| 5 | No unique rule on `quizusers.msisdn` | Duplicate players are possible (for example, a double submit) | Add a unique rule in Supabase |
| 6 | `msisdn` is numeric | Leading zeros are dropped | Change the column to `text` if the SDK can return numbers starting with 0 |
| 7 | `idNumber` is assumed to be the MSISDN | It might be a different identifier | Confirm against the real `getUserInfo()` response |
| 8 | Questions are checked and timed in the browser | The correct answers are sent to the browser, so a player could see them; the 15-second timer runs there too, so it could be bypassed | Do the scoring and timing on the server (Edge Function): send questions one at a time and record when each was sent |
| 9 | All 100+ questions load on start | Fine now; slower as the bank grows | Pick each round's questions on the server |
| 11 | The rewards shop is a simulation | Vouchers and spent points live in memory: reloading clears the vouchers and shows the full Supabase points again. Finishing a quiz saves `saved points + earned` (spending isn't saved), and the leaderboard shows saved points | Store purchases in a Supabase table and deduct points there, ideally on the server |
| 12 | The Start page has a test login | Anyone can log in as any player by typing their number | Remove `TestLogin` (and `App.testLogin`) before launch |
| 13 | `is_Dev` is trusted from the browser | With the table publicly writable, anyone could set `is_Dev` on their own row and replay daily | Check it on the server (in the `complete_quiz` function), or remove it before launch |

---

## 15. Game rules: implementation status

Rules provided on 2026-11-30. Point values are "illustrative, subject to finalisation". Status as of **2026-12-09**.

**Key:** ✅ done · ✅ (app-side) done, but enforced in the browser (see [§14](#14-security-notes-and-known-limitations)) · ⚠️ partly done or simulated · ❌ not started

**Summary (24 rules):** 13 done (6 of them app-side), 5 partly done or simulated, 6 not started.

### 1. Daily participation

| Rule | Status | Notes |
|---|---|---|
| One attempt per customer per day | ✅ (app-side) | `last_date_played` on Malaysia time (`lib/time.ts`). Home dialog, quiz page block, no "Play again", and the save refuses a second completion the same day. Developer accounts (`is_Dev`) are exempt. Uses the phone's clock (limitation #3). An attempt only counts once finished, so leaving halfway lets you start again |
| 5 multiple-choice questions | ✅ | `QUESTIONS_PER_ROUND = 5` |
| New question set every day | ⚠️ Partly | A random 5 every round, different per player. Not a shared, fixed daily set |
| Complete all 5 to earn participation points | ✅ | Points are only worked out and saved after the last question |

### 2. Answering

| Rule | Status | Notes |
|---|---|---|
| 4 options, 1 correct | ⚠️ Partly | 22 of the 100 questions in the bank have 2 options (True/False) |
| 15 seconds per question | ✅ (app-side) | Kit timer bar in the quiz top bar; red and pulsing in the last 5 seconds. Runs in the browser (limitation #8) |
| Answers locked once submitted | ✅ | Tapping an answer locks it immediately |
| Unanswered (timed out) = incorrect | ✅ (app-side) | Locks the question, shows "Time's up!" and the correct answer, red segment, 0 points |

### 3. Spark Points

| Rule | Status | Notes |
|---|---|---|
| Complete all 5 = 5 points | ✅ | `POINTS.completeQuiz` in `lib/points.ts` |
| Each correct answer = 2 points | ✅ | `POINTS.perCorrect` |
| All 5 correct = +5 bonus | ✅ | `POINTS.perfectBonus` |
| 3-day streak = +10 bonus | ❌ Not started | The day streak now exists, so this can be added in `recordQuizCompletion` / `calculatePoints` |
| 7-day streak = +30 bonus | ❌ Not started | Same as above |
| Points awarded on completion | ✅ | Saved to `quizusers.points` when the results screen opens |

### 4. Streaks

| Rule | Status | Notes |
|---|---|---|
| Kept by completing a quiz every calendar day | ✅ (app-side) | +1 when last played yesterday (Malaysia time); a dev's same-day replay leaves it unchanged |
| Missing a day resets it to 0 | ✅ (app-side) | Shown as 0 as soon as a day is missed (`currentStreak`); restarts at 1 on the next quiz |
| Bonuses at milestones | ❌ Not started | See rule 3. The Home week strip also still fills by streak count, not the actual days played |

### 5. Rewards

| Rule | Status | Notes |
|---|---|---|
| Spark Points redeemable for rewards | ⚠️ Simulated | Rewards tab: 9 lifestyle vouchers (Grab, Shopee, ZUS…) bought with points. In memory only: nothing saved, cleared on reload, "Claim now" doesn't redeem. No data passes, reload vouchers or bill rebates yet |
| Each reward has a points cost | ⚠️ Simulated | 70–85 points, about a week of play at 60% correct |
| Each reward has a redemption limit | ⚠️ Simulated | One of each voucher per player, per session |
| Subject to availability | ❌ Not started | No stock |

### 6. Fair play

| Rule | Status | Notes |
|---|---|---|
| One attempt per account per day | ✅ (app-side) | Same as rule 1 |
| No automation, scripts or fraud | ❌ Not started | Correct answers are sent to the browser, points are calculated there, and the tables are publicly writable (limitations #1, #8, #10, #13) |
| CelcomDigi may withhold or remove points | ❌ Not started | No admin tool for adjusting a player's points (only the testing "Reset Points") |

---

## 16. Changelog

| Date | Commit | Change |
|---|---|---|
| 2026-11-27 | `cffb53b` | Login page removed; Start page added from the designer's prototype |
| 2026-11-30 | `ef75d53` | General trivia quiz page (5 hardcoded questions) |
| 2026-11-30 | `c020c03` | Shuffled questions and answers |
| 2026-12-01 | `42ef3d1` | Switched the data source to the Supabase `quizquestions` table |
| 2026-12-01 | `1a6675f` | Flashcards replaced by the quiz system; Admin form saves questions; quiz uses Supabase questions |
| 2026-12-02 | `a1afe0c` | MSISDN captured from CDSDK `getUserInfo()` |
| 2026-12-02 | `afa0556` | `quizusers` table: player lookup by MSISDN, first-visit username, registration |
| 2026-12-02 | `5b4ee6f` | Admin testing tool: Reset all players |
| 2026-12-02 | `a5b3d48` | Spark Points: calculated on completion, saved to `quizusers.points`, shown in the header |
| 2026-12-02 | — | This technical documentation added |
| 2026-12-02 | `c8982ad` | Home page (`/`): name, Spark Points, streak, "Take the Daily Quiz!"; quiz moved to `/quiz`; shared `icons.tsx` |
| 2026-12-02 | `b42d56d` | Testing: "Reset Points" button on Home (`resetPoints`) |
| 2026-12-02 | `5ef6109` | Simple streak counter: +1 per completed quiz, saved with the points (`recordQuizCompletion`) |
| 2026-12 | `20b8607`–`f2a6017` | `day_completed` column; debug buttons (Reset Points, Reset Day Completed) moved to Admin |
| 2026-12-07 | `4e6d9e2` | Home: "You've played today!" popup when `day_completed` is true |
| 2026-12-07 | `bfa3e16` | Leaderboard page (`/leaderboard`) with a top-3 podium; footer tab bar (Home / Leaderboard / Admin, red Admin icon), hidden during the quiz; Home header's Admin link removed |
| 2026-12-07 | — | **UI overhaul to the designer's new design system** (`cd-daily-quiz-web`): kit CSS in `src/styles/ds/`, `components.tsx`, `Icon`; every screen restyled (Home hero card and stat pills, quiz top bar / answer tiles / feedback panel, results card, podium and leader rows with your row pinned, tab bar per screen, CD/Dialog). `style.css` and `BottomNav.tsx` removed. Page title "CelcomDigi Daily Quiz". |
| 2026-12-07 | — | Quiz: category background art behind each question (kit DQ/CategoryBackground, `CategoryBackground.tsx`) |
| 2026-12-07 | `665c9ae` | Start page text rewritten for the Daily Quiz (was "Pocket Passport" travel trivia) |
| 2026-12-07 | — | Home: Monday–Sunday week streak tracker (`StreakWeek`), filled by the streak count for now |
| 2026-12-08 | — | Rewards tab (simulation): voucher shop with Spark Points prices, one of each voucher, "My vouchers" with "Claim now" ("Nope you cant haha"); kit Badge, TabsPrimary, Sheet and Toast components |
| 2026-12-08 | — | Testing: "Log in with an MSISDN" form on the Start page (`App.testLogin`) |
| 2026-12-08 | — | Daily rules on Malaysia time: `last_date_played` replaces `day_completed`; one quiz per day (Home, quiz page, save), calendar-day streak, "Play again" removed; `lib/time.ts`; Admin "Clear last played date" / "Set last played to yesterday" |
| 2026-12-08 | — | `is_Dev` developer accounts can replay the daily quiz: loaded with the player, `canPlayToday()` on Home and the quiz page, save skips the once-a-day check (streak unchanged on a same-day replay); fixes the quiz page's "played today" block, which had stopped working for everyone |
| 2026-12-09 | — | 15-second timer per question (kit QuizTopBar Timer=On; red in the last 5 s); time running out locks the question as wrong with the "Time's up!" feedback |
