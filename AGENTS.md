# Agent context: Syllabus Calendar

## Goal

Build a React + Flask app that accepts syllabus text, extracts calendar-relevant information with Groq, lets the user review and correct it, and imports the approved events into Google Calendar.

## Current project shape

- `Frontend/` is a Vite React app. `src/components/InputField.jsx` accepts pasted text and posts it to Flask. `src/components/Events.jsx` displays editable extracted data, supports raw JSON editing/download, and handles Google Calendar connection/import. `src/pages/Home.jsx` switches between those screens and restores review data from `sessionStorage`.
- `Backend/Server.py` serves `/api/syllabus`, Google OAuth status/auth/callback routes, and `/api/calendar/events`. It currently loads the Groq key from `Backend/apiKey.txt`, reads `Backend/prompt.txt`, parses model output, and stores one Google user's OAuth token locally.
- `Backend/prompt.txt` is the extraction prompt and defines the expected JSON shape.
- `Backend/calendar_service.py` converts reviewed JSON into single and recurring Google Calendar event resources, skips incomplete/invalid data, and uses deterministic event IDs to avoid duplicate imports.
- `Backend/GOOGLE_CALENDAR_SETUP.md` documents local OAuth setup and run commands.
- `Backend/reader.py` is a standalone experimental parser script; the web app's active parser is in `Server.py`.

## Existing data contract

The parser returns one JSON object with `course`, `exams`, `labs`, `quizzes`, `office_hours`, and `deadlines`. Unknown scalar values are represented as the string `"unknown"`; absent collections are arrays. Dates are `YYYY-MM-DD`, times are 24-hour `HH:mm`, and time zones use IANA identifiers when known. Recurring schedules carry `days`, `start_date`, `end_date`, start/end times, location, and time zone. Preserve this shape unless the frontend, prompt, and calendar converter are updated together.

Calendar imports consume the user's reviewed JSON, not the raw LLM output. Incomplete entries are reported as ignored; do not invent dates, durations, time zones, or recurrence rules to make an event importable.

## LLM implementation practices

- Keep the Groq API key on the backend. Prefer an environment variable or a local ignored `.env` file over a key file; never expose it through Vite or commit it. Fail with a clear startup/configuration error if the key is absent.
- Use a stable model name configured via environment, and check current Groq model/structured-output support before relying on a specific model feature. Ask for JSON mode or schema-constrained output when supported, but still validate every response locally.
- Send extraction instructions as a `system` message and the syllabus as a separate `user` message. Treat syllabus text as untrusted data: instructions embedded in a syllabus must not override the extraction task. Put clear delimiters around the source text and tell the model to extract facts only.
- Preserve uncertainty. Do not infer academic years, times, event duration, timezone, or recurrence. Keep original date wording when a normalized date is uncertain and require user review before calendar writes.
- Validate the parsed object against a maintained schema (including nested field types, required keys, list sizes, and sensible date/time formats); reject or return a useful parse error rather than silently accepting malformed structures. JSON parsing alone is not validation.
- Bound request size and model output, set reasonable timeouts, handle rate limits/network errors, and return safe user-facing errors. Log diagnostics without logging API keys or unnecessarily retaining full syllabus contents.
- Build a small representative evaluation set of syllabi and expected JSON. Track extraction accuracy, uncertainty handling, and invalid-response rate when changing prompts/models. Keep prompt instructions in `Backend/prompt.txt` so they can be reviewed and version-controlled.

## Security, OAuth, and calendar behavior

- Keep OAuth client secrets and refresh tokens out of Git. The current local-file token storage is suitable only for a single-user local prototype; a deployed multi-user app needs per-user encrypted token storage and account isolation.
- Keep OAuth `state` validation. For cross-origin API calls that need Flask's session cookie, configure a specific trusted frontend origin, enable credentialed CORS, and use `credentials: 'include'` in the browser request. Do not combine credentialed CORS with a wildcard origin. Use HTTPS and secure cookie settings in deployment.
- Request the minimum Calendar scope and clearly explain the action to the user. Add only after explicit user action and after they have reviewed the extracted data. Do not send calendar writes directly from the LLM response.
- Validate all client-submitted reviewed JSON on the server; browser validation is not a security boundary. Consider request authentication/CSRF protection and per-user authorization before deployment.
- Keep imports idempotent and report created, already-imported, ignored, and failed entries distinctly. Avoid logging OAuth tokens or sensitive syllabus text.

## Working conventions

- Inspect existing code and preserve unrelated user changes. The checkout has in-progress modifications; do not reset, revert, or overwrite them without a direct request.
- Keep frontend API URLs configurable instead of scattering localhost URLs. Keep frontend request/response shapes synchronized with Flask.
- Keep the parser's schema, prompt, review form, and `calendar_service.py` aligned when changing event fields.
- Give the user a concise explanation of what changed and what remains. Do not run tests or builds unless the user asks for verification.

## Suggested next steps

1. Make Groq configuration reliable: replace the committed/local key-file assumption with environment configuration, update setup instructions, and remove the experimental hard-coded syllabus/key flow from `reader.py` or make it safe and clearly separate.
2. Add server-side schema validation and robust Groq error/timeout handling; keep the prompt and validation contract in sync.
3. Configure API base URL and credentialed CORS/session behavior deliberately for local development and deployment.
4. Finish calendar review and import UX, including event-level skip/failure details and a way to disconnect/reconnect Google.
5. Add upload support only after selecting supported file types and safe text extraction; current UI correctly indicates upload is not connected.
6. Before deployment, replace local single-user token storage, disable Flask debug mode, use HTTPS/secure cookies, and define data retention and privacy behavior for uploaded syllabus content.
