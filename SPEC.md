# Personal Goals Tracker — SPEC.md

## 1. Product Overview

Build a small private web application for tracking personal goals every day.

The app replaces a manual spreadsheet where each row is a goal/direction and each column is a calendar day. For each goal and day, the user records a score:

- `0` — nothing meaningful was done
- `1` — some progress was made
- `2` — strong progress was made

Each score can have one short comment.

The key feature is AI-assisted daily entry. In the evening, the user opens the app, dictates a short summary of the day in Russian using mobile keyboard dictation, and the app uses OpenAI to convert that text into structured daily goal entries. The user reviews and edits the result before saving.

This is a private single-user app. It will be deployed on a Hetzner server and run with PM2. No database is required for MVP. Data is stored in JSON files.

---

## 2. Tech Stack

### Frontend

- React
- Vite
- TypeScript
- CSS Modules or plain CSS
- Mobile-first responsive UI

### Backend

- Node.js
- Express
- TypeScript
- File-based JSON storage
- OpenAI API integration from backend only

### Deployment

- Hetzner VPS
- PM2
- No Docker
- No database
- Node.js app served behind nginx or directly by Node during MVP

---

## 3. Core Concepts

### Goal

A goal is a tracked direction. Examples:

- `Goal: RP + German`
- `Goal: House`
- `Goal: Car + DL`
- `Goal: Tabme 5k$/M`
- `Magichka`
- `health & sport`
- `family::wife`
- `family::maks`
- `family::maiia`
- `wealth (stocks)`
- `network`
- `homyak`
- `effort at work`

The list is flat. There is no hierarchy or grouping, even if goal names contain `::`.

Goals can be edited in the UI.

Completed goals must not be deleted from history. Instead, each goal has a `completed` flag. Completed goals are hidden from daily entry and AI parsing, but they remain visible in history and analytics.

### Daily Entry

For every active goal on a given day, store:

- `goalId`
- `score`: `0 | 1 | 2`
- `comment`: string

One goal can have only one comment per day.

Default value for every goal is:

```json
{
  "score": 0,
  "comment": ""
}
```

If a goal is not mentioned in the dictated text, the AI must return `score: 0` and an empty comment for that goal.

---

## 4. Functional Requirements

## 4.1 Authentication

The app is private and protected by a hardcoded access key.

### Requirements

- User opens the app.
- If there is no valid auth cookie, show login screen.
- Login screen contains one input: `Access key`.
- If the key matches the server-side configured key, backend sets an HTTP-only cookie.
- All API endpoints must check this cookie.
- If cookie is missing or invalid, API returns `401 Unauthorized`.
- Do not store the access key in localStorage.
- Do not pass the key in URL.

### Environment variable

```bash
APP_ACCESS_KEY=some-secret-key
AUTH_COOKIE_NAME=personal_goals_auth
AUTH_COOKIE_MAX_AGE_DAYS=365
```

Cookie should be:

- HTTP-only
- SameSite=Lax
- Secure in production

---

## 4.2 Goal Management

User must be able to manage goals from the UI.

### Features

- View all goals.
- Add a new goal.
- Rename an existing goal.
- Mark goal as completed.
- Unmark goal as completed if needed.
- Reorder goals manually if easy to implement.

### Rules

- Do not hard-delete goals in MVP.
- Completed goals are not included in daily entry.
- Completed goals are not sent to AI parser.
- Completed goals are still shown in history and analytics.
- Goal IDs must be stable and must not change when title changes.

### Goal schema

```ts
export type Goal = {
  id: string;
  title: string;
  completed: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
};
```

Example:

```json
{
  "id": "goal-house",
  "title": "Goal: House",
  "completed": false,
  "order": 20,
  "createdAt": "2026-05-16T10:00:00.000Z",
  "updatedAt": "2026-05-16T10:00:00.000Z"
}
```

---

## 4.3 Daily Tracking Flow

This is the main flow of the app.

### User flow

