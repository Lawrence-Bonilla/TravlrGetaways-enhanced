# Milestone Two Enhancement One (Software Design & Engineering)

This package contains the enhanced version of the Travlr Getaways artifact.

## Key Enhancements Implemented
1. **Centralized configuration**
   - Added `config/index.js` to centralize environment-dependent settings:
     - `CLIENT_ORIGIN` for CORS
     - `API_BASE_URL` for server-rendered API calls
     - `JWT_SECRET` validation
   - Added `.env.example` for safe configuration guidance.

2. **Correct JWT authorization middleware**
   - Created `app_api/middleware/auth.js`
   - Fixed control-flow so protected routes execute only after successful token verification.
   - Standardized 401/500 responses.

3. **Consistent controller error handling**
   - Refactored `app_api/controllers/trips.js`
   - Added `sendJSONResponse` helper
   - Added try/catch blocks and structured JSON error responses
   - Updated update endpoint to return `200 OK` with updated record

4. **Improved server route wiring**
   - Updated `app.js` to use `app_server` routes and views for clearer separation from API routes.
   - Enabled `/travel` server-rendered route.

5. **Server-rendered travel controller reliability**
   - Updated `app_server/controllers/travel.js` to use centralized config and improved error handling.

## Running the project
1. Install dependencies:
   - `npm install`
2. Configure environment variables:
   - Copy `.env.example` to `.env` and set values
3. Run:
   - `npm start`


# Milestone Three Enhancement Two (Algorithms & Data Structures)

This enhancement focuses on making trip retrieval more efficient and scalable by applying algorithmic techniques and data-structure design.

## Key Enhancements Implemented
1. **Server-side pagination**
   - Updated `GET /api/trips` to support `page` and `limit` query parameters.
   - When pagination parameters are provided, the API returns a structured payload:
     `{ items, page, limit, total, pages, sort, filters }`
   - Legacy behavior remains supported: if no pagination parameters are provided, the API returns the full trips array.

2. **Sorting and filtering (query shaping)**
   - Added allowlisted sorting via `sort` (e.g., `sort=name` or `sort=-name`).
   - Added simple filtering via `resort` and `name` query parameters.

3. **Custom LRU cache with TTL**
   - Added a from-scratch LRU cache implementation using a hash map + doubly linked list:
     `app_api/utils/lruCache.js`
   - Cached paginated list responses for 60 seconds to reduce repeated database reads.
   - Cache is invalidated on trip create/update to prevent stale reads.

4. **Improved trip lookup algorithm**
   - Updated `GET /api/trips/:tripCode` to use `findOne` for single-record retrieval and return a single object response.
   - Updated the Angular admin UI to consume the improved response format.

## API Examples
- `GET /api/trips?page=1&limit=6&sort=name`
- `GET /api/trips?page=2&limit=6&sort=-start&resort=Hawaii`
