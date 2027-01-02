// Standalone site only. Paste the Apps Script web-app URL here (it ends in /exec).
// Leave it empty inside Claude: the dashboard then uses Claude's own data store.
window.IRONMAN_API = 'https://script.google.com/macros/s/AKfycbx7KV2riYCtqKRpngJC0ppE1zVvjnBCOMMy3oNf-chA8k7jA1-fO79dQboFdr4y5qbcXA/exec';

// Garmin's numbers straight from Garmin: the web-app URL of server/garmin-feed.gs (it ends in /exec too). Empty: the coach brings them.
window.IRONMAN_FEED = 'https://script.google.com/macros/s/AKfycbz-5Ybb-z1hJkFzaQPZiPak8vpHYtjgnV6aCY69tYfThyPC6I8-gDW42D93UBUv09QC/exec';

// Where you train, for weather on outdoor sessions (Open-Meteo, no key). Used only when Garmin has no temperature.
window.IRONMAN_LOCATION = { lat: 32.08, lon: 34.78, name: 'Tel Aviv' };