1. User opens the app.
2. App chooses the default date.
3. Default date is the latest unfilled day.
4. User can manually select another date.
5. User dictates daily summary into a textarea.
6. User clicks `Parse with AI`.
7. Backend sends dictated text and active goals to OpenAI.
8. Backend returns structured entries for all active goals.
9. UI shows editable entries.
10. User can edit scores and comments.
11. User clicks `Save`.
12. Entries are saved into the monthly JSON file.

### Default date logic

Timezone: `Europe/Berlin`.

Default date should be the latest unfilled day.

Definition of filled day:

A day is filled if there is a saved entry for every goal that was active on that day.

For MVP, simplify this rule:

- A day is filled if the monthly file contains a record for that date and it has at least one saved entry.
- Default date should be the earliest date from recent days that does not have saved entries.
- Search backwards from today for up to 14 days.
- If all recent days are filled, default to today.

This allows the user to fill yesterday if they forgot, including after midnight.

### Manual editing

For every active goal, UI must show:

- goal title
- score selector: `0`, `1`, `2`
- comment input

Score must be validated on frontend and backend.

---

## 4.4 AI Parsing

The app must use OpenAI API from the backend.

The user usually dictates in Russian.

The AI must map the text only to existing active goals.

The AI must not create new goals.

The AI must always return one entry for every active goal.

The AI should always make a decision. No clarification flow is needed. The user will manually fix mistakes before saving.

The original dictated text does not need to be saved.

### OpenAI environment variable

```bash
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-5.5-mini
```

If the selected model name is unavailable in the developer environment, use another current structured-output capable OpenAI model and keep the model configurable via `OPENAI_MODEL`.

### AI input

Backend sends:

- date
- active goals: `id`, `title`
- dictated text

### AI output schema

The backend should force structured JSON output.

```ts
export type AiParseResult = {
  date: string;
  entries: DailyGoalEntry[];
};

export type DailyGoalEntry = {
  goalId: string;
  score: 0 | 1 | 2;
  comment: string;
};
```

### AI rules

System prompt:

```text
You are a personal goals tracking parser.

The user will provide a daily summary, usually in Russian.
Your task is to map this summary to the existing active goals only.

Rules:
- Use only the provided goal IDs.
- Do not create new goals.
- For every active goal, return exactly one entry.
- Score must be only 0, 1, or 2.
- Default score is 0 with an empty comment.
- Use score 1 when the user did something related to the goal.
- Use score 2 only when the user explicitly says this was strong progress, very good work, or asks to set 2.
- If a goal is not mentioned, return score 0 and an empty comment.
- Comments should be short, factual, and in the same language as the user's input when possible.
- Do not include explanations.
- Output strict JSON matching the provided schema.
```

User prompt example:

```text
Date: 2026-05-16

Active goals:
- goal-house: Goal: House
- tabme-5k: Goal: Tabme 5k$/M
- health-sport: health & sport
- family-maks: family::maks

Daily summary:
Сегодня занимался документами по дому, немного поправил Tabme onboarding. С Максом вечером долго играли и это было очень хорошо, поставь там 2.
```

Expected output:

```json
{
  "date": "2026-05-16",
  "entries": [
    {
      "goalId": "goal-house",
      "score": 1,
      "comment": "Занимался документами по дому."
    },
    {
      "goalId": "tabme-5k",
      "score": 1,
      "comment": "Поправил Tabme onboarding."
    },
    {
      "goalId": "health-sport",
      "score": 0,
      "comment": ""
    },
    {
      "goalId": "family-maks",
      "score": 2,
      "comment": "Долго играл с Максом вечером."
    }
  ]
}
```

### Backend validation after AI response

Backend must validate and normalize AI output:

- Remove entries with unknown `goalId`.
- Add missing active goals with `score: 0`, `comment: ""`.
- Clamp invalid score to `0` or reject response.
- Ensure there is exactly one entry per active goal.
- Trim comments.
- Do not save AI result automatically. Return it to UI for review.

---

