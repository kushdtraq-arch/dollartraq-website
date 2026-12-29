/*
| The broker app's API client, for the public carrier page on
| www.dollartraq.com. The page never talks to the DollarTraq API from the
| browser: every call a section makes is answered by the resolver the page
| sets (see pages/public/publicCarrier.js) from the masked data the server
| rendered it with. A call it does not know is refused.
*/
export const API_BASE = "/api";

let publicResolver = null;

export function setPublicResolver(resolver) {
  publicResolver = resolver;
}

export async function apiFetch(path, options = {}) {
  const answer = publicResolver ? publicResolver(path, options) : undefined;
  if (answer === undefined) {
    throw new Error("Sign up to see this.");
  }
  return answer;
}

export async function apiBlobUrl() {
  throw new Error("Sign up to see this.");
}

export async function apiDownload() {
  throw new Error("Sign up to see this.");
}
