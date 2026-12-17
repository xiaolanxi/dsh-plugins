# OA approval workbench

A right-sidebar tab for OA to-do approvals. Open a session, expand the right
sidebar, and pick **OA approval workbench** on the guide page.

The panel talks to the local OA data service at `http://127.0.0.1:18900`
(the `playwright-setup/fb-server.mjs` review server), which itself relies on
Playwright and the saved OA login state (`playwright-setup/oa-state.json`).
When the service is not running the panel shows a clear hint with the start
command instead of failing silently.

## What it does

1. **Pending list** — `GET /api/plan` returns every pending workflow with its
   AI opinion (category, summary, key points, risk level and note, suggested
   action and opinion, reason), its submit status from `GET /api/submitted`,
   and the workflow link. Risk badges use the theme's warn/error/success
   tokens.
2. **Editable opinion** — every card carries an editable opinion box and an
   action selector (批准 / 同意并提交 / 提交 / 通过), pre-filled from the AI
   suggestion.
3. **Follow-up re-analysis** — type a question into a card and the panel sends
   one prompt through the current session's model containing the workflow's
   form fields, hidden fields, all flow opinions, and the question. The model
   must answer with strict JSON; the panel parses it and writes the updated
   opinion back to the service's `analysis.json` via `POST /api/save`, so the
   saved opinion and the submit plan both pick it up.
4. **Open for manual completion** — `POST /api/open` starts a real browser
   window with the opinion pre-filled; you complete the required form fields
   and submit yourself.
5. **Submit** — per-card submit and batch submit call `POST /api/submit`; the
   default is dry-run, and the confirm dialog offers dry-run first with a
   separate real-submit choice. Results stream back line by line, and
   committed outcomes update the submitted state.

## Scope and privacy

- The panel only calls the five endpoints of that local service plus the
  current session's own model (through the documented `ISession.prompt` verb).
  It reads no other data source and registers no tools.
- Follow-up prompts are ordinary messages in the session chat; replies are
  captured from the session event window exactly like any other reply.
- Selected ids and edited opinions are persisted in browser `localStorage`
  under one key; nothing else is stored.

## Known limitations

- The service must be started separately (`node fb-server.mjs` in
  `playwright-setup`, with `PLAYWRIGHT_BROWSERS_PATH` pointing at its
  `browsers/` directory); the panel cannot start it.
- The saved OA login state expires; when OA rejects it the service's refresh
  reports the error, and `oa-login-manual.mjs` renews the login.
- Follow-up analysis requires the model to answer strict JSON; unparsable
  replies are kept viewable and nothing is saved.