## 4.5 Monthly JSON Storage

Data must be stored by month.

Directory structure:

```text
server/
  data/
    goals.json
    entries/
      2026-04.json
      2026-05.json
```

### goals.json schema

```ts
export type GoalsFile = {
  version: 1;
  goals: Goal[];
};
```

Example:

```json
{
  "version": 1,
  "goals": [
    {
      "id": "goal-house",
      "title": "Goal: House",
      "completed": false,
      "order": 10,
      "createdAt": "2026-05-16T10:00:00.000Z",
      "updatedAt": "2026-05-16T10:00:00.000Z"
    }
  ]
}
```

### Monthly entries file schema

```ts
export type MonthEntriesFile = {
  version: 1;
  month: string;
  days: Record<string, DayRecord>;
};

export type DayRecord = {
  date: string;
  updatedAt: string;
  entries: DailyGoalEntry[];
};

export type DailyGoalEntry = {
  goalId: string;
  score: 0 | 1 | 2;
  comment: string;
};
```

Example `data/entries/2026-05.json`:

```json
{
  "version": 1,
  "month": "2026-05",
  "days": {
    "2026-05-16": {
      "date": "2026-05-16",
      "updatedAt": "2026-05-16T20:35:00.000Z",
      "entries": [
        {
          "goalId": "goal-house",
          "score": 1,
          "comment": "Worked on house paperwork."
        },
        {
          "goalId": "tabme-5k",
          "score": 0,
          "comment": ""
        }
      ]
    }
  }
}
```

### File write safety

Use atomic writes:

1. Write to temporary file.
2. Rename temporary file to target file.

This reduces risk of corrupted JSON files.

No automatic backups are required in MVP.

---

## 4.6 Monthly View

The app should show a spreadsheet-like month view.

### Desktop layout

Rows:

- goals

Columns:

- days of selected month

Cells:

- score value `0`, `1`, `2`
- visually distinguish 0/1/2 if convenient
- click/tap cell to view or edit comment

### Mobile layout

A full spreadsheet is hard to use on mobile. Use a simpler layout:

- month selector
- list of days
- each day expandable
- inside each day, show goal cards with score and comment

Or alternatively:

- goal selector
- calendar-like list of values for that goal

MVP can use a horizontally scrollable table if faster, but daily entry form must be mobile-friendly.

---

## 4.7 Simple Monthly Analytics

Add simple monthly analytics.

No complex charts are required for MVP.

For selected month, compute per goal:

- `activeDays`: number of days with score `1` or `2`
- `score1Days`: number of days with score `1`
- `score2Days`: number of days with score `2`
- `totalScore`: sum of scores
- `activityRate`: active days divided by number of filled days in month

Also compute overall monthly summary:

- `totalScore`
- `filledDays`
- `bestGoalByTotalScore`
- `weakestGoalByActiveDays`
- `mostConsistentGoal`

### Analytics response type

```ts
export type MonthlyAnalytics = {
  month: string;
  filledDays: number;
  totalScore: number;
  goals: GoalAnalytics[];
  bestGoalByTotalScore: string | null;
  weakestGoalByActiveDays: string | null;
  mostConsistentGoal: string | null;
};

export type GoalAnalytics = {
  goalId: string;
  title: string;
  activeDays: number;
  score1Days: number;
  score2Days: number;
  totalScore: number;
  activityRate: number;
};
```

### Example analytics UI

```text
May 2026
Filled days: 12
Total score: 48
Best goal: family::maks
Weakest goal: health & sport

Goal: Tabme 5k$/M
Active days: 5 / 12
Score 1 days: 4
Score 2 days: 1
Total score: 6
Activity rate: 41.7%
```

---

## 5. API Design

All `/api/*` endpoints except login must require auth cookie.

### Auth

#### POST `/api/auth/login`

Request:

```json
{
  "accessKey": "secret"
}
```

Response:

```json
{
  "ok": true
}
```

If invalid:

```json
{
  "ok": false,
  "error": "Invalid access key"
}
```

