import { handleApi } from '../server/dataApi.js';

export default async function handler(request, response) {
  await handleApi(request, response);
}