# Study guide

## Trace an application from UI to database
1. Explain how React state holds the current array and the edit draft.
2. Follow the Save handler: serializes a draft as JSON and sends POST or PUT.
3. FastAPI validates the object against Pydantic before performing the write.
4. A parameterized SQLite statement writes within a transaction; an updated row returns to the frontend.
5. The UI replaces or prepends the row without reloading the entire page.

## Interview prompts
- How would you prevent SQL injection? User inputs are bound as values; they aren't concatenated into SQL strings.
- What happens on invalid dates or blank company names? Server validation produces a 422 response; the UI retains the draft.
- How does persistence work? The database file lives outside browser memory. A metadata flag avoids reseeding a deliberately empty database.
- Why are timestamps stored as ISO dates? The simple day-level deadlines can be compared predictably and formatted on the client. For accurate timestamps, use a clear timezone policy.
- How would you scale to multiple accounts? PostgreSQL, authentication and record-level authorization, versioned migrations and an audit log.
- Why sanitize CSV cells? Some spreadsheet programs evaluate cells as formulae; prefix suspicious content to keep it text.
- What tradeoffs exist with hard deletion? Simpler for a demo, but a real system might use soft deletion or audit records.
- What would you improve? Add keyboard focus management to dialogs, pagination, more comprehensive e2e coverage and a complete deployment configuration.

## Exercises to make it yours
Add a 'Rejected' status, introduce priority, make deadline windows configurable, and write tests. Implement a dashboard chart yourself. Explain exactly what you have changed and which components were AI-assisted; don't present generated code as unaided work.
