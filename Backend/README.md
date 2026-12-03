# Backend

## Local development

Copy `.env.example` to `.env`, fill in the credentials needed by the features
you use, and run:

```sh
npm install
npm run dev
```

The API listens on `http://localhost:5000`; its routes are under `/api`.

## Deploying the API to Vercel

Create a separate Vercel project connected to this repository and set its
**Root Directory** to `Backend`. Vercel runs `index.js` as an Express function;
do not add a custom build command.

Add the backend's required environment variables in the Vercel project
settings. `MONGO_URI` and `JWT_SECRET` are required for API routes.
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are
required for media uploads. Set `PUBLIC_BASE_URL` to
`https://back-end-ten-rouge.vercel.app` when using MCP endpoints. Add any other
integration credentials used by your enabled features. Keep these values in
Vercel settings or a local `.env`, never in Git.

The root URL (`/`) is a lightweight health response. Database-backed endpoints
return an error if `MONGO_URI` is missing or the database cannot be reached.
For MongoDB Atlas, configure network access for the deployed Vercel functions.

Vercel functions do not run persistent BullMQ workers. Media processing jobs
need a separate always-on worker connected to the same Redis instance.