Status: `401`.

#### POST `/api/auth/logout`

Clears cookie.

Response:

```json
{
  "ok": true
}
```

#### GET `/api/auth/me`

Returns whether user is authenticated.

Response:

```json
{
  "authenticated": true
}
```

---

### Goals

#### GET `/api/goals`

Returns all goals, including completed goals.

Response:

```json
{
  "goals": []
}
```

#### POST `/api/goals`

Creates goal.

Request:

```json
{
  "title": "Goal: New Direction"
}
```

Response:

```json
{
  "goal": {}
}
```

#### PATCH `/api/goals/:goalId`

Updates title, completed flag, or order.

Request:

```json
{
  "title": "Goal: House Updated",
  "completed": false,
  "order": 30
}
```

Response:

```json
{
  "goal": {}
}
```

---

### Entries

#### GET `/api/entries/month/:month`

Example:

`GET /api/entries/month/2026-05`

Returns month entries. If file does not exist, return empty month object.

Response:

```json
{
  "version": 1,
  "month": "2026-05",
  "days": {}
}
```

#### GET `/api/entries/day/:date`

Example:

`GET /api/entries/day/2026-05-16`

Returns day entries. If no entries exist, return default entries for active goals.

Response:

```json
{
  "date": "2026-05-16",
  "entries": [
    {
      "goalId": "goal-house",
      "score": 0,
      "comment": ""
    }
  ]
}
```

#### PUT `/api/entries/day/:date`

Saves entries for the day.

Request:

```json
{
  "entries": [
    {
      "goalId": "goal-house",
      "score": 1,
      "comment": "Worked on paperwork."
    }
  ]
}
```

Response:

```json
{
  "ok": true,
  "date": "2026-05-16"
}
```

Backend validation:

- date must be `YYYY-MM-DD`
- score must be `0`, `1`, or `2`
- comment must be string
- goalId must exist
- duplicate goalId entries are not allowed

#### GET `/api/default-date`

Returns the default date to fill.

Response:

```json
{
  "date": "2026-05-16"
}
```

---

### AI

#### POST `/api/ai/parse-day`

Parses dictated text into entries.

Request:

```json
{
  "date": "2026-05-16",
  "text": "Сегодня занимался документами по дому и немного Табми. Максу поставь 2, хорошо провели вечер."
}
```

Response:

```json
{
  "date": "2026-05-16",
  "entries": [
    {
      "goalId": "goal-house",
      "score": 1,
      "comment": "Занимался документами по дому."
    },
    {
      "goalId": "tabme-5k",
      "score": 1,
      "comment": "Немного занимался Tabme."
    },
    {
      "goalId": "family-maks",
      "score": 2,
      "comment": "Хорошо провели вечер с Максом."
    }
  ]
}
```

Important: this endpoint must not save anything. It only returns parsed entries for review.

---

### Analytics

#### GET `/api/analytics/month/:month`

Example:

`GET /api/analytics/month/2026-05`

Response:

```json
{
  "month": "2026-05",
  "filledDays": 12,
  "totalScore": 48,
  "bestGoalByTotalScore": "family-maks",
  "weakestGoalByActiveDays": "health-sport",
  "mostConsistentGoal": "effort-work",
  "goals": []
}
```

---

## 6. Frontend Pages

## 6.1 Login Page

Route: `/login`

Elements:

- Title: `Personal Goals Tracker`
- Password/access key input
- Login button
- Error message if invalid

After successful login, redirect to `/`.

---

## 6.2 Daily Entry Page

Route: `/`

This is the main page.

Elements:

- selected date
- button/date picker to change date
- textarea for dictated daily summary
- button: `Parse with AI`
- editable list of active goals
- each goal has score selector `0 / 1 / 2`
- comment input
- save button
- success/error state

Mobile-first layout.

### Empty state

If there are no active goals:

```text
No active goals yet. Add your first goal in Settings.
```

---

## 6.3 Month View Page

Route: `/month/:month`

