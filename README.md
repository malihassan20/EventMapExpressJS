# User Data API — Express.js + TypeScript

Advanced caching, rate limiting, and async processing assignment.

---

## Project Structure

```text
src/
├── cache/
│   └── LRUCache.ts         # LRU cache (function-based, TTL + background cleanup)
├── queue/
│   └── asyncQueue.ts       # Async queue (max 5 concurrent DB calls)
├── routes/
│   └── userRoutes.ts       # API endpoints + express-rate-limit configuration
├── services/
│   └── userServices.ts     # Business logic (cache + queue + request coalescing)
├── types/
│   └── index.ts            # TypeScript interfaces
├── mockData.ts             # Mock user database
└── index.ts                # Express app entry point
```

---

## Setup & Run

### 1. Install dependencies

```bash
npm install
```

### 2. Start development server

```bash
npm run dev
```

Server runs at:

```text
http://localhost:3000
```

---

## API Endpoints

### GET /users/:id

Fetch a user by ID.

Behavior:

* Returns cached result if available
* Simulates a 200ms database call on cache miss
* Uses request coalescing to prevent duplicate DB calls

```bash
curl http://localhost:3000/users/1
```

Responses:

| Status | Description         |
| ------ | ------------------- |
| 200    | User found          |
| 400    | Invalid ID          |
| 404    | User not found      |
| 429    | Rate limit exceeded |

---

### POST /users

Create a new user and cache immediately.

```bash
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"id":4,"name":"Test User","email":"test@example.com"}'
```

Responses:

| Status | Description               |
| ------ | ------------------------- |
| 201    | User created              |
| 400    | Missing or invalid fields |

---

### DELETE /cache

Clear all cache entries.

```bash
curl -X DELETE http://localhost:3000/cache
```

---

### GET /cache-status

Returns cache statistics, queue statistics, and rate-limit statistics.

```bash
curl http://localhost:3000/cache-status
```

Example response:

```json
{
  "cache": {
    "size": 2,
    "hits": 10,
    "misses": 3,
    "avgResponseTimeMs": 45,
    "totalRequests": 13
  },
  "queue": {
    "pendingTasks": 0,
    "runningTasks": 0,
    "completedTasks": 3
  },
  "rateLimiter": {
    "totalRejected": 2
  }
}
```

---

## Testing

### Cache Test

First request (cache miss):

```bash
curl http://localhost:3000/users/1
```

Second request (cache hit):

```bash
curl http://localhost:3000/users/1
```

Not found:

```bash
curl http://localhost:3000/users/99
```

Invalid ID:

```bash
curl http://localhost:3000/users/abc
```

---

### Request Coalescing Test

Multiple concurrent requests for the same uncached user should trigger only one database call.

```bash
node -e "
Promise.all(
  Array.from({length: 5}, () =>
    fetch('http://localhost:3000/users/2')
      .then(r => r.json())
      .then(console.log)
  )
).then(() => console.log('Done'))
"
```

Expected:

* Only one simulated DB request
* All responses complete in ~200ms

---

### Rate Limit Test

Burst limit:

```bash
for i in 1 2 3 4 5 6; do
  curl -s -w ' → HTTP %{http_code}\n' http://localhost:3000/users/1
done
```

Expected:

* First 5 requests → 200
* Sixth request → 429

---

### High Traffic Test

```bash
node -e "
Promise.all(
  Array.from({length: 10}, (_, i) =>
    fetch('http://localhost:3000/users/' + ((i % 3) + 1))
      .then(r => r.json())
      .then(console.log)
  )
)
"
```

---

## Caching Strategy

### LRU Cache

Implemented using JavaScript Map insertion ordering.

Rules:

* Cache hit:

  * Entry is moved to the end of the Map
  * Marks it as recently used

* Cache insert:

  * If cache is full, oldest entry is removed

* Cache expiration:

  * TTL = 60 seconds
  * Expired entries are removed:

    * On access
    * During background cleanup every 10 seconds

Statistics tracked:

* Cache hits
* Cache misses
* Current cache size

---

## Rate Limiting

Implemented using express-rate-limit.

Two independent limiters are applied:

| Window     | Limit       |
| ---------- | ----------- |
| 10 seconds | 5 requests  |
| 1 minute   | 10 requests |

Behavior:

* Burst limiter executes first
* Minute limiter executes second
* Exceeded requests receive HTTP 429
* Retry-After headers are automatically included by express-rate-limit

---

## Async Processing

### Async Queue

Database requests are processed through a queue with a maximum concurrency of 5.

Flow:

```text
Request
   ↓
Cache Check
   ↓
Cache Miss
   ↓
Request Coalescing Check
   ↓
Async Queue
   ↓
Simulated DB Call
   ↓
Cache Update
   ↓
Response
```

Queue statistics:

* pendingTasks
* runningTasks
* completedTasks

---

## Request Coalescing

To avoid duplicate database work:

* A Map stores in-flight requests
* If a request for the same user is already running:

  * Subsequent requests reuse the same Promise
  * No additional queue task is created

Example:

```text
5 simultaneous requests for /users/2
                ↓
       Single DB Call
                ↓
       Shared Response
```

This reduces database load and improves performance under high concurrency.
