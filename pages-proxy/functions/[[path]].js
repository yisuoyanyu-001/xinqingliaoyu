import { handleRequest } from '../../worker/src/core.js';

export const onRequest = async ({ request, env }) => handleRequest(request, env);