Elements:

- month picker
- spreadsheet-like view
- rows: goals
- columns: days
- cells: score
- click cell to edit/view comment

Desktop can show a table.

Mobile can show a scrollable table or simplified list.

---

## 6.4 Analytics Page

Route: `/analytics/:month`

Elements:

- month picker
- filled days
- total score
- best goal
- weakest goal
- per-goal analytics table/cards

No complex charts required.

---

## 6.5 Settings / Goals Page

Route: `/settings/goals`

Elements:

- list of goals
- add goal form
- edit title
- mark completed/uncompleted
- optionally reorder

Completed goals should be visually separated from active goals.

---

## 7. UX Requirements

### General

- Fast and simple.
- Optimized for daily use on mobile.
- Must work well on iPhone Safari/Chrome.
- No heavy UI framework unless needed.
- Avoid complicated setup.

### Mobile daily entry layout

Use cards:

```text
[Goal title]
[ 0 ] [ 1 ] [ 2 ]
[Comment textarea]
```

### Score selector

Should be very easy to tap on mobile.

### Comments

- Comments can be empty.
- For score `0`, comment usually empty.
- For score `1` or `2`, comment is useful but not strictly required.

### Saving

After save:

- show success toast/message
- keep user on the same date
- do not clear entries

---

## 8. Validation Rules

### Date

Use ISO date format:

```text
YYYY-MM-DD
```

Month format:

```text
YYYY-MM
```

Timezone:

```text
Europe/Berlin
```

### Score

Only:

```ts
0 | 1 | 2
```

### Goal title

- Required
- Trim whitespace
- Max length: 120 characters

### Comment

- Optional
- Trim whitespace
- Max length: 1000 characters

---

## 9. Project Structure

Suggested monorepo:

```text
personal-goals-tracker/
  package.json
  README.md
  SPEC.md
  .env.example
  client/
    package.json
    index.html
    src/
      main.tsx
      App.tsx
      api.ts
      routes/
        LoginPage.tsx
        DailyEntryPage.tsx
        MonthPage.tsx
        AnalyticsPage.tsx
        GoalsSettingsPage.tsx
      components/
        ScoreSelector.tsx
        GoalEntryCard.tsx
        MonthTable.tsx
      styles/
        global.css
  server/
    package.json
    src/
      index.ts
      config.ts
      auth.ts
      storage.ts
      goals.ts
      entries.ts
      analytics.ts
      ai.ts
      routes/
        authRoutes.ts
        goalRoutes.ts
        entryRoutes.ts
        aiRoutes.ts
        analyticsRoutes.ts
    data/
      goals.json
      entries/
```

Alternative: one root package with workspaces is OK.

---

## 10. Environment Variables

`.env.example`:

```bash
NODE_ENV=development
PORT=3000

APP_ACCESS_KEY=change-me
AUTH_COOKIE_NAME=personal_goals_auth
AUTH_COOKIE_MAX_AGE_DAYS=365

OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-5.5-mini

DATA_DIR=./data
TZ=Europe/Berlin
```

---

## 11. PM2 Deployment

No Docker.

Build frontend and backend, then run backend with PM2.

Backend should serve static frontend files in production.

Suggested production layout:

```text
/opt/personal-goals-tracker/current/
  server/
  client-dist/
  package.json
  ecosystem.config.cjs
```

Example `ecosystem.config.cjs`:

```js
module.exports = {
  apps: [
    {
      name: 'personal-goals-tracker',
      script: './server/dist/index.js',
      cwd: '/opt/personal-goals-tracker/current',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        DATA_DIR: './server/data'
      }
    }
  ]
};
```

Backend should serve `client-dist` for all non-API routes.

---

## 12. Error Handling

### API errors

Use consistent response shape:

```json
{
  "error": "Human readable error message"
}
```

### Important cases

- invalid auth: `401`
- invalid date: `400`
- invalid score: `400`
- unknown goal: `400`
- OpenAI error: `502`
- file read/write error: `500`

