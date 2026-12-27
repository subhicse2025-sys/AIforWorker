# MongoDB Setup

The app uses a small Express API so the MongoDB connection string stays on the server and is never bundled into the browser.

1. Use a local MongoDB server or create a MongoDB Atlas cluster.
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` in `.env` to your local or Atlas connection string. For Atlas, allow your current IP address in Network Access and create a database user.
4. Run `npm run dev` and open the Vite URL shown in the terminal.

The first successful connection copies existing browser data (or the demo presets) into an empty database. After that, MongoDB is the source of truth; inspection records and categories are synced through the API. Browser storage remains as an offline fallback.

The API listens on `127.0.0.1:3001`; Vite proxies `/api` requests to it. Do not commit `.env` or use this unauthenticated prototype API as a public production service.

## Deploy to Vercel

1. Push this project to a GitHub repository and import that repository in Vercel.
2. Keep the project root set to the folder containing `package.json`.
3. In Vercel project settings, add `MONGODB_URI` as an environment variable for Production. Use the Atlas URI with `/student` (or your chosen database name) before the query string.
4. In Atlas, allow Vercel's network access. A broad `0.0.0.0/0` access rule is only suitable for a demo; use a database user with access limited to the app database and never store sensitive data in this prototype.
5. Deploy. Vercel builds the Vite frontend and serves the MongoDB API from `api/[...path].js`.

The demo role selector is not real authentication, and the API currently permits public reads and writes. Do not use this deployment for private or production data until real authentication and authorization are added.