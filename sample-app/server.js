import express from "express";
import client from "prom-client";

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequests = new client.Counter({
  name: "http_requests_total",
  help: "Total HTTP requests",
  labelNames: ["method", "route", "status"],
  registers: [register],
});

const httpDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route", "status"],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

const inFlight = new client.Gauge({
  name: "http_requests_in_flight",
  help: "In-flight HTTP requests",
  registers: [register],
});

const app = express();

app.use((req, res, next) => {
  inFlight.inc();
  const end = httpDuration.startTimer({ method: req.method, route: req.path });
  res.on("finish", () => {
    httpRequests.inc({ method: req.method, route: req.path, status: res.statusCode });
    end({ status: res.statusCode });
    inFlight.dec();
  });
  next();
});

app.get("/api/health", (req, res) => res.json({ ok: true, version: "1.0.0" }));

app.get("/api/work", async (req, res) => {
  await new Promise((r) => setTimeout(r, 20 + Math.random() * 80));
  if (Math.random() < 0.02) return res.status(500).json({ error: "synthetic 500" });
  res.json({ result: "ok" });
});

app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.send(await register.metrics());
});

app.listen(4000, () => console.log("sample-app on :4000"));