### Frontend

Show simple user-friendly errors:

- `Could not parse with AI. Please try again or fill manually.`
- `Could not save entries.`
- `Session expired. Please log in again.`

---

## 13. Security Notes

This is a private app, but still:

- Never expose OpenAI API key to frontend.
- All `/api/*` endpoints must validate auth cookie.
- Use HTTP-only cookie.
- In production, run behind HTTPS.
- Do not use token in URL.
- Validate all input on backend.
- Keep JSON data directory outside public static serving.

---

## 14. MVP Acceptance Criteria

### Auth

- User cannot access app without valid key.
- User can log in with correct key.
- Cookie persists login.
- API rejects requests without cookie.

### Goals

- User can add a goal.
- User can rename a goal.
- User can mark a goal completed.
- Completed goal disappears from daily entry.
- Completed goal remains in month/history/analytics.

### Daily Entry

- App opens latest unfilled day by default.
- User can change date manually.
- User can manually set score `0`, `1`, or `2` for each active goal.
- User can write one comment per goal.
- User can save entries.
- Saved entries persist after reload.
- Entries are written to correct monthly JSON file.

### AI Parsing

- User can paste/dictate Russian text.
- AI maps text to active goals.
- AI returns one entry per active goal.
- Missing goals default to `0`.
- AI does not create new goals.
- AI does not include completed goals.
- User can edit AI result before saving.
- AI result is not saved until user clicks Save.

### Month View

- User can select month.
- User can see score values by goal and day.
- User can inspect comments.

### Analytics

- User can select month.
- App shows filled days.
- App shows total score.
- App shows per-goal active days, score 1 days, score 2 days, total score, and activity rate.

---

## 15. Non-Goals for MVP

Do not implement in MVP:

- Google Sheets sync
- CSV import/export
- Multiple users
- Database
- Docker
- Backups
- Push notifications
- Native mobile app
- Complex charts
- AI weekly review
- Voice recording/transcription inside the app

The user will use iPhone keyboard dictation to produce text input.

---

## 16. Future Improvements

Possible later additions:

- PWA install on iPhone
- CSV import from existing spreadsheet
- CSV export
- Google Sheets sync
- Weekly AI summary
- Monthly AI review
- Streaks
- Heatmap calendar
- Goal categories/groups
- Better completed-goal lifecycle
- Manual backups
- Multi-device sync via database
- Telegram bot input

---

## 17. Initial Seed Goals

Use these as optional initial data:

```json
[
  { "title": "Goal: RP + German" },
  { "title": "Goal: House" },
  { "title": "Goal: Car + DL" },
  { "title": "Goal: Tabme 5k$/M" },
  { "title": "Goal: Use DCD by 10ppl" },
  { "title": "Magichka" },
  { "title": "health & sport" },
  { "title": "family::wife" },
  { "title": "family::maks" },
  { "title": "family::maiia" },
  { "title": "wealth (stocks)" },
  { "title": "network" },
  { "title": "homyak" },
  { "title": "effort at work" }
]
```

When seeding, generate stable slug-like IDs from titles, for example:

```text
goal-rp-german
goal-house
goal-car-dl
goal-tabme-5k-m
goal-use-dcd-by-10ppl
magichka
health-sport
family-wife
family-maks
family-maiia
wealth-stocks
network
homyak
effort-at-work
```

---

## 18. Implementation Notes for Codex

Start with the simplest working implementation.

Recommended order:

1. Create project structure.
2. Implement backend config and auth.
3. Implement file storage helpers with atomic writes.
4. Implement goals API.
5. Implement entries API.
6. Implement default date API.
7. Implement frontend login.
8. Implement daily entry page with manual save.
9. Implement OpenAI parsing endpoint.
10. Connect AI parsing to frontend review flow.
11. Implement month view.
12. Implement analytics endpoint and page.
13. Polish mobile UI.
14. Add README with local dev and production instructions.

Prioritize correctness and simplicity over architecture complexity.
