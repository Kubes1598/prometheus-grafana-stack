# prometheus-grafana-stack

A Docker Compose stack that brings up Prometheus, Grafana, Alertmanager, node-exporter, cAdvisor, and a sample Node app that exposes `/metrics`. Six dashboards and twelve alert rules are provisioned from YAML so it works the moment you run `docker compose up`.

I built this because I kept ending up on teams where observability got "added later" — meaning after the first outage. This repo is the answer to "what does day-one observability look like, in code, without a SaaS contract?"

## What's in the box

| Container       | Job                                              | Port  |
| --------------- | ------------------------------------------------ | ----- |
| `prometheus`    | TSDB + scrape orchestrator                       | 9090  |
| `grafana`       | Dashboards + alerting UI                         | 3000  |
| `alertmanager`  | Routes alerts to Slack and PagerDuty             | 9093  |
| `node-exporter` | Host metrics                                     | 9100  |
| `cadvisor`      | Container metrics                                | 8080  |
| `sample-app`    | Node app emitting histogram + counter + gauge    | 4000  |

## Run it

```bash
docker compose up -d
```

Then open:

- Grafana — http://localhost:3000 (admin / admin)
- Prometheus — http://localhost:9090
- Sample app — http://localhost:4000

Hit `GET /api/work` on the sample app a few times to generate traffic. The RED dashboard in Grafana will start filling in.

## Dashboards (provisioned, not clicked-in)

1. **Host overview** — CPU, memory, disk, network.
2. **Container resource** — per-container CPU/memory from cAdvisor.
3. **RED method** — Rate, Errors, Duration per service. Works for any `/metrics` endpoint that exposes `http_requests_total` and `http_request_duration_seconds`.
4. **SLO + error budget** — pairs with [slo-error-budget-alerting](https://github.com/Kubes1598/slo-error-budget-alerting).
5. **Postgres** — connection pool, slow queries, replication lag.
6. **JVM** — heap, GC, thread pool. For services emitting Micrometer.

## The twelve alerts

In `prometheus/alerts.yml`. Some highlights:

- 5xx rate over 2% for 5 minutes — page.
- Memory under 10% available for 10 minutes — page.
- Disk predicted to fill within 4 hours — ticket.
- Scrape target down for 2 minutes — page.

All alerts have a `runbook` annotation pointing to a one-pager. The on-call person shouldn't be debugging from scratch at 3am.

## Adding your own service

Three steps:

1. Expose `/metrics`. Use `prom-client` for Node, Micrometer for JVM, the official client library for whatever else.
2. Add a job entry to `prometheus/prometheus.yml`.
3. That's it. The RED dashboard auto-discovers any service emitting the standard counter and histogram names.

## Companion

- Same patterns deployed to Kubernetes via Helm: [k8s-helm-observability](https://github.com/Kubes1598/k8s-helm-observability).
- The burn-rate alert rules: [slo-error-budget-alerting](https://github.com/Kubes1598/slo-error-budget-alerting).

## License

MIT. See [LICENSE](./LICENSE).
