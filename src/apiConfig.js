// Automatically detect if the app is running on localhost or the live server
const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

export const API_BASE_URL = isLocalhost
  ? "http://localhost:5002"
  : "https://bluestoneinternationalpreschool.com/bgoi_api";

export const API_BASE_URL_PORTAL = isLocalhost
  ? "http://localhost:5005"
  : "https://bluestoneinternationalpreschool.com/bgoi_portal";

