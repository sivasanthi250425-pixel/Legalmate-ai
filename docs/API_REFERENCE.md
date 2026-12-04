# API Reference

- `GET /health` — health status
- `GET /docs` — interactive Swagger UI
- `GET /api/categories` — category list
- `GET /api/rules?category=Consumer%20Rights` — rules, optionally filtered
- `GET /api/faqs` — FAQ records generated from the knowledge base
- `GET /api/stats` — knowledge-base counts
- `POST /api/ask` — evaluate a question; JSON body: `{"question":"...","category":"Consumer Rights"}`
- `POST /api/feedback` — record demo feedback
