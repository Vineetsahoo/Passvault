// Entry point for the hosted function: any default export with fetch(request) works.
import { app } from './app.js';

export default { fetch: (request) => app.fetch(request) };
