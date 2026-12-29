"use client";

/*
| The profile components were written for react-router in the broker app.
| On www.dollartraq.com their links (sign up, sign in, how the DT Score
| works) lead to the broker app itself.
*/
export const BROKER_APP_URL = "https://broker.dollartraq.com";

export function useNavigate() {
  return function navigate(to) {
    if (typeof to !== "string") return;
    window.location.assign(/^https?:\/\//.test(to) ? to : `${BROKER_APP_URL}${to}`);
  };
}

export function useParams() {
  return {};
}
