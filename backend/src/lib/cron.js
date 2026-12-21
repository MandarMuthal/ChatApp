
import { CronJob } from "cron";
import http from "node:http";
import https from "node:https";

// Every 14 minutes, send a GET request to the health endpoint
const job = CronJob.from({
  cronTime: "*/14 * * * *",

  onTick: function () {
    const base = process.env.FRONTEND_URL;
    if (!base) return;

    const url = new URL("/health", base).href;
    const client = url.startsWith("https:") ? https : http;

    client
      .get(url, (res) => {
        if (res.statusCode === 200)
          console.log("GET request sent successfully");
        else
          console.log("GET request failed", res.statusCode);
      })
      .on("error", (e) =>
        console.error("Error while sending request", e)
      );
  },

  start: false,
  timeZone: "Asia/Kolkata",
});

export default job;
