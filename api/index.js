// Vercel entry point. The Express app is itself a (req, res) handler, so it can
// be the default export of a serverless function. vercel.json rewrites every
// /api/* request to this file, and the original URL is preserved so the routes
// defined in server/index.js match unchanged.
import app from '../server/index.js'

export default app
