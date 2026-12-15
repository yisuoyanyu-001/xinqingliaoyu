import { handleRequest } from './core.js';

const worker = {
  async fetch(request, env) {
    return handleRequest(request, env);
  },
};

export default worker;
