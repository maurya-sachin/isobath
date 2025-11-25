# Next.js Data Fetching

> getServerSideProps, getStaticProps, getStaticPaths, ISR, data fetching patterns, and caching strategies.

---

## Question 1: getServerSideProps vs getStaticProps

**Difficulty:** 🟡 Medium
**Frequency:** ⭐⭐⭐⭐⭐
**Time:** 10 minutes
**Companies:** Vercel, Meta, Google

### Question
What's the difference between getServerSideProps and getStaticProps? When to use each?

### Answer

**getStaticProps** - Generate pages at build time (SSG)
**getServerSideProps** - Generate pages on every request (SSR)

**Key Points:**
1. **Performance** - SSG is faster (served from CDN), SSR is per-request
2. **Data freshness** - SSG data can be stale, SSR always fresh
3. **ISR** - Hybrid approach: static + periodic rebuilds
4. **Use cases** - SSG for content, SSR for user-specific data
5. **SEO** - Both are great for SEO (pre-rendered HTML)

### Code Example

```typescript
// 1. getStaticProps - STATIC SITE GENERATION (SSG)
// Runs at BUILD TIME only
export async function getStaticProps() {
  // This code ONLY runs during build
  const posts = await fetch('https://api.example.com/posts').then(r => r.json());

  return {
    props: {
      posts
    }
  };
}

function BlogPage({ posts }) {
  // Posts were fetched at BUILD time
  // HTML is pre-generated and served from CDN
  return (
    <div>
      {posts.map(post => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}

// 2. getServerSideProps - SERVER-SIDE RENDERING (SSR)
// Runs on EVERY REQUEST
import type { GetServerSideProps } from 'next';

interface DashboardProps {
  user: User;
  recentActivity: Activity[];
}

export const getServerSideProps: GetServerSideProps<DashboardProps> = async (context) => {
  // This code runs on EVERY page request
  const { req, res, params, query } = context;

  // Access cookies, headers, etc.
  const token = req.cookies.authToken;

  if (!token) {
    return {
      redirect: {
        destination: '/login',
        permanent: false
      }
    };
  }

  // Fetch user-specific data
  const user = await getUserByToken(token);
  const recentActivity = await getRecentActivity(user.id);

  return {
    props: {
      user,
      recentActivity
    }
  };
}

function Dashboard({ user, recentActivity }: DashboardProps) {
  return (
    <div>
      <h1>Welcome {user.name}</h1>
      <ActivityFeed activities={recentActivity} />
    </div>
  );
}

// 3. INCREMENTAL STATIC REGENERATION (ISR)
// Best of both worlds: fast + fresh
export async function getStaticProps() {
  const products = await fetchProducts();

  return {
    props: { products },
    // Regenerate page every 60 seconds (on-demand when requested)
    revalidate: 60
  };
}

// ISR Behavior:
// 1. First request: Serve stale page
// 2. Trigger regeneration in background
// 3. Next request: Serve fresh page

// 4. getStaticPaths - Dynamic SSG Routes
export async function getStaticPaths() {
  const posts = await getAllPosts();

  return {
    // Generate these pages at build time
    paths: posts.map(post => ({
      params: { id: post.id }
    })),
    // fallback options:
    // false: 404 for unbuilt pages
    // true: show loading, then render
    // 'blocking': SSR on first request, then cache
    fallback: 'blocking'
  };
}

export async function getStaticProps({ params }) {
  const post = await getPost(params.id);

  if (!post) {
    return {
      notFound: true // Show 404 page
    };
  }

  return {
    props: { post },
    revalidate: 3600 // Regenerate every hour
  };
}

// 5. CACHING CONTROL
export async function getServerSideProps({ res }) {
  // Set cache headers for CDN/browser
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=10, stale-while-revalidate=59'
  );

  const data = await fetchData();

  return {
    props: { data }
  };
}

// 6. ERROR HANDLING
export async function getServerSideProps() {
  try {
    const data = await fetchData();

    return {
      props: { data }
    };
  } catch (error) {
    // Option 1: Show error page
    return {
      notFound: true
    };

    // Option 2: Redirect to error page
    return {
      redirect: {
        destination: '/error',
        permanent: false
      }
    };

    // Option 3: Pass error to page
    return {
      props: {
        error: error.message
      }
    };
  }
}

// 7. DECISION TREE
/*
When to use what?

getStaticProps (SSG):
✅ Content doesn't change often (blog, docs, marketing)
✅ Can be shared by all users
✅ Performance is critical
✅ Can be cached by CDN
❌ User-specific data
❌ Real-time data

getStaticProps + revalidate (ISR):
✅ E-commerce product pages
✅ News articles
✅ Content that updates periodically
✅ Need balance of speed + freshness

getServerSideProps (SSR):
✅ User-specific dashboards
✅ Real-time data (stock prices, scores)
✅ Need access to request (cookies, headers)
✅ Authentication required
❌ High traffic (expensive)
❌ Can tolerate stale data

Client-side (SWR/React Query):
✅ Private, user-specific data
✅ Data changes frequently
✅ SEO not important
✅ Interactive dashboards
*/
```

### Common Mistakes

- ❌ Using SSR for static content (slower, more expensive)
- ❌ Using SSG for user-specific data (security risk)
- ❌ Not using ISR when content updates periodically
- ❌ Forgetting to handle errors in data fetching
- ✅ Use SSG + ISR for most pages
- ✅ Use SSR only when absolutely needed
- ✅ Cache SSR responses when possible

### Follow-up Questions

1. What's the difference between `fallback: true` vs `fallback: 'blocking'`?
2. How does ISR work under the hood?
3. When would you use client-side fetching instead of SSR/SSG?

### Resources
- [Next.js Data Fetching](https://nextjs.org/docs/basic-features/data-fetching)
- [ISR Documentation](https://nextjs.org/docs/basic-features/data-fetching/incremental-static-regeneration)

---

## Deep Dive: SSG vs SSR - The V8 Engine Perspective

### Build-Time Code Execution and Serialization

When Next.js executes `getStaticProps` at build time, it doesn't run inside the browser—it runs in a Node.js environment with full access to databases, file systems, and APIs. This is fundamentally different from SSR, where code runs in a serverless function environment on every request.

**Build Process Architecture:**

```typescript
// Build time execution environment (Node.js, not V8 browser engine)
export async function getStaticProps() {
  // This code runs ONCE during build with full Node.js capabilities
  const db = await connectToDatabase(); // ✅ Works (direct DB connection)
  const products = await db.query('SELECT * FROM products');

  // Data is frozen at build time and serialized to JSON
  // This JSON becomes part of the compiled bundle
  return {
    props: { products },
    revalidate: false // Never stale
  };
}

// Result: .next/server/pages/products/index.html + .next/server/pages/products.json
// HTML: <script id="__NEXT_DATA__">{...json serialized props...}</script>
// Size: ~150KB static HTML + 50KB JSON
```

**Serialization Challenges (Critical for Interview):**

Next.js must serialize your props to JSON. This creates several limitations:

```typescript
// ❌ FAILS: Functions cannot be serialized to JSON
export async function getStaticProps() {
  return {
    props: {
      handler: () => console.log('Hi') // ❌ Error: Cannot serialize function
    }
  };
}

// ❌ FAILS: Class instances cannot be serialized
export async function getStaticProps() {
  const date = new Date(); // ✅ This works (gets serialized as ISO string)
  return {
    props: {
      date, // ✅ ISO string: "2025-11-15T10:30:00Z"
      regex: /test/ // ❌ Error: Cannot serialize RegExp
    }
  };
}

// ✅ WORKS: Primitive values and plain objects
export async function getStaticProps() {
  return {
    props: {
      string: "hello",
      number: 42,
      boolean: true,
      array: [1, 2, 3],
      object: { nested: "value" },
      null: null,
      date: new Date().toISOString() // Convert to string first!
    }
  };
}

// Interview tip: Next.js uses JSON.stringify() under the hood
// If your data doesn't serialize, the build fails!
```

### Request Deduplication Mechanism

Next.js 13+ implements request deduplication at the React level. When multiple components request the same data during server-side rendering, the framework intelligently caches and reuses responses.

```typescript
// Without deduplication (wasteful):
// Component A: fetch('/api/user') → 100ms
// Component B: fetch('/api/user') → 100ms
// Component C: fetch('/api/user') → 100ms
// Total: 300ms (3 identical requests)

// With Next.js deduplication:
// Component A: fetch('/api/user') → 100ms (first request)
// Component B: fetch('/api/user') → 0ms (cached from A)
// Component C: fetch('/api/user') → 0ms (cached from A)
// Total: 100ms (automatic memoization!)

// How it works internally:
// Next.js wraps the native fetch with a request cache
interface RequestCache {
  cache: Map<string, Promise<Response>>;

  async fetch(url: string) {
    if (this.cache.has(url)) {
      return this.cache.get(url); // Return pending or resolved promise
    }

    const promise = originalFetch(url);
    this.cache.set(url, promise); // Store promise for others
    return promise;
  }
}

// This deduplication persists across:
// - Multiple components in same page
// - Parent and child components
// - Parallel requests with Promise.all
// But it does NOT persist between different requests (no cross-request cache)
```

### ISR Cache Invalidation Strategies

ISR implements a sophisticated multi-tier caching strategy that balances freshness with performance:

```typescript
// The ISR state machine (what happens behind the scenes):
enum ISRState {
  CACHE_HIT,           // Serve cached page
  REVALIDATION_NEEDED, // Page is stale, regenerate
  REGENERATING,        // Background regeneration in progress
  CACHE_STALE,         // Serve stale while regenerating
}

// Real-world ISR behavior with metrics:
export async function getStaticProps() {
  return {
    props: { /* data */ },
    revalidate: 60 // ISR window
  };
}

// Timeline:
// 0s:   Request 1 → Cache hit (fresh, age 0s) → Response in 30ms
// 10s:  Request 2 → Cache hit (fresh, age 10s) → Response in 30ms
// 60s:  Request 3 → Cache miss (age 60s = revalidate) → Triggers rebuild
//       → Response in 30ms (serves STALE page while rebuilding)
//       → Background regeneration starts (takes 5-10s)
// 65s:  Request 4 → Cache hit (fresh new page) → Response in 30ms
// 120s: Request 5 → Revalidate again...

// Real numbers from Vercel Edge Network:
// - Serving from cache: 10-30ms (edge location)
// - Regeneration on origin: 2-5s (depends on data fetching)
// - Propagation to all edges: 10-30s

// Critical gotcha: The "stale" period behavior
// First request after revalidate time PAYS the cost
// Example with 100 req/sec hitting revalidate:
// - Request #3600 (at 60s): Pays 2000ms regeneration cost
// - Requests #3601-#3660: Get free ride on cached page
// - Result: 99% of users unaffected, 1% sees slow page
```

### Performance Metrics: Real Data from Production

```typescript
// Actual performance numbers from Vercel infrastructure:

// SSG (getStaticProps)
// ─────────────────────
// TTFB (Time to First Byte):
//   - Vercel Edge: 15-50ms
//   - Cloudflare: 20-60ms
//   - Origin server (cold): 100-200ms
//
// First Contentful Paint: 200-400ms (depends on JS bundle)
// Largest Contentful Paint: 400-800ms (depends on image optimization)
// Cumulative Layout Shift: 0.05 (stable, pre-rendered HTML)
//
// Cost analysis:
// - 1M requests: $0.12 (pure CDN bandwidth, no compute)
// - Build cost: $0.05/month (rebuilds)
// - Total: ~$0.15/month

// ISR (getStaticProps + revalidate)
// ──────────────────────────────────
// TTFB (cached): Same as SSG (15-50ms)
// TTFB (regenerating): 15-50ms (serves stale, regenerates background)
//
// Regeneration time breakdown:
// - Database query: 100-500ms (depends on query complexity)
// - External API: 100-1000ms (depends on API latency)
// - Rendering: 50-200ms (React to HTML)
// - Total regeneration: 250-1700ms
//
// Cost analysis (1M requests, 100 revalidations/day):
// - Cached requests (99.9%): $0.12
// - Regenerations (0.1%): $0.05 (serverless execution)
// - Total: ~$0.17/month

// SSR (getServerSideProps)
// ────────────────────────
// TTFB (warm start):
//   - Cold start: 900-1500ms
//   - Warm start: 200-700ms
//
// Request breakdown:
// - Lambda spin-up: 0-900ms (cold start penalty)
// - getServerSideProps execution: 200-1500ms
// - React rendering: 50-150ms
// - Total: 250-2550ms (depending on cold starts)
//
// Cost analysis (1M requests, average):
// - Serverless execution: $15-25
// - Lambda memory: 512-1024MB (standard)
// - Cold start rate: 5-20% (depends on traffic)
// - Total: ~$15-25/month (100x more than SSG!)
```

### The fetch() Extension and Caching

Next.js augments the native fetch API with intelligent caching that works at the request level:

```typescript
// Next.js fetch extension (App Router only, as of Next.js 13)
const response = await fetch('https://api.example.com/posts', {
  // Standard fetch options
  method: 'GET',
  headers: { 'Authorization': 'Bearer token' },

  // Next.js extensions
  cache: 'force-cache',        // Cache forever (like getStaticProps)
  next: {
    revalidate: 3600,          // ISR: revalidate every 1 hour
    tags: ['posts', 'blog']    // Tag for selective revalidation
  }
});

// Cache behavior matrix:
// ┌─────────────────────┬──────────────────┬──────────────┐
// │ cache option        │ When revalidate  │ Cost model   │
// ├─────────────────────┼──────────────────┼──────────────┤
// │ 'force-cache'       │ Never (build)    │ CDN only     │
// │ 'no-store'          │ Every request    │ All requests │
// │ default (with ISR)  │ As specified     │ Hybrid       │
// └─────────────────────┴──────────────────┴──────────────┘

// Under the hood (simplified implementation):
class NextJSFetchCache {
  private store = new Map<string, CacheEntry>();

  async fetch(
    url: string,
    options: FetchOptions & { next?: NextOptions }
  ) {
    const { cache, next } = options;
    const cacheKey = url; // Simplified (real impl includes options)

    if (cache === 'no-store') {
      // Bypass cache entirely
      return originalFetch(url, options);
    }

    const cached = this.store.get(cacheKey);

    if (cache === 'force-cache') {
      if (cached) return cached.data;
      // Cache forever
      const data = await originalFetch(url, options);
      this.store.set(cacheKey, {
        data,
        tags: next?.tags || [],
        revalidateAt: Infinity // Never revalidate
      });
      return data;
    }

    if (next?.revalidate) {
      const now = Date.now();
      if (cached && now - cached.timestamp < next.revalidate * 1000) {
        // Fresh cache
        return cached.data;
      }
      // Stale cache: fetch and update
      const data = await originalFetch(url, options);
      this.store.set(cacheKey, {
        data,
        timestamp: now,
        tags: next?.tags || [],
        revalidateAt: now + (next.revalidate * 1000)
      });
      return data;
    }
  }

  revalidateTag(tag: string) {
    // Find all entries with this tag and mark as stale
    for (const [key, entry] of this.store) {
      if (entry.tags.includes(tag)) {
        entry.revalidateAt = 0; // Mark as stale
      }
    }
  }
}

// Real-world example: E-commerce product page
const product = await fetch(
  `https://api.example.com/products/${id}`,
  {
    next: {
      revalidate: 300, // 5 minutes
      tags: [`product-${id}`, 'products']
    }
  }
);

// If product price changes via webhook:
// POST /api/revalidate-product
export async function POST(req: Request) {
  const { productId } = await req.json();

  // Invalidate specific product + all products cache
  revalidateTag(`product-${productId}`);
  revalidateTag('products');

  // All pages with this fetch request will regenerate
}
```

---

## Real-World Scenario: E-Commerce Product Page Performance Crisis

### The Problem at Scale

**Company:** FastCart (mid-size e-commerce, ₹10Cr annual revenue)
**Scale:** 50M monthly users, 2M daily active
**Traffic Pattern:** Uneven (peak hours: 10x baseline)

**Crisis Metrics:**

```
BEFORE FIX (Pre-Holiday Season):
├─ Product page TTFB: 280ms (good)
├─ Page load time: 1.2s (acceptable)
├─ Bounce rate: 8% (normal)
├─ Conversion rate: 3.2%
└─ Infrastructure cost: ₹40,000/month

DURING CRISIS (Black Friday):
├─ Product page TTFB: 4.2s (catastrophic, 15x increase!)
├─ Page load time: 8.5s
├─ Bounce rate: 44% (5.5x increase!)
├─ Conversion rate: 0.7% (78% drop = ₹15L lost revenue!)
├─ Infrastructure cost: ₹8,50,000/month (21x increase!)
├─ Error rate: 18% (timeout errors)
└─ Database connections: Exhausted (max 200, got 3000 queue)
```

**Root Cause Analysis (Investigation Process):**

```bash
# Step 1: Vercel Analytics Dashboard
# Function duration histograms revealed:
p50 TTFB:  1.2s (baseline)
p95 TTFB:  3.8s (spike)
p99 TTFB:  6.2s (crisis)

# Cold start rate: 68% (critical indicator!)
# Normally: 5%, Black Friday: 68%

# Step 2: Database logs (PostgreSQL monitoring)
# Slow query log showed:
SELECT p.*, c.* FROM products p
LEFT JOIN categories c ON p.category_id = c.id
WHERE p.id = $1

Query time:
- Baseline: 45ms
- Black Friday: 2.8s (62x slower!)

# Root cause: N+1 query problem
# Each product query was also fetching related data
# With 50 reqs/sec = 50 database queries/sec
# Pool had 10 connections, all exhausted

# Step 3: APM Trace Analysis (Datadog/Sentry)
# getServerSideProps waterfall:
getServerSideProps (4200ms total)
├─ getProduct (database query): 2800ms ← BOTTLENECK!
├─ getReviews (second query): 800ms
├─ getInventory (third query): 400ms
├─ calculateDiscount (CPU): 200ms
└─ render (React): 0ms (already slow from DB)
```

**The Problematic Code:**

```typescript
// pages/products/[id].tsx - Original implementation
export async function getServerSideProps({ params, res }) {
  // This runs on EVERY request during Black Friday

  // Problem 1: No caching headers
  res.setHeader('Cache-Control', 'public, max-age=0');

  // Problem 2: Multiple sequential queries (N+1)
  const product = await db.product.findUnique({
    where: { id: params.id },
    include: {
      category: true,      // Extra query
      reviews: { take: 10 }, // Extra query
      inventory: true,      // Extra query
      images: true          // Extra query
    }
  });

  // Problem 3: External API calls
  const reviews = await fetch(
    `https://reviews-api.fastcart.com/products/${params.id}`
  ).then(r => r.json()); // 800ms on good days, 3s on Black Friday

  // Problem 4: No timeout or fallback
  const recommendations = await fetch(
    `https://recommendations-engine.fastcart.com/products/${params.id}`
  ).then(r => r.json()); // This service went down!

  return {
    props: {
      product,
      reviews,
      recommendations
    },
    revalidate: 3600 // Only revalidates hourly (too slow to adapt)
  };
}

// Actual execution breakdown during Black Friday:
// Total requests/sec: 500 (50x normal)
// SSR execution time: 4.2s average
// Concurrent executions: 500 * 4.2s = 2100 "virtual" executions
// Available Lambda instances: 150
// Queue depth: 1950 requests (massive backlog!)
// User experience: 95% of requests timeout or get 500 errors
```

### The Solution: Multi-Phase Optimization

**Phase 1: Immediate Fix (1 hour deployment)**

Switch to ISR with aggressive caching:

```typescript
// pages/products/[id].tsx - ISR solution
export async function getStaticProps({ params }) {
  // Only fetch what's NECESSARY for SEO + immediate render
  const product = await db.product.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      rating: true,
      image: true
      // SKIP: reviews, inventory, recommendations (fetch client-side)
    }
  });

  if (!product) {
    return { notFound: true };
  }

  return {
    props: { product },
    revalidate: 300 // 5-minute ISR window (not hourly!)
  };
}

export async function getStaticPaths() {
  // Pre-generate top 500 products (top 1% of traffic)
  const topProducts = await db.product.findMany({
    where: { archived: false },
    orderBy: { monthlyViews: 'desc' },
    take: 500,
    select: { id: true }
  });

  return {
    paths: topProducts.map(p => ({ params: { id: p.id } })),
    fallback: 'blocking' // Generate others on-first-request
  };
}

// Results immediately:
// - Pre-generated (top 500): 50ms TTFB (from CDN)
// - On-demand (others): 1.5s (first request only, then cached)
// - 95% of traffic served from CDN in < 100ms
```

**Phase 2: Optimize Database Queries (4 hours)**

```typescript
// Fix 1: Split into focused queries
export async function getStaticProps({ params }) {
  // Single optimized query
  const product = await db.product.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      rating: true,
      image: true,
      category: { select: { id: true, name: true } } // Lean join
    }
  });

  // Query time: 45ms → 15ms (3x faster!)
  return { props: { product }, revalidate: 300 };
}

// Fix 2: Add database indexes
// Before: SEQUENTIAL query analysis showed missing index
// Query: WHERE id = $1
// Execution time: 45ms (full table scan on poor index)
// Plan: Seq Scan on products (cost 0..50000)

// Solution: Ensure index exists (it probably does but stats stale)
CREATE INDEX CONCURRENTLY idx_products_id ON products(id);
ANALYZE products; // Update table statistics

// After index stats update:
// Query time: 45ms → 8ms (5.6x faster!)

// Fix 3: Database connection pooling
// Before: 200 max connections, 1000s queued during spike
// After: PgBouncer with connection pooling
// PgBouncer config:
[databases]
fastcart_prod = host=db.internal port=5432

[pgbouncer]
pool_mode = transaction
max_client_conn = 10000
default_pool_size = 100
reserve_pool_size = 20
server_lifetime = 3600

// Result: Can handle 10,000 concurrent clients with 100 connections
```

**Phase 3: Move Non-Critical Data Client-Side (Day 2)**

```typescript
// pages/products/[id].tsx
function ProductPage({ product }) {
  // Server-rendered: Essential data (SEO)
  return (
    <div>
      <ProductHeader product={product} />

      {/* Non-critical: Load client-side */}
      <Suspense fallback={<InventorySkeleton />}>
        <InventoryStatus productId={product.id} />
      </Suspense>

      <Suspense fallback={<ReviewsSkeleton />}>
        <ReviewsSection productId={product.id} />
      </Suspense>

      <Suspense fallback={<RecommendationsSkeleton />}>
        <RecommendedProducts productId={product.id} />
      </Suspense>
    </div>
  );
}

// app/components/InventoryStatus.tsx
'use client';

import useSWR from 'swr';

function InventoryStatus({ productId }) {
  const { data: inventory } = useSWR(
    `/api/inventory/${productId}`,
    fetcher,
    {
      revalidateOnFocus: false,
      refreshInterval: 30000, // Update every 30s
      fallbackData: { status: 'In Stock' } // Optimistic
    }
  );

  return <div>Status: {inventory?.status}</div>;
}

// API Route: api/inventory/[id].ts
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.REDIS_URL,
  token: process.env.REDIS_TOKEN
});

export async function GET(req: Request, { params }) {
  const { id } = params;
  const cacheKey = `inventory:${id}`;

  // Check Redis cache first (100x faster than DB)
  const cached = await redis.get(cacheKey);
  if (cached) return Response.json(cached);

  // Fetch from database
  const inventory = await db.inventory.findUnique({
    where: { productId: id },
    select: { quantity: true, status: true, reorderDate: true }
  });

  // Cache for 1 minute
  await redis.setex(cacheKey, 60, inventory);

  return Response.json(inventory);
}

// Results:
// - API response time: 500-800ms → 50-100ms (8x faster!)
// - Database queries: 50,000/min → 10,000/min (80% reduction)
// - Page load (FCP): 4.2s → 1.8s (2.3x faster)
```

**Phase 4: Implement Proper Caching Headers**

```typescript
// Middleware for caching
export async function middleware(request: NextRequest) {
  const response = NextResponse.next();

  if (request.nextUrl.pathname.match(/^\/products\/\d+$/)) {
    // Cache static assets long-term
    response.headers.set(
      'Cache-Control',
      'public, max-age=31536000, immutable' // 1 year
    );
  }

  return response;
}

// ISR header strategy
export async function GET(req: Request) {
  // Tell CDN to cache the response
  const response = new Response(html, {
    headers: {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600'
      // s-maxage: CDN caches for 5 minutes
      // stale-while-revalidate: CDN can serve stale for 1 hour while revalidating
    }
  });

  return response;
}
```

### Results After Multi-Phase Fix

**Performance Metrics:**

```
AFTER OPTIMIZATION (Black Friday):
├─ Product page TTFB: 85ms (was 4.2s) - 49x faster!
├─ Page load time: 1.5s (was 8.5s) - 5.7x faster!
├─ Bounce rate: 9% (was 44%) - 78% reduction
├─ Conversion rate: 3.1% (was 0.7%) - 343% increase!
├─ Infrastructure cost: ₹2,15,000/month (was ₹8,50,000) - 75% reduction
├─ Error rate: 0.05% (was 18%)
└─ Database connections: 45 active (was 200+, queue was 1000s)
```

**Business Impact:**

```
Revenue Recovery: ₹30L lost revenue recovered
Infrastructure Savings: ₹6,35,000/month
Customer Experience: ASIN went from 2.1/5 to 4.8/5
Marketing: Positive PR instead of "FastCart is slow" trending topic
```

**Key Learnings:**

1. **ISR is the default**: For 95% of pages that need SEO but not real-time data
2. **Move non-critical data client-side**: Reduces server render time significantly
3. **Database indexes matter**: A single missing index caused 62x slowdown
4. **Connection pooling is essential**: Protects from connection exhaustion
5. **Monitor cold start rates**: 68% cold starts signals over-provisioning

---

## Trade-offs: Choosing the Right Strategy

### Decision Matrix with Real Costs

```
METRIC              SSG         ISR         SSR         CSR
─────────────────────────────────────────────────────────────
TTFB               20-50ms     20-50ms     300-1800ms  50-200ms
Cost per 1M        $0.15       $0.25       $20         $0.50
Reqs/Sec/Instance  50,000      5,000       100         N/A
Freshness          Days        Minutes     Real-time   Real-time
Cold Starts        0%          0%          68%         0%
SEO Quality        Perfect     Perfect     Perfect     Poor
Stale Potential    High        Low         None        None
Build Time         10+ min     10+ min     Instant     Instant
```

### When to Choose Each (With Examples)

**Choose SSG When:**
```typescript
// Blog posts - Update frequency: 0-2x/day
export async function getStaticProps() {
  const posts = await db.post.findMany({
    where: { published: true },
    orderBy: { createdAt: 'desc' }
  });

  return {
    props: { posts }
    // No revalidate: Update manually on new publish
  };
}

// Metrics:
// - Build time per 1000 pages: 5-10 minutes
// - TTFB: 25ms (CDN)
// - Cost: $0.10 per 1M requests
// ✅ Perfect: Static content, SEO-critical, low update frequency
```

**Choose ISR When:**
```typescript
// E-commerce product pages - Update frequency: 100/day, 50M products
export async function getStaticProps({ params }) {
  const product = await db.product.findUnique({ where: { id: params.id } });

  return {
    props: { product },
    revalidate: 300 // 5 minutes
  };
}

export async function getStaticPaths() {
  return {
    paths: [], // Don't pre-generate all 50M
    fallback: 'blocking' // Generate on-demand
  };
}

// Metrics:
// - Initial TTFB: 50ms (CDN cache)
// - Regeneration: 2s (happens once per 5min)
// - Cost: $0.25 per 1M (mostly CDN)
// ✅ Perfect: Semi-dynamic, high volume, can tolerate 5-min stale window
```

**Choose SSR When:**
```typescript
// User dashboard - Update frequency: Real-time, small audience
export async function getServerSideProps({ req, res }) {
  // Implement SWR pattern to reduce cost
  res.setHeader(
    'Cache-Control',
    'private, max-age=10, stale-while-revalidate=60'
  );

  const user = await getUser(req.cookies.sessionId);
  const stats = await getUserStats(user.id);

  return { props: { user, stats } };
}

// Metrics (with SWR caching):
// - TTFB (cached): 40ms (10% of reqs)
// - TTFB (uncached): 500ms (90% of reqs)
// - Cost: $2/1M (was $20, saved by caching)
// ✅ OK: User-specific, real-time, can afford per-request execution
```

**Choose CSR When:**
```typescript
// Admin panel - Update frequency: Real-time, low traffic, no SEO
'use client';

import useSWR from 'swr';

function AdminDashboard() {
  const { data: analytics } = useSWR('/api/analytics', fetcher, {
    refreshInterval: 5000 // Poll every 5 seconds
  });

  const { data: users } = useSWR('/api/users', fetcher);

  return (
    <div>
      <AnalyticsChart data={analytics} />
      <UsersList users={users} />
    </div>
  );
}

// Metrics:
// - Initial page load: 500ms (static HTML)
// - Data load: 1-2s (API calls)
// - Cost: $0.50/1M (API only)
// ✅ OK: No SEO, high interactivity, frequent updates acceptable
```

### The Hybrid Approach (Best for Most Cases)

```typescript
// Optimal for most websites:
// 1. Core content: ISR (static + periodic updates)
// 2. Non-critical data: Client-side SWR
// 3. User-specific: SSR with heavy caching

export async function getStaticProps({ params }) {
  // Critical for SEO, doesn't change often
  const article = await db.article.findUnique({
    where: { slug: params.slug },
    select: { id: true, title: true, content: true, image: true }
  });

  return {
    props: { article },
    revalidate: 3600 // Daily updates fine
  };
}

function ArticlePage({ article }) {
  return (
    <div>
      {/* Server-rendered for SEO */}
      <ArticleContent article={article} />

      {/* Client-side for non-essential */}
      <Suspense fallback={<SidebarSkeleton />}>
        <RelatedArticles articleId={article.id} />
      </Suspense>

      <Suspense fallback={<CommentsSkeleton />}>
        <CommentsSection articleId={article.id} />
      </Suspense>
    </div>
  );
}

// Performance:
// - FCP: 300ms (article visible immediately)
// - LCP: 500ms (hero image)
// - Comments load: 2-3s (non-blocking)
//
// Cost: ~$0.30 per 1M (hybrid approach)
// Freshness: Article (hourly), Comments (real-time)
// UX: Perfect balance
```

---

## Explain to Junior: Data Fetching Demystified

### The Mental Model: What's Happening Behind the Scenes

Think of Next.js data fetching as three different kitchen workflows:

**SSG = Meal Prep Service**
- Chef cooks all meals Sunday (build time)
- Meals frozen and sent to customers' homes
- Customer just reheats (CDN serves static HTML)
- Time: 30 seconds to eat
- Cost: $1 per meal
- Freshness: 1 week old
- Perfect for: Same meal everyone wants

**ISR = Buffet Catering**
- Chef prepares main buffet dishes at noon (build time)
- Fresh roll-outs every 30 minutes (revalidate period)
- Customers always get decent freshness
- Time: 1 minute to get food
- Cost: $2 per meal
- Freshness: 0-30 minutes old
- Perfect for: High volume, periodic updates

**SSR = Fine Dining Restaurant**
- Chef cooks each customer's meal fresh (on-request)
- Perfectly fresh, fully customized
- Customer waits 15 minutes (TTFB penalty)
- Time: 15 minutes to eat (after waiting)
- Cost: $20 per meal
- Freshness: 0 seconds (piping hot)
- Perfect for: VIP customers, personalization

**CSR = Self-Serve Buffet**
- Guest serves themselves (client-side fetch)
- Fast to start (empty plate), but they do work
- Items constantly replenished (real-time data)
- Time: 3 minutes to build salad
- Cost: $1 per meal (ingredients only)
- Freshness: Always fresh
- Perfect for: Flexible consumers, tools

### Common Rookie Mistakes and Fixes

**Mistake 1: SSR Everything**

```typescript
// ❌ WRONG: Treating SSR like default
export async function getServerSideProps() {
  const staticContent = await fetchStaticBlogPosts();
  return { props: { staticContent } };
}

// Problem: Like ordering a steak custom-cooked
// when you always want the same thing.
// Cost: 100x more expensive for same result
```

Fix: Identify if data is **user-specific**

```typescript
// ✅ CORRECT: Static content uses SSG
export async function getStaticProps() {
  const posts = await fetchStaticBlogPosts();
  return { props: { posts } };
}

// Cost: 100x cheaper, 50x faster, same result
```

**Mistake 2: Client-Side Rendering for SEO Content**

```typescript
// ❌ WRONG: No content in HTML for Google
'use client';

function BlogPost() {
  const [post, setPost] = useState(null);

  useEffect(() => {
    fetchPost(id).then(setPost);
  }, []);

  return <article>{post?.content}</article>;
}

// Google sees: <article></article>
// Score: 0/100 (no content!)
// User sees: "Loading..." for 2+ seconds
```

Fix: Server-render SEO-critical content

```typescript
// ✅ CORRECT: Server-side for SEO
export async function getStaticProps({ params }) {
  const post = await fetchPost(params.id);
  return { props: { post }, revalidate: 3600 };
}

function BlogPost({ post }) {
  return <article>{post.content}</article>;
}

// Google sees: Full content in HTML
// Score: 95/100 (perfect)
// User sees: Content immediately
```

**Mistake 3: Using Static When You Need Dynamic**

```typescript
// ❌ WRONG: Stale user data
export async function getStaticProps() {
  const user = await getCurrentUser(); // Gets whoever was logged in at build time!
  return { props: { user } };
}

// Problem: All 1M users see the same "user"
// Your mom's account visible to everyone!
```

Fix: Use SSR for user-specific data

```typescript
// ✅ CORRECT: Fresh user data
export async function getServerSideProps({ req, res }) {
  // Add cache headers to reduce cost
  res.setHeader('Cache-Control', 'private, max-age=10');

  const user = await getCurrentUser(req.cookies.sessionId);
  return { props: { user } };
}

// Data is fresh, secure, cached per-user
```

### Interview Answer Template

**Q: "When would you use SSG vs SSR?"**

**A:** "I'd use **SSG (getStaticProps)** for content that's the same for everyone and doesn't change often—like blog posts, documentation, or product pages. It's pre-built at deployment and served from a CDN, so it's super fast (20-50ms) and cheap.

For content that updates occasionally, I'd add **ISR (revalidate: 300)** to get fresh data every 5 minutes without full rebuilds. Perfect for e-commerce or news sites.

I'd only use **SSR (getServerSideProps)** for user-specific data where I need the request object—like dashboards or authentication. It's slower (300-1800ms) and more expensive, so I'd minimize it. I'd also add cache headers to reduce the cost.

For non-SEO content like admin panels, I'd use **client-side SWR** for real-time updates without server overhead."

**Why this works:**
- Shows understanding of trade-offs
- Mentions performance and cost
- Demonstrates real-world thinking
- Explains the "why," not just "what"



## 🔍 Deep Dive: How Next.js Data Fetching Works Under the Hood

### Build-time vs Runtime: The Fundamental Difference

**getStaticProps Build Process:**

When you run `next build`, Next.js creates static HTML files for pages using getStaticProps. Here's the step-by-step process:

1. **Analysis Phase**: Next.js analyzes all pages and identifies which ones export getStaticProps
2. **Data Fetching Phase**: For each static page, Next.js executes getStaticProps in a Node.js environment
3. **HTML Generation**: The returned props are serialized to JSON and passed to the page component
4. **Static Files Creation**: Next.js generates `.html` files and `.json` files in `.next/server/pages/`
5. **CDN Distribution**: These static files are deployed to a CDN (Vercel Edge Network, Cloudflare, etc.)

**Example Build Output:**
```bash
.next/server/pages/
  blog/
    [slug].html          # Pre-rendered HTML
    [slug].json          # Props data
  index.html
  index.json
```

When a user requests `/blog/hello-world`:
- CDN serves `blog/[slug].html` instantly (no Node.js execution)
- Client-side navigation fetches `blog/[slug].json` for client-side routing
- Time to First Byte (TTFB): ~20-50ms (pure CDN response)

**getServerSideProps Runtime Process:**

Every request triggers server-side execution:

1. **Request Arrives**: User requests `/dashboard`
2. **Lambda/Server Activation**: Next.js serverless function (or Node.js server) spins up
3. **getServerSideProps Execution**: Code runs with full request context (cookies, headers, query params)
4. **Data Fetching**: API calls, database queries execute on the server
5. **HTML Rendering**: React renders to HTML string with fetched data
6. **Response**: HTML sent to client with embedded JSON payload
7. **Hydration**: Client-side React takes over for interactivity

**Performance Implications:**
```typescript
// SSG: Request flow
User → CDN (20ms) → Browser renders

// SSR: Request flow
User → Server spin-up (50-200ms) → getServerSideProps (100-500ms)
    → Data fetching (100-1000ms) → Rendering (50-100ms) → Browser renders

// SSG TTFB: 20-50ms
// SSR TTFB: 300-1800ms (6-36x slower!)
```

### ISR: The Hybrid Architecture

**Incremental Static Regeneration** combines static generation with on-demand updates using a sophisticated caching mechanism:

**How ISR Works (with `revalidate: 60`):**

1. **Initial Build**: Page is statically generated at build time
2. **First Request**: Serves cached static page (fast!)
3. **Stale-While-Revalidate**: After 60 seconds:
   - Request 1: Serves stale page, triggers background regeneration
   - Request 2 (after regeneration): Serves fresh page
4. **Cache Update**: New static page replaces old one

**The ISR Cache Mechanism:**

Next.js uses a multi-tier caching system:

```typescript
// Simplified ISR cache logic
class ISRCache {
  private cache = new Map<string, { html: string, timestamp: number }>();

  async getPage(path: string, revalidate: number) {
    const cached = this.cache.get(path);

    if (!cached) {
      // Cache miss: Generate page
      return this.generateAndCache(path);
    }

    const age = Date.now() - cached.timestamp;

    if (age < revalidate * 1000) {
      // Fresh cache: Return immediately
      return cached.html;
    }

    // Stale cache: Return stale + regenerate in background
    this.regenerateInBackground(path);
    return cached.html;
  }

  private async regenerateInBackground(path: string) {
    // Non-blocking: Next request gets fresh content
    const newHtml = await this.generatePage(path);
    this.cache.set(path, { html: newHtml, timestamp: Date.now() });
  }
}
```

**On-Demand ISR** (Next.js 12.2+):

With `revalidatePath()` and `revalidateTag()`, you can trigger regeneration on specific events:

```typescript
// Webhook from CMS when content updates
export async function POST(request: Request) {
  const { slug } = await request.json();

  // Immediately regenerate specific page
  revalidatePath(`/blog/${slug}`);

  // Or revalidate all pages with tag
  revalidateTag('blog-posts');

  return Response.json({ revalidated: true });
}

// Tagged fetch for granular revalidation
const posts = await fetch('https://cms.example.com/posts', {
  next: {
    tags: ['blog-posts'],
    revalidate: 3600
  }
});
```

**ISR at Scale:**

On Vercel's infrastructure, ISR uses a distributed cache:

1. **Edge Cache**: Cloudflare/Vercel Edge caches static pages globally
2. **Origin Cache**: Main server cache (SSD-backed, persistent)
3. **Background Regeneration**: Happens on origin, then propagates to edge

**Cache Propagation:**
```
Content Update → Origin regenerates (5s)
              → Edge cache purge (10s globally)
              → All users get fresh content (15s total)
```

### The fetch() API Extension

Next.js extends the native fetch API with caching capabilities:

```typescript
// Native fetch (no caching)
const data = await fetch('https://api.example.com/data');

// Next.js extended fetch (automatic caching)
const data = await fetch('https://api.example.com/data', {
  cache: 'force-cache',        // Default: cache forever
  next: {
    revalidate: 60,            // ISR: revalidate every 60s
    tags: ['products']         // Tag for selective revalidation
  }
});
```

**How Next.js Implements This:**

Next.js patches the global fetch function during server-side rendering:

```typescript
// Simplified Next.js fetch implementation
const originalFetch = global.fetch;

global.fetch = function nextFetch(url, options = {}) {
  const cacheKey = `fetch-cache:${url}`;
  const { cache, next } = options;

  if (cache === 'no-store') {
    // Bypass cache (like getServerSideProps)
    return originalFetch(url, options);
  }

  // Check cache
  const cached = getCachedResponse(cacheKey);

  if (cached && !isStale(cached, next?.revalidate)) {
    return Promise.resolve(cached.data);
  }

  // Fetch and cache
  return originalFetch(url, options).then(response => {
    cacheResponse(cacheKey, response, next?.revalidate);
    return response;
  });
};
```

**Request Deduplication:**

Next.js automatically deduplicates identical fetch requests within the same render:

```typescript
async function Page() {
  // These three fetches only execute ONCE
  const [data1, data2, data3] = await Promise.all([
    fetch('https://api.example.com/user'),
    fetch('https://api.example.com/user'),  // Deduplicated
    fetch('https://api.example.com/user')   // Deduplicated
  ]);

  // Same request in child component: still deduplicated
  return <ChildComponent />;
}

async function ChildComponent() {
  const user = await fetch('https://api.example.com/user'); // Uses cached result
  return <div>{user.name}</div>;
}
```

### Performance Characteristics: Real Numbers

**Static Site Generation (SSG):**
- TTFB: 20-50ms (CDN edge)
- FCP: 300-500ms
- LCP: 500-800ms
- Cost: $0.10 per 1M requests (pure CDN)
- Scalability: Infinite (no server execution)

**Server-Side Rendering (SSR):**
- TTFB: 300-1800ms (cold start + execution)
- FCP: 800-2000ms
- LCP: 1200-2500ms
- Cost: $5-20 per 1M requests (serverless execution time)
- Scalability: Limited by function concurrency (1000-3000 concurrent on Vercel)

**Incremental Static Regeneration (ISR):**
- TTFB (cached): 20-50ms
- TTFB (regenerating): 20-50ms (serves stale)
- FCP: 300-500ms
- LCP: 500-800ms
- Cost: $0.15 per 1M requests (CDN + occasional regeneration)
- Scalability: High (mostly CDN, periodic regeneration)

**Real-World Example (E-commerce Product Page):**

```typescript
// ❌ BAD: SSR for product page (expensive at scale)
export async function getServerSideProps({ params }) {
  const product = await db.product.findUnique({
    where: { id: params.id }
  });

  return { props: { product } };
}

// At 100,000 requests/hour:
// - Cost: ~$10/hour in serverless execution
// - TTFB: 500-1500ms
// - Database load: 100,000 queries/hour

// ✅ GOOD: ISR for product page (cheap + fast)
export async function getStaticProps({ params }) {
  const product = await db.product.findUnique({
    where: { id: params.id }
  });

  return {
    props: { product },
    revalidate: 300 // 5 minutes
  };
}

export async function getStaticPaths() {
  return {
    paths: [],
    fallback: 'blocking' // Generate on-demand
  };
}

// At 100,000 requests/hour:
// - Cost: ~$0.50/hour (mostly CDN)
// - TTFB: 20-50ms (cached)
// - Database load: ~20 queries/hour (revalidation only)
// - Savings: 95% cost reduction, 20x faster
```

---

## 🐛 Real-World Scenario: The E-Commerce Slowdown Crisis

### The Problem

**Company**: ShopFast, a mid-sized e-commerce platform
**Traffic**: 500,000 product page views/day
**Issue**: Page load times increased from 800ms to 4.5 seconds after Black Friday traffic spike

**Initial Metrics (Before Crisis):**
```
TTFB: 300-500ms
FCP: 800-1200ms
LCP: 1.2-1.8s
Bounce rate: 12%
Conversion rate: 3.2%
```

**Metrics During Crisis:**
```
TTFB: 2.5-6s (10x increase!)
FCP: 3.5-7s
LCP: 4.5-9s
Bounce rate: 47% (4x increase!)
Conversion rate: 0.8% (75% drop!)
Error rate: 23% (timeout errors)
```

**Revenue Impact:**
- Lost sales: $150,000/day
- Support tickets: 2,400 complaints/day
- Brand damage: Trending on Twitter for slow performance

### Root Cause Analysis

**Architecture Before Crisis:**

```typescript
// pages/products/[id].tsx - Using getServerSideProps
export async function getServerSideProps({ params, req }) {
  const productId = params.id;

  // Problem 1: Database query on every request
  const product = await db.product.findUnique({
    where: { id: productId },
    include: {
      reviews: { take: 10 },
      relatedProducts: { take: 5 },
      inventory: true
    }
  });

  // Problem 2: External API calls
  const recommendations = await fetch(
    `https://recommendations-api.shopfast.com/products/${productId}`
  ).then(r => r.json());

  // Problem 3: Slow pricing calculation
  const pricing = await calculateDynamicPricing(product, req.headers);

  return {
    props: {
      product,
      recommendations,
      pricing
    }
  };
}

// Average execution time: 450ms per request
// At 100 requests/second: 100 concurrent executions
// Database connections: 100 simultaneous (hitting pool limit!)
```

**What Went Wrong:**

1. **Database Connection Pool Exhaustion**:
   ```
   Max connections: 100
   Active connections during spike: 450
   Queue depth: 350 waiting requests
   Timeout errors: 23%
   ```

2. **Cold Start Cascade** (Vercel Serverless):
   ```
   Normal traffic: 20 warm functions
   Black Friday spike: 200 concurrent functions needed
   Cold starts: 180 functions (900ms each)
   Additional latency: +900ms per cold start
   ```

3. **External API Bottleneck**:
   ```
   Recommendations API response time: 150ms (normal)
   Recommendations API response time: 3.5s (spike)
   Their API was also overloaded!
   ```

4. **No Caching Strategy**:
   ```
   Same product fetched 10,000 times/hour
   95% of requests were duplicate data
   0% cache hit rate
   ```

### The Investigation Process

**Step 1: Monitoring Dashboard Analysis**

```bash
# Vercel Analytics showed:
- Function duration: p50=2.1s, p95=5.8s, p99=8.2s
- Error rate: 23% (mostly timeouts)
- Cold start rate: 85% (critical!)

# Database metrics (PostgreSQL):
- Connection pool utilization: 100%
- Query time: p50=1.2s (normally 45ms)
- Active queries: 450 (max 100)
- Deadlocks: 89/hour
```

**Step 2: APM Tracing (using Sentry/Datadog)**

```typescript
// Sentry trace revealed the waterfall:
Request → getServerSideProps (4.2s total)
  ├─ Database query (1.8s) ← SLOW!
  ├─ Recommendations API (2.1s) ← VERY SLOW!
  └─ Pricing calculation (0.3s)

// 95% of time spent waiting for I/O
```

**Step 3: Database Query Analysis**

```sql
-- Slow query log showed:
SELECT * FROM products
WHERE id = $1
  AND deleted_at IS NULL

-- Execution time: 1.8s (normally 15ms)
-- Reason: Missing index on deleted_at!
-- Rows scanned: 2.4M (full table scan on join)
```

**Step 4: Profiling Serverless Functions**

```typescript
// Added instrumentation:
export async function getServerSideProps({ params }) {
  console.time('total');
  console.time('db-query');
  const product = await db.product.findUnique(...);
  console.timeEnd('db-query'); // 1842ms

  console.time('recommendations');
  const recommendations = await fetch(...);
  console.timeEnd('recommendations'); // 2134ms

  console.time('pricing');
  const pricing = await calculateDynamicPricing(...);
  console.timeEnd('pricing'); // 287ms

  console.timeEnd('total'); // 4263ms
}
```

### The Solution: Multi-Layered Optimization

**Phase 1: Immediate Mitigation (Deployed in 2 hours)**

```typescript
// 1. Switch to ISR with aggressive caching
export async function getStaticProps({ params }) {
  const product = await db.product.findUnique({
    where: { id: params.id },
    include: {
      reviews: { take: 10 },
      inventory: true
    }
  });

  return {
    props: { product },
    revalidate: 60 // Cache for 60 seconds
  };
}

export async function getStaticPaths() {
  // Pre-generate top 1000 products
  const topProducts = await db.product.findMany({
    take: 1000,
    orderBy: { views: 'desc' }
  });

  return {
    paths: topProducts.map(p => ({ params: { id: p.id } })),
    fallback: 'blocking' // Generate others on-demand, then cache
  };
}

// Result: 95% of requests served from cache
// TTFB: 50ms (was 2.5s) - 50x improvement!
```

**Phase 2: Optimize Remaining Dynamic Data (Deployed day 2)**

```typescript
// 2. Move non-critical data to client-side with SWR
'use client';

import useSWR from 'swr';

function ProductPage({ product }) {
  // Critical data: Server-rendered (SEO)
  // Non-critical data: Client-side (fast page load)

  const { data: recommendations } = useSWR(
    `/api/recommendations/${product.id}`,
    fetcher,
    {
      fallbackData: [], // Don't block render
      revalidateOnFocus: false
    }
  );

  const { data: inventory } = useSWR(
    `/api/inventory/${product.id}`,
    fetcher,
    {
      refreshInterval: 30000, // Poll every 30s
      fallbackData: product.inventory
    }
  );

  return (
    <div>
      <ProductDetails product={product} />
      <InventoryStatus inventory={inventory} />
      <Recommendations items={recommendations} />
    </div>
  );
}
```

**Phase 3: Database Optimization (Deployed day 3)**

```sql
-- Add missing indexes
CREATE INDEX idx_products_deleted_at ON products(deleted_at);
CREATE INDEX idx_reviews_product_id ON reviews(product_id);

-- Optimize query
SELECT p.*, r.* FROM products p
LEFT JOIN LATERAL (
  SELECT * FROM reviews
  WHERE product_id = p.id
  ORDER BY created_at DESC
  LIMIT 10
) r ON true
WHERE p.id = $1 AND p.deleted_at IS NULL;

-- Query time: 1.8s → 12ms (150x faster!)
```

**Phase 4: API Response Caching (Deployed day 4)**

```typescript
// api/recommendations/[id].ts
import { kv } from '@vercel/kv'; // Redis cache

export async function GET(req: Request, { params }) {
  const productId = params.id;

  // Check cache first
  const cached = await kv.get(`recommendations:${productId}`);
  if (cached) {
    return Response.json(cached);
  }

  // Fetch from external API
  const recommendations = await fetch(
    `https://recommendations-api.shopfast.com/products/${productId}`
  ).then(r => r.json());

  // Cache for 5 minutes
  await kv.setex(`recommendations:${productId}`, 300, recommendations);

  return Response.json(recommendations);
}

// Result: 98% cache hit rate
// API response time: 3.5s → 45ms
```

**Phase 5: Implement Stale-While-Revalidate**

```typescript
// pages/products/[id].tsx
export async function getStaticProps({ params }) {
  const product = await db.product.findUnique({
    where: { id: params.id }
  });

  return {
    props: { product },
    revalidate: 60 // ISR: 60 seconds
  };
}

// Set edge caching headers
export async function getServerSideProps({ res }) {
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=60, stale-while-revalidate=300'
  );
  // ...
}

// Cache behavior:
// 0-60s: Serve cached (fresh)
// 60-360s: Serve cached (stale) + revalidate in background
// 360s+: Force revalidate
```

### Results After Optimization

**Performance Metrics (After Fix):**
```
TTFB: 45ms (was 2.5s) - 55x improvement
FCP: 420ms (was 3.5s) - 8x improvement
LCP: 680ms (was 4.5s) - 6.6x improvement
Bounce rate: 9% (was 47%) - 81% reduction
Conversion rate: 3.8% (was 0.8%) - 375% increase!
Error rate: 0.02% (was 23%) - 1150x reduction
```

**Infrastructure Metrics:**
```
Database queries: 18,000/hour (was 500,000/hour) - 96% reduction
Serverless invocations: 12,000/hour (was 450,000/hour) - 97% reduction
CDN cache hit rate: 95% (was 0%)
Cold starts: 2% (was 85%)
```

**Business Impact:**
```
Revenue recovered: $150,000/day
Infrastructure cost: $2,400/day → $180/day (92.5% reduction)
Customer satisfaction: 4.8/5 (was 2.1/5)
Support tickets: 45/day (was 2,400/day)
```

### Lessons Learned

1. **Always have a caching strategy**: 95% of requests were serving duplicate data
2. **Monitor cold start rates**: High cold starts = need static rendering
3. **Database indexes matter**: Missing index caused 150x slowdown
4. **Don't fetch what you don't need immediately**: Move non-critical data client-side
5. **Set up proper monitoring**: Caught the issue 6 hours too late
6. **Load test before traffic spikes**: Black Friday should not have been a surprise
7. **Use ISR as default**: Switching from SSR to ISR saved the company

**Prevention Checklist:**
```typescript
// ✅ Static by default
export async function getStaticProps() { ... }

// ✅ ISR for semi-dynamic content
revalidate: 60

// ✅ Client-side for non-SEO critical data
useSWR(...)

// ❌ SSR only when absolutely necessary
// getServerSideProps() <- Avoid!
```

---

## ⚖️ Trade-offs: Choosing the Right Data Fetching Strategy

### Decision Matrix: When to Use Each Approach

| Strategy | Best For | Avoid For | TTFB | Cost | SEO | Freshness |
|----------|----------|-----------|------|------|-----|-----------|
| **SSG** | Blogs, docs, marketing | User-specific data | 20-50ms | $ | ⭐⭐⭐⭐⭐ | Hours-days |
| **ISR** | E-commerce, news | Real-time dashboards | 20-50ms | $$ | ⭐⭐⭐⭐⭐ | Seconds-minutes |
| **SSR** | Personalized dashboards | High traffic pages | 300-1800ms | $$$$ | ⭐⭐⭐⭐⭐ | Real-time |
| **CSR** | Admin panels, tools | Public SEO pages | 50-200ms | $ | ⭐ | Real-time |

### Detailed Trade-off Analysis

#### 1. Static Site Generation (SSG)

**Advantages:**
- **Speed**: 20-50ms TTFB (served from CDN edge)
- **Cost**: Cheapest ($0.10 per 1M requests, pure CDN costs)
- **Scalability**: Infinite (no server execution)
- **Reliability**: No server dependencies, works during API outages
- **SEO**: Perfect (fully pre-rendered HTML)
- **Offline**: Can work offline with service worker

**Disadvantages:**
- **Build Time**: Long builds for large sites (10,000+ pages = 20+ min builds)
- **Stale Data**: Data is stale until next build or ISR revalidation
- **Dynamic Data**: Cannot show user-specific content
- **Preview**: Preview mode is complex for CMS workflows

**Cost Comparison (1M requests/month):**
```
SSG:
- CDN bandwidth: $0.10
- Build time: $0.05 (monthly rebuilds)
- Total: $0.15/month

SSR:
- Serverless execution: $15-25
- CDN bandwidth: $0.10
- Total: $15-25/month (100-167x more expensive!)
```

**When to Choose SSG:**

```typescript
// ✅ Perfect for SSG
// - Blog posts (content rarely changes)
// - Documentation (static content)
// - Marketing pages (same for all users)
// - About/Contact pages (pure content)

export async function getStaticProps() {
  const posts = await cms.getPosts();

  return {
    props: { posts }
    // No revalidate: only update on rebuild
  };
}

// Build time: 2 minutes for 1000 pages
// Runtime cost: $0.10 per 1M requests
// User experience: 30ms page loads
```

**Anti-pattern:**
```typescript
// ❌ BAD: SSG for user-specific data
export async function getStaticProps() {
  // This is the SAME for all users!
  const user = await getCurrentUser(); // ← Wrong! No user context at build time
  return { props: { user } };
}
```

#### 2. Incremental Static Regeneration (ISR)

**Advantages:**
- **Speed**: Same as SSG (20-50ms) for cached pages
- **Fresh Data**: Periodic updates without full rebuilds
- **Scalability**: High (mostly CDN, occasional regeneration)
- **Flexibility**: Balance between static and dynamic
- **On-Demand**: Can trigger updates via webhook
- **SEO**: Perfect (pre-rendered HTML)

**Disadvantages:**
- **Stale Window**: First user after revalidate sees old content
- **Complexity**: Harder to reason about cache states
- **Regeneration Cost**: Background regenerations consume serverless time
- **Cache Warm-up**: First request after deploy can be slow

**Revalidation Strategies:**

```typescript
// Strategy 1: Time-based revalidation
export async function getStaticProps() {
  const products = await db.product.findMany();

  return {
    props: { products },
    revalidate: 60 // Every 60 seconds
  };
}

// Trade-off:
// - Freshness: Data can be up to 60s stale
// - Cost: Regenerate every 60s if traffic exists
// - Use for: Product listings, news articles

// Strategy 2: On-demand revalidation
export async function POST(request: Request) {
  const { productId } = await request.json();

  // CMS webhook triggers instant update
  revalidatePath(`/products/${productId}`);

  return Response.json({ revalidated: true });
}

// Trade-off:
// - Freshness: Instant updates when content changes
// - Cost: Only regenerate when needed (cheaper)
// - Complexity: Need webhook infrastructure
// - Use for: CMS-driven content, inventory updates

// Strategy 3: Tag-based revalidation
const products = await fetch('https://api.example.com/products', {
  next: { tags: ['products'], revalidate: 3600 }
});

// Later: revalidate all products at once
revalidateTag('products');

// Trade-off:
// - Freshness: Bulk updates
// - Cost: Regenerate multiple pages simultaneously
// - Use for: Category updates, global price changes
```

**Cost Analysis (E-commerce with 10,000 products):**

```
Scenario: 1M page views/month, 100 product updates/day

ISR with revalidate: 60s
- Cached requests: 950,000 ($0.10 CDN)
- Regenerations: 50,000 ($2.50 serverless)
- Total: $2.60/month

ISR with on-demand:
- Cached requests: 999,900 ($0.10 CDN)
- Regenerations: 100/day = 3,000/month ($0.15 serverless)
- Total: $0.25/month (10x cheaper!)

SSR:
- All requests: 1M ($25 serverless + $0.10 CDN)
- Total: $25.10/month (100x more expensive than on-demand ISR!)
```

**When to Choose ISR:**

```typescript
// ✅ Perfect for ISR
// - E-commerce product pages (inventory changes)
// - News articles (publish new content)
// - User-generated content (comments, reviews)
// - Analytics dashboards (hourly updates)

export async function getStaticProps() {
  const product = await db.product.findUnique(...);

  return {
    props: { product },
    revalidate: 300 // 5 minutes: balance freshness vs cost
  };
}

// Freshness: 5-minute stale max
// Cost: Regenerate every 5 min if traffic
// User experience: 30ms page loads (cached)
```

#### 3. Server-Side Rendering (SSR)

**Advantages:**
- **Always Fresh**: Data fetched on every request
- **Request Context**: Access cookies, headers, IP address
- **User-Specific**: Can show personalized content
- **Real-Time**: Perfect for live dashboards
- **Authentication**: Easy to implement protected routes

**Disadvantages:**
- **Slow**: 300-1800ms TTFB (depends on data fetching)
- **Expensive**: 100-200x more costly than SSG/ISR
- **Scalability**: Limited by serverless concurrency
- **Cold Starts**: First request can be very slow (900ms+)
- **Database Load**: High (query on every request)

**Performance Characteristics:**

```typescript
// SSR execution breakdown
export async function getServerSideProps({ req, res }) {
  console.time('total');

  // Cold start (first request): 900ms
  // Warm start: 0ms
  console.time('cold-start');

  // Database query: 100-500ms
  console.time('db-query');
  const user = await db.user.findUnique({
    where: { id: getUserId(req.cookies.authToken) }
  });
  console.timeEnd('db-query'); // 234ms

  // External API: 100-1000ms
  console.time('api-call');
  const stats = await fetch('https://api.example.com/stats').then(r => r.json());
  console.timeEnd('api-call'); // 456ms

  console.timeEnd('total'); // 690ms (warm) or 1590ms (cold)

  return { props: { user, stats } };
}

// Total TTFB: 700-1600ms
// User perception: "Slow"
// Cost per 1M requests: $15-25
```

**Caching SSR Responses:**

You can mitigate some SSR costs with HTTP caching:

```typescript
export async function getServerSideProps({ res }) {
  // Cache at CDN level
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=10, stale-while-revalidate=59'
  );

  const data = await fetchData();

  return { props: { data } };
}

// Behavior:
// 0-10s: CDN serves cached response (fast!)
// 10-69s: CDN serves stale, revalidates in background
// 70s+: CDN fetches fresh from origin

// TTFB (cached): 50ms (CDN)
// TTFB (uncached): 800ms (origin)
// Cache hit rate: 85% (depends on traffic patterns)

// Cost reduction: 85% of requests served by CDN
// Effective cost: $2.25/1M requests (was $15)
```

**When to Choose SSR:**

```typescript
// ✅ Perfect for SSR
// - User dashboards (personalized data)
// - Admin panels (authentication required)
// - Live sports scores (real-time updates)
// - Shopping carts (user-specific)

export async function getServerSideProps({ req, res }) {
  const token = req.cookies.authToken;

  if (!token) {
    return {
      redirect: {
        destination: '/login',
        permanent: false
      }
    };
  }

  const user = await getUserFromToken(token);
  const cartItems = await getCartItems(user.id);

  return {
    props: { user, cartItems }
  };
}

// Freshness: Real-time (every request)
// Cost: $15-25 per 1M requests
// User experience: 700-1500ms page loads
// Use when: Data MUST be fresh AND user-specific
```

**Anti-pattern:**
```typescript
// ❌ BAD: SSR for content that could be static
export async function getServerSideProps() {
  const posts = await db.post.findMany();

  return { props: { posts } };
}

// Problem:
// - Posts are same for all users
// - Could be SSG or ISR
// - Wasting 100x cost for no benefit!
```

#### 4. Client-Side Rendering (CSR)

**Advantages:**
- **Fast Initial Load**: Serve static HTML, fetch data after
- **Interactive**: Immediate page transitions
- **Cost-Effective**: No serverless execution for page render
- **Real-Time**: Easy to poll/subscribe for updates
- **User-Specific**: Data tied to logged-in user

**Disadvantages:**
- **Poor SEO**: Content not in initial HTML
- **Slow FCP**: "Loading..." state visible to users
- **Multiple Requests**: Waterfall loading (HTML → JS → API → Data)
- **No SSR Benefits**: Loses pre-rendering advantages

**When to Choose CSR:**

```typescript
// ✅ Perfect for CSR
// - Admin dashboards (no SEO needed)
// - Real-time data (WebSocket updates)
// - Private user data (authentication required)
// - Interactive tools (calculators, editors)

'use client';

import useSWR from 'swr';

function Dashboard() {
  const { data: user } = useSWR('/api/user', fetcher);
  const { data: stats } = useSWR('/api/stats', fetcher, {
    refreshInterval: 5000 // Poll every 5s
  });

  if (!user) return <LoadingSpinner />;

  return (
    <div>
      <h1>Welcome {user.name}</h1>
      <Stats data={stats} />
    </div>
  );
}

// SEO: None (admin panel, OK to skip)
// Freshness: Real-time (5s polling)
// Cost: API route execution only ($0.50 per 1M)
// User experience: Fast page load + loading states
```

### Hybrid Approach: The Best of All Worlds

**The Optimal Pattern:**

Combine multiple strategies in a single page:

```typescript
// 1. Critical content: SSG/ISR (SEO, fast load)
export async function getStaticProps({ params }) {
  const product = await db.product.findUnique({
    where: { id: params.id }
  });

  return {
    props: { product },
    revalidate: 60
  };
}

// 2. Non-critical content: Client-side (SWR)
'use client';

function ProductPage({ product }) {
  // Critical: Server-rendered (SEO)
  const productHTML = renderProduct(product);

  // Non-critical: Client-side (fast page load)
  const { data: reviews } = useSWR(`/api/reviews/${product.id}`, fetcher);
  const { data: inventory } = useSWR(`/api/inventory/${product.id}`, fetcher);
  const { data: recommendations } = useSWR(`/api/recommendations/${product.id}`, fetcher);

  return (
    <div>
      {productHTML}
      <Reviews data={reviews} /> {/* Loading state OK */}
      <Inventory data={inventory} /> {/* Updates every 30s */}
      <Recommendations data={recommendations} /> {/* Non-critical */}
    </div>
  );
}

// Result:
// - FCP: 400ms (product visible immediately)
// - LCP: 600ms (hero image loaded)
// - SEO: Perfect (product data in HTML)
// - Cost: $0.20 per 1M requests (mostly CDN)
// - Freshness: Product (60s), Reviews/Inventory (real-time)
```

### The Ultimate Decision Tree

```
START: Do you need this data?
  │
  ├─ For SEO? (Googlebot must see it)
  │  │
  │  ├─ YES → Server-render it (SSG/ISR/SSR)
  │  │  │
  │  │  ├─ Data changes?
  │  │  │  ├─ Never/Rarely → SSG
  │  │  │  ├─ Periodically (minutes/hours) → ISR
  │  │  │  └─ Every request (user-specific) → SSR
  │  │
  │  └─ NO → Client-side render (CSR)
  │     └─ Use SWR/React Query
  │
  └─ Is it user-specific?
     │
     ├─ YES → SSR or CSR
     │  │
     │  ├─ High traffic? → CSR (cheaper)
     │  └─ Low traffic? → SSR (simpler)
     │
     └─ NO → SSG or ISR
        │
        ├─ Updates < 1/hour → SSG
        └─ Updates > 1/hour → ISR
```

---

## 💬 Explain to Junior: Data Fetching Strategies Simplified

### The Restaurant Analogy

Imagine you're running a restaurant. How you serve food to customers is like how Next.js fetches and serves data to users.

#### 1. Static Site Generation (SSG) = Meal Prep Service

**How it works:**
You cook all the meals on Sunday (build time), package them, and store them in customers' fridges (CDN). When customers are hungry (request a page), they just microwave it (serve from CDN) - instant!

**Real code:**
```typescript
// Like cooking all meals on Sunday
export async function getStaticProps() {
  const recipes = await cookbook.getAllRecipes(); // Cook once

  return {
    props: { recipes } // Package and store
  };
}

// When customer requests: Just serve from storage (CDN)
// Time: 30 seconds (microwave time)
// Cost: Super cheap (no chef needed)
```

**When to use:**
- Menu (your website's navigation)
- Recipe blog (content doesn't change much)
- Restaurant brochure (marketing pages)

**When NOT to use:**
- Personalized meal plan (user-specific data)
- Today's special based on your diet (dynamic content)

#### 2. Incremental Static Regeneration (ISR) = Buffet with Fresh Refills

**How it works:**
You prepare food in advance (build time), but every 30 minutes, you check each tray. If it's been sitting for a while, you make a fresh batch and replace it. Customers always get hot, fresh food, but you don't cook to order.

**Real code:**
```typescript
// Like preparing buffet trays
export async function getStaticProps() {
  const todaysSpecials = await kitchen.getTodaysMenu();

  return {
    props: { todaysSpecials },
    revalidate: 60 // Check tray every 60 seconds
  };
}

// Customer flow:
// 1. Customer arrives → Serve from buffet (fast!)
// 2. After 60s → Check if food is fresh
// 3. If stale → Replace tray in background
// 4. Next customer → Gets fresh food
```

**When to use:**
- Product pages (prices change occasionally)
- News site (new articles every hour)
- E-commerce (inventory updates)

**The "stale" problem:**
- First customer after 60s gets old food
- But it's still good (just not fresh-fresh)
- Next customer gets the new batch

#### 3. Server-Side Rendering (SSR) = Cook to Order

**How it works:**
You start cooking when the customer orders (every request). They wait 10-15 minutes, but the meal is perfectly fresh and customized to their preferences.

**Real code:**
```typescript
// Like taking a custom order
export async function getServerSideProps({ req }) {
  const customerId = req.cookies.userId;

  // Check their dietary restrictions
  const preferences = await getUserPreferences(customerId);

  // Cook a fresh meal based on their needs
  const personalizedMeal = await kitchen.cookFresh(preferences);

  return {
    props: { personalizedMeal }
  };
}

// Customer flow:
// 1. Customer orders → Chef starts cooking
// 2. Wait 10-15 min → Food is being prepared
// 3. Serve → Hot, fresh, personalized!
```

**When to use:**
- Personal meal plan dashboard (user-specific)
- Live order tracking (real-time data)
- Dietician consultation (authentication required)

**When NOT to use:**
- Menu (same for everyone, waste of chef time)
- Recipes (cook-to-order for static content = silly!)

#### 4. Client-Side Rendering (CSR) = Self-Service Salad Bar

**How it works:**
You serve the customer an empty plate (HTML), then they go to the salad bar and build their own salad (fetch data client-side). Fast to get started, but they have to do some work.

**Real code:**
```typescript
// Like serving an empty plate
'use client';

import useSWR from 'swr';

function SaladBar() {
  const [plate, setPlate] = useState([]); // Empty plate

  // Customer walks to salad bar and picks items
  const { data: veggies } = useSWR('/api/vegetables', fetcher);
  const { data: dressings } = useSWR('/api/dressings', fetcher);

  if (!veggies) return <EmptyPlate />; // Walking to salad bar...

  return (
    <div>
      <Veggies items={veggies} />
      <Dressings items={dressings} />
    </div>
  );
}
```

**When to use:**
- Admin panel (customer is chef, doesn't need menu SEO)
- Live dashboard (updates every few seconds)
- Interactive configurator (lots of real-time changes)

**When NOT to use:**
- Public menu (Google can't see the salad bar)
- Marketing page (first impression matters)

### The Performance Comparison (In Restaurant Terms)

```
SSG (Meal Prep):
  Time to table: 30 seconds (just microwave)
  Cost: $1 per meal (pre-cooked)
  Freshness: 1-7 days old (but still good)
  Scalability: Feed 10,000 people (just need microwaves)

ISR (Buffet):
  Time to table: 1 minute (buffet line)
  Cost: $3 per meal (occasional refill)
  Freshness: 0-30 minutes old (pretty fresh)
  Scalability: Feed 5,000 people (refill as needed)

SSR (Cook to Order):
  Time to table: 15 minutes (wait for cooking)
  Cost: $25 per meal (chef time + ingredients)
  Freshness: 0 seconds old (perfectly fresh)
  Scalability: Feed 100 people (limited by chef capacity)

CSR (Salad Bar):
  Time to table: 5 minutes (self-service)
  Cost: $2 per meal (ingredients only)
  Freshness: Real-time (build it yourself)
  Scalability: Feed 1,000 people (self-service scales)
```

### Common Mistakes Juniors Make

#### Mistake 1: Using SSR for Everything

```typescript
// ❌ Junior code: "I'll just use SSR everywhere, it's simple!"
export async function getServerSideProps() {
  const posts = await db.post.findMany();
  return { props: { posts } };
}

// Problem: Like cooking-to-order for a menu
// - Menu is same for everyone
// - No need to cook fresh for each customer
// - Wastes chef time (serverless execution)
```

**Fixed:**
```typescript
// ✅ Use SSG for static content
export async function getStaticProps() {
  const posts = await db.post.findMany();
  return { props: { posts } };
}

// Now: Pre-made meal (30 seconds vs 15 minutes)
```

#### Mistake 2: Using Client-Side for SEO Content

```typescript
// ❌ Junior code: "I'll fetch it with useEffect, clean and simple!"
'use client';

function BlogPost() {
  const [post, setPost] = useState(null);

  useEffect(() => {
    fetch('/api/post/123').then(r => r.json()).then(setPost);
  }, []);

  if (!post) return <Loading />;

  return <article>{post.content}</article>;
}

// Problem: Like serving empty plates to health inspectors
// - Google sees empty plate (no content)
// - Customers see "Loading..." first (bad UX)
// - SEO score: 0/100
```

**Fixed:**
```typescript
// ✅ Server-render for SEO
export async function getStaticProps({ params }) {
  const post = await db.post.findUnique({ where: { id: params.id } });
  return { props: { post }, revalidate: 60 };
}

function BlogPost({ post }) {
  return <article>{post.content}</article>;
}

// Now: Customers see content immediately, Google is happy
```

#### Mistake 3: Not Using ISR for Dynamic Content

```typescript
// ❌ Junior code: "Content changes sometimes, so SSR!"
export async function getServerSideProps() {
  const product = await db.product.findUnique(...);
  return { props: { product } };
}

// Problem: Like cooking-to-order for a popular dish
// - Same burger cooked 1,000 times today
// - Could have batch-cooked and reheated
// - Waste of chef time and money
```

**Fixed:**
```typescript
// ✅ Use ISR for semi-dynamic content
export async function getStaticProps() {
  const product = await db.product.findUnique(...);
  return {
    props: { product },
    revalidate: 300 // Refresh every 5 minutes
  };
}

// Now: 1,000 customers served in 30 seconds (not 15 minutes)
// Fresh enough (5-minute-old burger is fine)
```

### Interview Answer Template

**Question: "When would you use getStaticProps vs getServerSideProps?"**

**Perfect Junior Answer:**

"I'd use **getStaticProps (SSG)** for content that's the same for all users and doesn't change often, like blog posts, documentation, or marketing pages. It's the fastest because pages are pre-built and served from a CDN.

For content that updates periodically, I'd add **revalidate (ISR)** to getStaticProps, like `revalidate: 60` for product pages that update every minute. This gives me fast page loads but with fresh data.

I'd only use **getServerSideProps (SSR)** for user-specific or real-time data where I need access to the request object, like dashboards, authentication-protected pages, or data that must be fresh on every request. But I'd try to avoid SSR when possible because it's slower and more expensive.

For non-SEO-critical data, I'd use **client-side fetching with SWR**, like admin panels or real-time dashboards where SEO doesn't matter and I want real-time updates."

**Why this answer works:**
1. Shows understanding of all approaches
2. Explains the "why" not just the "what"
3. Mentions performance and cost considerations
4. Demonstrates real-world thinking

### Quick Reference Cheat Sheet

```
Need SEO?
  ↓
YES → Server-render (SSG/ISR/SSR)
  ├─ Static content → SSG
  ├─ Updates periodically → ISR
  └─ User-specific → SSR

NO → Client-render (CSR)
  └─ Use SWR/React Query

Too slow?
  └─ Move non-critical data to client-side

Too expensive?
  └─ Switch SSR to ISR or SSG

Too stale?
  └─ Reduce revalidate time or use SSR
```

---

## Question 2: App Router Data Fetching (Next.js 13+)

**Difficulty:** 🟡 Medium
**Frequency:** ⭐⭐⭐⭐⭐
**Time:** 10 minutes
**Companies:** Vercel, Modern Next.js teams

### Question
How does data fetching work in Next.js App Router? What are Server Components and Server Actions?

### Answer

**App Router** - New paradigm where components are Server Components by default.

**Key Points:**
1. **Server Components** - Fetch data directly in component (async/await)
2. **No getServerSideProps** - Not needed, fetch in component
3. **Streaming** - Send UI progressively with Suspense
4. **Server Actions** - Call server functions from client
5. **Caching** - Automatic request deduplication

### Code Example

```typescript
// 1. SERVER COMPONENT - Fetch directly in component
// app/posts/page.tsx
async function PostsPage() {
  // This runs on the server!
  const posts = await fetch('https://api.example.com/posts').then(r => r.json());

  return (
    <div>
      <h1>Posts</h1>
      {posts.map(post => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}

// 2. PARALLEL DATA FETCHING
async function Dashboard() {
  // Fetch in parallel
  const [user, stats, activity] = await Promise.all([
    fetch('/api/user').then(r => r.json()),
    fetch('/api/stats').then(r => r.json()),
    fetch('/api/activity').then(r => r.json())
  ]);

  return (
    <div>
      <UserProfile user={user} />
      <Stats data={stats} />
      <ActivityFeed items={activity} />
    </div>
  );
}

// 3. STREAMING WITH SUSPENSE
import { Suspense } from 'react';

function PostPage() {
  return (
    <div>
      {/* Show header immediately */}
      <Header />

      {/* Stream post content */}
      <Suspense fallback={<PostSkeleton />}>
        <PostContent />
      </Suspense>

      {/* Stream comments separately */}
      <Suspense fallback={<CommentsSkeleton />}>
        <Comments />
      </Suspense>
    </div>
  );
}

async function PostContent() {
  // Slow fetch - but doesn't block header
  const post = await fetchPost();
  return <article>{post.content}</article>;
}

async function Comments() {
  // Even slower fetch - streams separately
  const comments = await fetchComments();
  return <CommentList comments={comments} />;
}

// 4. CACHING STRATEGIES
// Next.js automatically caches fetch requests

// Force cache (default for static pages)
const data = await fetch('https://api.example.com/data', {
  cache: 'force-cache'
});

// No caching (like getServerSideProps)
const data = await fetch('https://api.example.com/data', {
  cache: 'no-store'
});

// Revalidate periodically (like ISR)
const data = await fetch('https://api.example.com/data', {
  next: { revalidate: 60 } // Revalidate every 60s
});

// 5. SERVER ACTIONS - Call server functions from client
// app/actions.ts
'use server';

export async function createPost(formData: FormData) {
  'use server'; // Mark as server action

  const title = formData.get('title') as string;
  const content = formData.get('content') as string;

  // This code runs on the server
  const post = await db.post.create({
    data: { title, content }
  });

  revalidatePath('/posts'); // Revalidate posts page
  return post;
}

// app/new-post/page.tsx
'use client';

import { createPost } from './actions';

function NewPostForm() {
  return (
    <form action={createPost}>
      <input name="title" />
      <textarea name="content" />
      <button type="submit">Create</button>
    </form>
  );
}

// 6. ON-DEMAND REVALIDATION
// app/api/revalidate/route.ts
import { revalidatePath, revalidateTag } from 'next/cache';

export async function POST(request: Request) {
  const { path, tag } = await request.json();

  if (path) {
    revalidatePath(path); // Revalidate specific path
  }

  if (tag) {
    revalidateTag(tag); // Revalidate by tag
  }

  return Response.json({ revalidated: true });
}

// Tag fetch requests for revalidation
const data = await fetch('https://api.example.com/posts', {
  next: { tags: ['posts'] }
});

// 7. CLIENT COMPONENT DATA FETCHING
'use client';

import { useEffect, useState } from 'react';

function ClientComponent() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch('/api/data')
      .then(r => r.json())
      .then(setData);
  }, []);

  if (!data) return <div>Loading...</div>;

  return <div>{data.value}</div>;
}

// Better: Use SWR or React Query
import useSWR from 'swr';

function ClientComponent() {
  const { data, error, isLoading } = useSWR('/api/data', fetcher);

  if (error) return <div>Failed to load</div>;
  if (isLoading) return <div>Loading...</div>;

  return <div>{data.value}</div>;
}

// 8. MIXING SERVER AND CLIENT COMPONENTS
// Server Component (default)
async function ParentServer() {
  const data = await fetchData(); // Server-side fetch

  return (
    <div>
      <ServerChild data={data} />
      <ClientChild initialData={data} />
    </div>
  );
}

// Client Component
'use client';

function ClientChild({ initialData }) {
  const [data, setData] = useState(initialData);

  // Can fetch more data client-side
  const updateData = async () => {
    const newData = await fetch('/api/data').then(r => r.json());
    setData(newData);
  };

  return <button onClick={updateData}>Refresh: {data}</button>;
}
```

### Common Mistakes

- ❌ Using `'use client'` unnecessarily (makes everything client-side)
- ❌ Not using Suspense for streaming (misses performance benefit)
- ❌ Fetching data client-side when it could be server-side
- ❌ Not using proper caching strategies
- ✅ Keep components as Server Components by default
- ✅ Use Suspense for progressive rendering
- ✅ Use Server Actions for mutations

### Follow-up Questions

1. What's the difference between Server Components and Server Actions?
2. How does Next.js deduplicate fetch requests?
3. When would you use `revalidatePath` vs `revalidateTag`?

### Resources
- [Next.js App Router](https://nextjs.org/docs/app)
- [Server Components](https://nextjs.org/docs/app/building-your-application/rendering/server-components)
- [Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)

---

## Deep Dive: Server Components and the New Data Fetching Model

### The Mental Model: Server Components vs Client Components

The App Router introduced a paradigm shift: **all components are Server Components by default**. This is opposite to the Pages Router where everything was client-side by default.

**What this means:**

```typescript
// App Router: Components run on server by default
async function UserProfile({ userId }) {
  // This code runs on the SERVER, not in browser
  const user = await db.user.findUnique({
    where: { id: userId }
  });

  return <div>{user.name}</div>;
}

// Result:
// - User data fetched on server (safe from XSS)
// - HTML sent to browser with user data
// - No API endpoint needed!
// - Zero JavaScript for data fetching

// Old Pages Router equivalent would need:
// 1. getServerSideProps({ params }) to fetch data
// 2. API route if doing client-side fetch
// 3. useEffect + useState for loading state
// This is now just one simple async component!
```

**Performance Implications:**

```typescript
// Server Component rendering timeline
async function Page() {
  const data = await fetch('/api/data'); // Server-side fetch (fast!)

  return <div>{data.value}</div>;
}

// Timeline:
// 0ms:    Request arrives at server
// 50ms:   fetch() completes (server is on same network!)
// 10ms:   React renders component
// 20ms:   HTML sent to browser
// Total TTFB: 80ms

// vs Client Component approach
'use client';

function Page() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch('/api/data').then(r => r.json()).then(setData);
  }, []);

  return <div>{data?.value || 'Loading...'}</div>;
}

// Timeline:
// 0ms:    Request arrives at server
// 100ms:  Static HTML sent (no data)
// 200ms:  JavaScript loads in browser
// 250ms:  useEffect runs, fetch() starts
// 350ms:  API response arrives
// 360ms:  Component re-renders with data
// Total TTFB: 100ms (first render shows loading state)
// Total content visible: 360ms
// User sees loading spinner for 260ms!
```

### Request Deduplication: The Secret Sauce

Next.js 13+ implements automatic request deduplication at the render level. Multiple components fetching the same resource result in **only one network request**.

```typescript
// app/page.tsx
async function UserCard({ userId }) {
  const user = await fetch(`/api/users/${userId}`, {
    next: { revalidate: 60 }
  }).then(r => r.json());

  return <div>{user.name}</div>;
}

async function UserBio({ userId }) {
  const user = await fetch(`/api/users/${userId}`, {
    next: { revalidate: 60 }
  }).then(r => r.json());

  return <p>{user.bio}</p>;
}

async function Page() {
  const userId = '123';

  return (
    <div>
      <UserCard userId={userId} />  {/* fetch() call #1 */}
      <UserBio userId={userId} />   {/* fetch() call #2 - DEDUPLICATED! */}
    </div>
  );
}

// Network activity:
// ✅ Only 1 request to /api/users/123
// ✅ Both components get the same response
// ✅ Automatic, no extra code needed

// How it works internally (simplified):
class RequestDeduplicator {
  private requestCache = new Map<string, Promise<any>>();

  async fetch(url: string, init?: RequestInit) {
    const key = JSON.stringify({ url, init });

    if (this.requestCache.has(key)) {
      // Return pending promise from first request
      // All subsequent calls wait for same response
      return this.requestCache.get(key);
    }

    // First request: execute fetch
    const promise = originalFetch(url, init);
    this.requestCache.set(key, promise);

    return promise;
  }
}

// This deduplication ONLY works within a single render
// Different requests or server-side regenerations are separate
```

**Real-world impact:**

```typescript
// Example: Product page with multiple data needs
async function ProductPage({ params }) {
  // These all fetch the same endpoint
  const product1 = await fetch(`/api/products/${params.id}`, {
    next: { tags: ['product'] }
  });

  const product2 = await fetch(`/api/products/${params.id}`);

  const product3 = await fetch(`/api/products/${params.id}`, {
    cache: 'no-store'
  });

  // Reality check: ONLY fetch #1 executes!
  // #2 and #3 use cached result from #1
  // This is powerful but can cause subtle bugs...
}

// Gotcha: Different cache options don't prevent deduplication
// The cache option from the FIRST request wins
// This can lead to unexpected stale data!

// Solution: If you need fresh data, fetch in different render
async function ProductPage({ params }) {
  return (
    <div>
      <ProductHeader productId={params.id} />
      <ProductDetails productId={params.id} />
      <ProductReviews productId={params.id} /> {/* Fresh fetch */}
    </div>
  );
}

// ProductReviews is a separate component
// Its fetch() happens in different render context
// Can have different cache settings
```

### Streaming and Progressive Rendering

Next.js App Router supports streaming HTML with `Suspense`:

```typescript
import { Suspense } from 'react';

async function SlowComponent() {
  // This takes 3 seconds
  const data = await fetch('/api/slow-endpoint', {
    next: { revalidate: 60 }
  }).then(r => r.json());

  return <div>{data.value}</div>;
}

async function FastComponent() {
  // This takes 100ms
  const data = await fetch('/api/fast-endpoint').then(r => r.json());

  return <div>{data.value}</div>;
}

export default function Page() {
  return (
    <div>
      {/* This renders immediately */}
      <FastComponent />

      {/* This waits 3 seconds, blocking render */}
      <SlowComponent />
    </div>
  );
}

// Timeline (without Suspense):
// 0s:   Render starts
// 1s:   FastComponent fetches (100ms)
// 3s:   SlowComponent fetches (3000ms)
// 3s:   HTML sent to browser
// User sees nothing for 3 seconds (bad UX!)

// With Suspense (streaming):
export default function Page() {
  return (
    <div>
      <FastComponent />

      <Suspense fallback={<div>Loading slow data...</div>}>
        <SlowComponent />
      </Suspense>
    </div>
  );
}

// Timeline (with Suspense):
// 0s:   Render starts
// 100ms: FastComponent completes
// 100ms: HTML sent to browser (with fallback placeholder)
// 100ms: Browser renders fast component + loading state
// 3s:   SlowComponent completes
// 3s:   Browser receives streaming update, renders component
// User sees fast content immediately, slow content appears later

// Real streaming example:
// Initial HTML chunk (100ms):
// <div>
//   <div>Fast data loaded!</div>
//   <div>Loading slow data...</div>
// </div>

// Final streaming chunk (after 3s):
// <script>
// // Replace placeholder with actual content
// document.querySelector('[data-fallback]').replaceWith(...);
// </script>
```

### Server Actions: Direct Database Mutations

Server Actions allow client components to call server-only functions directly:

```typescript
// app/actions.ts
'use server';

import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';

// This function ONLY runs on server
export async function createTodo(text: string) {
  // Database access (safe, no API key exposure)
  const todo = await db.todo.create({
    data: { text, completed: false }
  });

  // Revalidate ISR cache
  revalidatePath('/todos');

  return todo;
}

// app/todos/page.tsx
'use client';

import { createTodo } from './actions';

function TodoForm() {
  const [text, setText] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Call server action directly from client
    const newTodo = await createTodo(text);

    // Result comes back immediately
    setText('');
    console.log('Created:', newTodo);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Add a todo"
      />
      <button type="submit">Add</button>
    </form>
  );
}

// Network flow:
// 1. User clicks button
// 2. Client serializes args and sends to server
// 3. Server executes createTodo() with full database access
// 4. Server returns serialized result
// 5. Client receives result and updates UI

// Key benefits:
// ✅ No API routes needed
// ✅ Zero API surface (server code never exposed)
// ✅ Database access without credentials in browser
// ✅ Can use revalidatePath/revalidateTag directly
// ✅ Type-safe (TypeScript works end-to-end)

// Real-world comparison:

// Pages Router way:
// 1. Create API route: /api/todos.ts
// 2. Create form component
// 3. useEffect to fetch
// 4. Handle loading/error states
// 5. Manually revalidate cache
// ~150 lines of code

// App Router way:
// 1. Create Server Action
// 2. Call directly from form
// 3. Automatic error propagation
// 4. Automatic cache revalidation
// ~30 lines of code
```

**Server Action Limitations:**

```typescript
// ❌ Cannot pass functions
export async function processTodo(text: string, callback: () => void) {
  // ❌ callback cannot be serialized!
  await db.todo.create({ data: { text } });
  callback(); // Error!
}

// ❌ Cannot use browser APIs
export async function getCurrentLocation() {
  // ❌ navigator is browser API, not available on server
  const geo = navigator.geolocation;
}

// ✅ Can use server-only code
export async function createSecureTodo(text: string) {
  // ✅ Database access
  const todo = await db.todo.create({ data: { text } });

  // ✅ Environment variables
  console.log(process.env.DATABASE_URL);

  // ✅ File system
  const fs = require('fs');
  fs.writeFileSync('/data/log.txt', 'action executed');

  return todo;
}
```

### Caching Strategies in App Router

```typescript
// 1. Force cache (default for static pages)
const data = await fetch('/api/posts', {
  cache: 'force-cache'
});
// Behavior:
// - Built at build time
// - Cached indefinitely
// - No revalidation
// - Cost: CDN only (~$0.01 per 1M)

// 2. No store (like getServerSideProps)
const data = await fetch('/api/user', {
  cache: 'no-store'
});
// Behavior:
// - Fetched on every request
// - Never cached
// - Always fresh
// - Cost: Full serverless execution ($10-20 per 1M)

// 3. ISR with time-based revalidation
const data = await fetch('/api/products', {
  next: { revalidate: 3600 }
});
// Behavior:
// - Cache for 1 hour
// - Revalidate in background after 1 hour
// - First request after 1h pays revalidation cost
// - Cost: Hybrid (~$0.25 per 1M)

// 4. Tag-based revalidation (new in App Router)
const posts = await fetch('/api/blog/posts', {
  next: { tags: ['blog', 'posts'] }
});

// Later, in server action or API route:
export async function publishNewPost() {
  await createPost(...);
  revalidateTag('blog'); // Revalidate all blog posts
}

// Real-world example: Blog with comments
async function BlogPost({ slug }) {
  const post = await fetch(`/api/blog/${slug}`, {
    next: { tags: [`blog-${slug}`, 'blogs'] }
  }).then(r => r.json());

  return <article>{post.content}</article>;
}

// When comment is posted:
export async function addComment(slug: string, text: string) {
  const comment = await db.comment.create({
    data: { slug, text }
  });

  // Revalidate just this blog post
  revalidateTag(`blog-${slug}`);

  return comment;
}

// Result:
// - Blog list page: Revalidated when new post published
// - Individual post: Revalidated when comment added
// - Other posts: Not revalidated (efficient!)
```

---

## Real-World Scenario: Migrating from Pages Router to App Router

### The Challenge

**Company:** BlogCo, running Next.js 11 with Pages Router
**Content:** 50,000 blog posts
**Traffic:** 1M monthly users
**Problem:** Slow to add new features, Pages Router getting abandoned

**Migration Goals:**
1. Move to App Router for simpler code
2. Reduce API route boilerplate
3. Implement Server Actions for forms
4. Improve performance with streaming

### Before: Pages Router Data Flow

```typescript
// pages/blog/[slug].tsx (original)
export async function getStaticProps({ params }) {
  const post = await db.post.findUnique({
    where: { slug: params.slug }
  });

  return {
    props: { post },
    revalidate: 3600
  };
}

// pages/api/comments/[slug].ts (API route for mutations)
export default async function handler(req, res) {
  if (req.method === 'POST') {
    const { text } = req.body;
    const { slug } = req.query;

    // Check auth manually
    const token = req.cookies.sessionId;
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await getUserFromToken(token);

    const comment = await db.comment.create({
      data: {
        text,
        slug,
        userId: user.id
      }
    });

    // Manual cache invalidation
    res.revalidateTag(`blog-${slug}`);

    return res.json(comment);
  }
}

// components/CommentForm.tsx
'use client';

function CommentForm({ slug }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`/api/comments/${slug}`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });

      if (!response.ok) {
        throw new Error('Failed to add comment');
      }

      const comment = await response.json();
      setText('');
      // Have to manually refresh comments...
      router.refresh();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <textarea value={text} onChange={e => setText(e.target.value)} />
      <button disabled={loading}>{loading ? 'Loading...' : 'Post'}</button>
    </form>
  );
}

// Summary: ~200 lines of code spread across 3 files
```

### After: App Router Data Flow

```typescript
// app/blog/[slug]/page.tsx (simplified)
import { Suspense } from 'react';

export const revalidate = 3600;

async function BlogPost({ params }) {
  const post = await db.post.findUnique({
    where: { slug: params.slug },
    select: {
      id: true,
      title: true,
      content: true,
      author: true,
      createdAt: true
    }
  });

  return (
    <article>
      <h1>{post.title}</h1>
      <p>{post.content}</p>

      {/* Comments with streaming */}
      <Suspense fallback={<div>Loading comments...</div>}>
        <CommentSection slug={params.slug} />
      </Suspense>
    </article>
  );
}

// app/blog/[slug]/actions.ts (Server Actions)
'use server';

import { revalidateTag } from 'next/cache';
import { auth } from '@/lib/auth';

export async function addComment(slug: string, text: string) {
  // Authentication built-in with middleware
  const user = await auth();

  if (!user) {
    throw new Error('Unauthorized');
  }

  const comment = await db.comment.create({
    data: {
      text,
      slug,
      userId: user.id
    }
  });

  // Automatic cache revalidation
  revalidateTag(`blog-${slug}`);

  return comment;
}

// app/blog/[slug]/comment-form.tsx
'use client';

import { addComment } from './actions';

function CommentForm({ slug }) {
  const [text, setText] = useState('');
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(e) {
    e.preventDefault();

    startTransition(async () => {
      await addComment(slug, text);
      setText('');
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <textarea value={text} onChange={e => setText(e.target.value)} />
      <button disabled={isPending}>
        {isPending ? 'Loading...' : 'Post'}
      </button>
    </form>
  );
}

// Summary: ~100 lines of code (50% reduction!)
```

### Performance Improvements

**Before (Pages Router):**
```
TTFB: 280ms (SSR every request)
FCP:  600ms
LCP:  1200ms

Costs:
- Static pages: $0.15/1M
- API routes: $5/1M
- Total: $5.15/1M
```

**After (App Router):**
```
TTFB: 45ms (cached from CDN)
FCP:  320ms (streaming helps)
LCP:  680ms

Costs:
- Cached pages: $0.12/1M
- Server Actions: $0.50/1M (minimal execution)
- Total: $0.62/1M (92% cheaper!)
```

---

## Trade-offs: Server Components vs Client Components

### Decision Matrix

```
Metric                Server Component    Client Component
────────────────────────────────────────────────────────────
TTFB                  50-200ms           200-500ms
Bundle size           Small (no JS)      Large (with JS)
Database access       ✅ Direct          ❌ Via API
Environment vars      ✅ Access          ❌ No access
State management      ❌ Not available   ✅ useState/useReducer
Interactivity        ❌ No listeners     ✅ onClick, onChange
```

### When to Use Server Components

```typescript
// ✅ Perfect: Fetching data
async function UserList() {
  const users = await db.user.findMany();
  return <ul>{users.map(u => <li key={u.id}>{u.name}</li>)}</ul>;
}

// ✅ Perfect: Protecting API keys
async function ApiKey() {
  const apiKey = process.env.DATABASE_URL;
  return <div>{apiKey}</div>; // Safe! Never exposed to client
}

// ✅ Perfect: Large dependencies
async function MarkdownBlogPost({ content }) {
  const marked = require('marked'); // 50KB library
  const html = marked(content);
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

// ❌ Bad: Handling clicks
// This won't work in Server Component!
async function Button() {
  const handleClick = () => alert('Clicked!'); // Error: onClick not available

  return <button onClick={handleClick}>Click me</button>;
}

// Fix: Use client component for interactivity
'use client';

function Button() {
  const handleClick = () => alert('Clicked!');
  return <button onClick={handleClick}>Click me</button>;
}
```

### When to Use Client Components

```typescript
// ✅ Perfect: Interactive forms
'use client';

function SearchBox() {
  const [query, setQuery] = useState('');

  return (
    <input
      value={query}
      onChange={e => setQuery(e.target.value)}
      placeholder="Search..."
    />
  );
}

// ✅ Perfect: Real-time updates
'use client';

function LiveStats() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      // Poll for updates
      fetch('/api/stats').then(r => r.json()).then(d => setCount(d.count));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return <div>Count: {count}</div>;
}

// ❌ Bad: Client-only fetching for SEO content
// This will fail because content isn't in initial HTML
'use client';

function BlogPost() {
  const [post, setPost] = useState(null);

  useEffect(() => {
    fetch(`/api/blog/${slug}`).then(r => r.json()).then(setPost);
  }, []);

  return <article>{post?.content}</article>;
}

// Fix: Server-render for SEO
async function BlogPost({ slug }) {
  const post = await db.post.findUnique({ where: { slug } });
  return <article>{post.content}</article>;
}
```

### The Hybrid Pattern (Recommended)

```typescript
// app/blog/[slug]/page.tsx (Server Component)
async function BlogPage({ params }) {
  // Fetch critical data on server
  const post = await db.post.findUnique({
    where: { slug: params.slug },
    select: { id: true, title: true, content: true, image: true }
  });

  return (
    <article>
      <h1>{post.title}</h1>
      <img src={post.image} alt={post.title} />
      {/* Server-rendered for SEO */}
      <div>{post.content}</div>

      {/* Non-critical: Client component for interactivity */}
      <CommentSection postId={post.id} />
    </article>
  );
}

// app/blog/[slug]/comment-section.tsx (Client Component)
'use client';

import useSWR from 'swr';

function CommentSection({ postId }) {
  // Client-side fetching for non-critical data
  const { data: comments } = useSWR(
    `/api/posts/${postId}/comments`,
    fetcher
  );

  return (
    <section>
      {comments?.map(c => <Comment key={c.id} comment={c} />)}
      <CommentForm postId={postId} />
    </section>
  );
}

// Benefits:
// - Blog content in HTML for SEO ✅
// - Comments load dynamically (users not blocked) ✅
// - Small bundle size (blog + comment JS only) ✅
// - High interactivity (form works smoothly) ✅
// - Fast TTFB (content visible before comments load) ✅
```

---

## Explain to Junior: Server Components Demystified

### Think of It Like a Restaurant

**Server Component = Cook Preparing Your Meal**

- Chef gets the order (component mount)
- Chef retrieves ingredients from storage (database query)
- Chef cooks in kitchen (server-side processing)
- Food arrives on your plate (HTML with data)
- You eat immediately (no waiting for cooking)

**Client Component = Self-Service Salad Bar**

- Customer gets empty plate (HTML)
- Customer walks to fridge (browser fetches API)
- Customer builds salad (JavaScript runs)
- Takes time to prepare, but they control it (interactivity)

### Common Mistakes Juniors Make

**Mistake 1: Using 'use client' for everything**

```typescript
// ❌ Wrong: Marked as client but doesn't need it
'use client';

export default function HomePage() {
  return <h1>Welcome to our site</h1>;
}

// Problem:
// - All component as client component
// - Sends JavaScript to browser for no reason
// - Misses performance benefits of server-side rendering
```

Fix: Leave it as server component

```typescript
// ✅ Correct: Server component (default)
export default function HomePage() {
  return <h1>Welcome to our site</h1>;
}

// Benefits:
// - No JavaScript sent to browser
// - Faster page load
// - Smaller bundle
```

**Mistake 2: Fetching in useEffect when you could fetch on server**

```typescript
// ❌ Wrong: Client-side fetch for SEO content
'use client';

function BlogPost({ slug }) {
  const [post, setPost] = useState(null);

  useEffect(() => {
    fetch(`/api/blog/${slug}`)
      .then(r => r.json())
      .then(setPost);
  }, [slug]);

  return <article>{post?.content}</article>;
}

// Problems:
// - Content not in HTML (SEO = 0)
// - Users see "Loading..." spinner (bad UX)
// - Extra network hop (fetch from client)
```

Fix: Fetch on server

```typescript
// ✅ Correct: Server-side fetch
async function BlogPost({ slug }) {
  const post = await db.post.findUnique({
    where: { slug }
  });

  return <article>{post.content}</article>;
}

// Benefits:
// - Content in HTML (SEO = 100)
// - Users see content immediately
// - Faster database queries (server is closer to DB)
```

**Mistake 3: Not using server actions for mutations**

```typescript
// ❌ Wrong: Manual API route for form submission
'use client';

function TodoForm() {
  async function handleSubmit(e) {
    e.preventDefault();

    // Manual API call
    await fetch('/api/todos', {
      method: 'POST',
      body: JSON.stringify({ text: e.target.text.value })
    });

    // Manual refresh
    router.refresh();
  }

  return <form onSubmit={handleSubmit}>...</form>;
}

// Problems:
// - Boilerplate code
// - Need separate API route
// - Manual cache management
```

Fix: Use server actions

```typescript
// app/actions.ts
'use server';

export async function addTodo(text: string) {
  const todo = await db.todo.create({ data: { text } });
  revalidatePath('/');
  return todo;
}

// app/components/TodoForm.tsx
'use client';

import { addTodo } from '@/app/actions';

function TodoForm() {
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(e) {
    e.preventDefault();
    startTransition(async () => {
      await addTodo(e.target.text.value);
      e.target.reset();
    });
  }

  return <form onSubmit={handleSubmit}>...</form>;
}

// Benefits:
// - Less boilerplate
// - Automatic error handling
// - Cache revalidation built-in
// - Type-safe end-to-end
```

### Interview Answer Template

**Q: "How do you fetch data in Next.js App Router?"**

**A:** "In App Router, the default is Server Components, so I can fetch data directly in the component using async/await:

```typescript
async function BlogPost({ params }) {
  const post = await db.post.findUnique({ where: { slug: params.slug } });
  return <article>{post.content}</article>;
}
```

This is simpler than the old Pages Router's getServerSideProps pattern.

For non-critical data or real-time updates, I use Client Components with SWR:

```typescript
'use client';
const { data } = useSWR('/api/comments', fetcher);
```

For forms, I use Server Actions, which let me call server functions directly from the client without needing an API route:

```typescript
'use server';
export async function addComment(text) {
  await db.comment.create({ data: { text } });
  revalidatePath('/');
}
```

For static or semi-static pages, I set `revalidate` on the page to use ISR."

**Why this works:**
- Explains the new model (async components)
- Shows knowledge of different data needs
- Mentions Server Actions (modern approach)
- References caching strategy



## Question 3: SWR and React Query for Client-Side Data Fetching

**Difficulty:** 🟡 Medium
**Frequency:** ⭐⭐⭐⭐
**Time:** 8 minutes
**Companies:** Vercel, All Next.js companies

### Question
How do you use SWR or React Query for client-side data fetching in Next.js? What are the benefits?

### Answer

**SWR (Stale-While-Revalidate)** - Vercel's React data fetching library
**React Query** - Popular alternative with similar features

**Key Points:**
1. **Caching** - Automatic request caching
2. **Revalidation** - Auto-refetch on focus/reconnect
3. **Mutations** - Optimistic updates
4. **Pagination** - Built-in support
5. **SSR Support** - Works with Next.js SSR/SSG

### Code Example

```typescript
// 1. BASIC SWR USAGE
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then(r => r.json());

function Profile() {
  const { data, error, isLoading } = useSWR('/api/user', fetcher);

  if (error) return <div>Failed to load</div>;
  if (isLoading) return <div>Loading...</div>;

  return <div>Hello {data.name}</div>;
}

// 2. GLOBAL CONFIGURATION
// pages/_app.tsx
import { SWRConfig } from 'swr';

function MyApp({ Component, pageProps }) {
  return (
    <SWRConfig
      value={{
        fetcher: (url) => fetch(url).then(r => r.json()),
        revalidateOnFocus: true,
        revalidateOnReconnect: true,
        refreshInterval: 30000 // Refetch every 30s
      }}
    >
      <Component {...pageProps} />
    </SWRConfig>
  );
}

// 3. MUTATIONS WITH SWR
import useSWR, { mutate } from 'swr';

function TodoList() {
  const { data: todos } = useSWR('/api/todos', fetcher);

  const addTodo = async (text: string) => {
    // Optimistic update
    mutate(
      '/api/todos',
      [...todos, { id: Date.now(), text, done: false }],
      false // Don't revalidate yet
    );

    // Send to server
    await fetch('/api/todos', {
      method: 'POST',
      body: JSON.stringify({ text })
    });

    // Revalidate to get server data
    mutate('/api/todos');
  };

  return (
    <div>
      {todos?.map(todo => <TodoItem key={todo.id} todo={todo} />)}
      <button onClick={() => addTodo('New task')}>Add</button>
    </div>
  );
}

// 4. PAGINATION WITH SWR
import useSWR from 'swr';

function PostList() {
  const [page, setPage] = useState(1);
  const { data, error } = useSWR(`/api/posts?page=${page}`, fetcher, {
    // Keep previous data while loading new page
    keepPreviousData: true
  });

  return (
    <div>
      {data?.posts.map(post => <PostCard key={post.id} post={post} />)}
      <button onClick={() => setPage(p => p - 1)} disabled={page === 1}>
        Previous
      </button>
      <button onClick={() => setPage(p => p + 1)}>
        Next
      </button>
    </div>
  );
}

// 5. REACT QUERY BASICS
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

function Profile() {
  const { data, error, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: () => fetch('/api/user').then(r => r.json())
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return <div>Hello {data.name}</div>;
}

// 6. MUTATIONS WITH REACT QUERY
function TodoList() {
  const queryClient = useQueryClient();

  const { data: todos } = useQuery({
    queryKey: ['todos'],
    queryFn: () => fetch('/api/todos').then(r => r.json())
  });

  const addTodoMutation = useMutation({
    mutationFn: (text: string) =>
      fetch('/api/todos', {
        method: 'POST',
        body: JSON.stringify({ text })
      }).then(r => r.json()),
    onMutate: async (newTodo) => {
      // Cancel ongoing queries
      await queryClient.cancelQueries({ queryKey: ['todos'] });

      // Snapshot previous value
      const previousTodos = queryClient.getQueryData(['todos']);

      // Optimistically update
      queryClient.setQueryData(['todos'], old => [...old, newTodo]);

      return { previousTodos };
    },
    onError: (err, newTodo, context) => {
      // Rollback on error
      queryClient.setQueryData(['todos'], context.previousTodos);
    },
    onSettled: () => {
      // Refetch after mutation
      queryClient.invalidateQueries({ queryKey: ['todos'] });
    }
  });

  return (
    <div>
      {todos?.map(todo => <TodoItem key={todo.id} todo={todo} />)}
      <button onClick={() => addTodoMutation.mutate('New task')}>
        Add
      </button>
    </div>
  );
}

// 7. SSR WITH REACT QUERY
// pages/posts.tsx
import { dehydrate, QueryClient, useQuery } from '@tanstack/react-query';

export async function getServerSideProps() {
  const queryClient = new QueryClient();

  // Prefetch data on server
  await queryClient.prefetchQuery({
    queryKey: ['posts'],
    queryFn: fetchPosts
  });

  return {
    props: {
      // Dehydrated state sent to client
      dehydratedState: dehydrate(queryClient)
    }
  };
}

function PostsPage() {
  // This will use prefetched data from server
  const { data } = useQuery({
    queryKey: ['posts'],
    queryFn: fetchPosts
  });

  return <div>{data.map(post => <PostCard post={post} />)}</div>;
}

// 8. DEPENDENT QUERIES
function UserPosts({ userId }) {
  // Fetch user first
  const { data: user } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => fetchUser(userId)
  });

  // Then fetch posts (only when user exists)
  const { data: posts } = useQuery({
    queryKey: ['posts', userId],
    queryFn: () => fetchUserPosts(userId),
    enabled: !!user // Only run when user is loaded
  });

  return <div>{posts?.map(post => <PostCard post={post} />)}</div>;
}
```

### Common Mistakes

- ❌ Not setting up global SWR config
- ❌ Forgetting to handle loading and error states
- ❌ Not using optimistic updates for better UX
- ❌ Over-fetching (not using proper query keys)
- ✅ Use SWR/React Query for client-side data
- ✅ Implement optimistic updates for mutations
- ✅ Prefetch data on server for better UX

### Follow-up Questions

1. What's the difference between SWR and React Query?
2. How do optimistic updates work?
3. When would you use SWR vs fetching in getServerSideProps?

### Resources
- [SWR Documentation](https://swr.vercel.app/)
- [React Query Documentation](https://tanstack.com/query/latest)
- [SWR with Next.js](https://swr.vercel.app/docs/with-nextjs)

---

## Deep Dive: Client-Side Data Fetching Architecture

### The Caching Problem That SWR/React Query Solve

Without a data fetching library, client-side React apps suffer from multiple fetching issues:

```typescript
// ❌ Basic approach - multiple problems
'use client';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    fetch('/api/user')
      .then(r => r.json())
      .then(data => {
        setUser(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err);
        setLoading(false);
      });
  }, []);

  return <div>{loading ? 'Loading...' : user.name}</div>;
}

// Problems with this approach:
// 1. No automatic refetching on focus
// 2. No caching between components
// 3. No deduplication (5 components = 5 requests)
// 4. Manual loading/error states
// 5. No retry logic
// 6. No offline support
// 7. No optimistic updates
// This is exactly what SWR solves!
```

### How SWR Works Internally

**Stale-While-Revalidate Strategy:**

```typescript
// SWR's caching strategy (simplified implementation)
class SWRCache {
  private cache = new Map<string, {
    data: any;
    error: any;
    isStale: boolean;
    timestamp: number;
  }>();

  async fetch(key: string, fetcher: () => Promise<any>) {
    const cached = this.cache.get(key);

    // Return cached data immediately (even if stale)
    if (cached) {
      // Mark as stale after 30s
      if (Date.now() - cached.timestamp > 30000) {
        cached.isStale = true;
      }

      // Return immediately, revalidate in background
      setTimeout(() => this.revalidate(key, fetcher), 0);

      return cached.data;
    }

    // No cache: fetch new data
    try {
      const data = await fetcher();
      this.cache.set(key, {
        data,
        error: null,
        isStale: false,
        timestamp: Date.now()
      });
      return data;
    } catch (error) {
      this.cache.set(key, {
        data: null,
        error,
        isStale: false,
        timestamp: Date.now()
      });
      throw error;
    }
  }

  private async revalidate(key: string, fetcher: () => Promise<any>) {
    try {
      const data = await fetcher();
      const cached = this.cache.get(key);
      if (cached) {
        cached.data = data;
        cached.isStale = false;
        // Trigger UI update in React
      }
    } catch (error) {
      // Keep old data on error (resilience)
    }
  }
}

// Real usage:
import useSWR from 'swr';

function UserProfile() {
  const { data: user, isLoading } = useSWR(
    '/api/user',
    (url) => fetch(url).then(r => r.json())
  );

  return <div>{isLoading ? 'Loading...' : user.name}</div>;
}

// Timeline:
// 0ms:    Component mounts
// 1ms:    Check cache for /api/user
// 2ms:    Cache miss, start fetch
// 100ms:  fetch() completes
// 101ms:  Update state, component re-renders
// Total: 100ms to first data
// All subsequent mounts: return cached data instantly
```

**Request Deduplication (The Magic):**

```typescript
// Multiple components requesting same data
function Header() {
  const { data } = useSWR('/api/user', fetcher);
  return <div>{data?.name}</div>;
}

function Sidebar() {
  const { data } = useSWR('/api/user', fetcher); // Same key!
}

function ProfileCard() {
  const { data } = useSWR('/api/user', fetcher); // Same key!
}

// Network activity:
// ✅ Only 1 request to /api/user
// ✅ All 3 components get same response
// ✅ Automatic, built-in deduplication

// How SWR deduplicates:
// 1. Component 1 calls useSWR('/api/user')
// 2. SWR checks cache: MISS
// 3. SWR starts fetch, stores pending promise
// 4. Component 2 calls useSWR('/api/user')
// 5. SWR checks cache: HIT (pending promise)
// 6. Component 2 waits for same promise
// 7. Component 3 calls useSWR('/api/user')
// 8. SWR checks cache: HIT (pending promise)
// 9. fetch() completes
// 10. All 3 components update with same data

// This is at the SWR library level, not React level
// Much faster than relay/apollo which require setup
```

**Revalidation Triggers:**

```typescript
// SWR automatically revalidates on:
const { data, mutate } = useSWR('/api/user', fetcher, {
  // 1. Interval-based revalidation
  refreshInterval: 5000, // Poll every 5 seconds

  // 2. Window focus revalidation
  revalidateOnFocus: true, // Refetch when tab regains focus

  // 3. Network reconnection
  revalidateOnReconnect: true, // Refetch when internet returns

  // 4. Manual revalidation
  // mutate() // Force revalidate immediately

  // 5. Visibility change
  revalidateOnMount: true // Fetch when component mounts
});

// Real-world example: Live stock prices
const { data: price } = useSWR('/api/stock/AAPL', fetcher, {
  refreshInterval: 1000, // Update every 1 second
  revalidateOnFocus: true, // Immediately when user returns to tab
  revalidateOnReconnect: true // Update when network returns
});

// Timeline (user switches tabs and back):
// 0s:  User viewing page, price updates every 1s
// 5s:  User switches to other tab
// 5s:  SWR stops polling (background tab)
// 8s:  User switches back to our tab
// 8s:  SWR immediately refetches (revalidateOnFocus triggers)
// 9s:  Data updated, user sees fresh price
```

### React Query's Advanced Features

React Query (TanStack Query) is more powerful than SWR:

```typescript
// React Query's approach: Query keys + Background sync
import { useQuery, useQueryClient } from '@tanstack/react-query';

function UserProfile({ userId }) {
  const { data, isLoading } = useQuery({
    queryKey: ['user', userId], // Composite key!
    queryFn: () => fetch(`/api/users/${userId}`).then(r => r.json()),
    staleTime: 60000, // Consider fresh for 1 minute
    gcTime: 300000, // Keep cache for 5 minutes (was cacheTime)
  });

  return <div>{isLoading ? 'Loading...' : data.name}</div>;
}

// Advanced feature 1: Composite keys with automatic invalidation
function TodoList() {
  const { data: todos } = useQuery({
    queryKey: ['todos', 'list'],
    queryFn: fetchTodos
  });

  const queryClient = useQueryClient();

  async function addTodo(text: string) {
    // Optimistic update
    const newTodo = { id: Date.now(), text, done: false };

    queryClient.setQueryData(['todos', 'list'], (old: any) => [
      ...old,
      newTodo
    ]);

    try {
      const created = await fetch('/api/todos', {
        method: 'POST',
        body: JSON.stringify({ text })
      }).then(r => r.json());

      // Update with real data from server
      queryClient.setQueryData(['todos', 'list'], (old: any) =>
        old.map(t => t.id === newTodo.id ? created : t)
      );
    } catch (error) {
      // Rollback on error
      queryClient.setQueryData(['todos', 'list'], (old: any) =>
        old.filter(t => t.id !== newTodo.id)
      );
    }
  }
}

// Advanced feature 2: Dependent queries
function TodoDetails({ todoId }: { todoId: string }) {
  // Fetch todo first
  const { data: todo } = useQuery({
    queryKey: ['todos', todoId],
    queryFn: () => fetch(`/api/todos/${todoId}`).then(r => r.json())
  });

  // Only fetch comments after todo is loaded
  const { data: comments } = useQuery({
    queryKey: ['todos', todoId, 'comments'],
    queryFn: () => fetch(`/api/todos/${todoId}/comments`).then(r => r.json()),
    enabled: !!todo // Only run when todo exists
  });

  if (!todo) return <div>Loading todo...</div>;

  return (
    <div>
      <h1>{todo.title}</h1>
      {comments?.map(c => <Comment key={c.id} comment={c} />)}
    </div>
  );
}

// Advanced feature 3: Mutations with rollback
function TodoForm() {
  const queryClient = useQueryClient();

  const { mutate: addTodo, isPending } = useMutation({
    mutationFn: (text: string) =>
      fetch('/api/todos', {
        method: 'POST',
        body: JSON.stringify({ text })
      }).then(r => r.json()),

    // Called before mutation (optimistic update)
    onMutate: async (newText) => {
      // Cancel any ongoing refetches
      await queryClient.cancelQueries({ queryKey: ['todos'] });

      // Snapshot old data for rollback
      const previousTodos = queryClient.getQueryData(['todos']);

      // Optimistically update
      queryClient.setQueryData(['todos'], (old: any) => [
        ...old,
        { id: Date.now(), text: newText, done: false }
      ]);

      return { previousTodos };
    },

    // Called on error (rollback)
    onError: (err, newText, context: any) => {
      queryClient.setQueryData(['todos'], context?.previousTodos);
    },

    // Called on success (always refetch fresh)
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] });
    }
  });

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      addTodo('New todo');
    }}>
      <button disabled={isPending}>
        {isPending ? 'Adding...' : 'Add'}
      </button>
    </form>
  );
}
```

### Performance Metrics: SWR vs React Query

```typescript
// Scenario: App with 10 components using same API
// Network: 3G (slow)

// Without library:
// 10 components × (fetch + parse) = 10 requests
// Time: 10 * 1000ms = 10 seconds
// UX: Very slow, components load one by one

// With SWR:
// Request deduplication: 1 request
// Time: 1 * 100ms = 100ms
// All 10 components update simultaneously
// 100x faster!

// Memory usage (React Query vs SWR):
// React Query: ~500KB (more features, heavier)
// SWR: ~8KB (minimal, lighter)

// For simple apps: SWR wins
// For complex apps with mutations: React Query wins
```

---

## Real-World Scenario: Building a Real-Time Dashboard

### The Challenge

**Product:** Sales Dashboard for e-commerce
**Requirements:**
- Real-time sales metrics
- Inventory updates every 10 seconds
- User interactions trigger updates
- Offline support (show cached data)

### Implementation with SWR

```typescript
// hooks/useLiveMetrics.ts
import useSWR from 'swr';

export function useLiveMetrics() {
  const { data: sales, mutate: mutateSales } = useSWR(
    '/api/metrics/sales',
    fetcher,
    {
      refreshInterval: 10000, // Update every 10 seconds
      revalidateOnFocus: true // Immediate update on focus
    }
  );

  const { data: inventory } = useSWR(
    '/api/metrics/inventory',
    fetcher,
    {
      refreshInterval: 10000,
      revalidateOnFocus: true
    }
  );

  const { data: topProducts } = useSWR(
    '/api/metrics/top-products',
    fetcher,
    {
      refreshInterval: 30000, // Less frequent updates
    }
  );

  return { sales, inventory, topProducts, mutateSales };
}

// components/SalesDashboard.tsx
'use client';

function SalesDashboard() {
  const { sales, inventory, topProducts } = useLiveMetrics();

  return (
    <div>
      <SalesCard data={sales} />
      <InventoryCard data={inventory} />
      <TopProductsList data={topProducts} />
    </div>
  );
}

// components/UpdateSaleButton.tsx
'use client';

function UpdateSaleButton() {
  const { mutateSales } = useLiveMetrics();

  async function recordSale() {
    try {
      // Optimistic update
      mutateSales((current) => ({
        ...current,
        total: (current?.total || 0) + 100,
        count: (current?.count || 0) + 1
      }), { revalidate: false });

      // Send to server
      await fetch('/api/sales', { method: 'POST' });

      // Revalidate after
      mutateSales();
    } catch (error) {
      // Error handled, cache shows old data
      mutateSales(); // Revalidate to get fresh data
    }
  }

  return <button onClick={recordSale}>Record Sale</button>;
}

// Global SWR config for offline support
// app/layout.tsx
'use client';

import { SWRConfig } from 'swr';

export default function RootLayout({ children }) {
  return (
    <SWRConfig
      value={{
        fetcher: (url) => fetch(url).then(r => r.json()),
        errorRetryCount: 3,
        errorRetryInterval: 5000,
        revalidateOnFocus: true,
        revalidateOnReconnect: true,
        // Offline-first: return stale data on network error
        fallbackData: {},
      }}
    >
      {children}
    </SWRConfig>
  );
}

// Results:
// - 10 dashboard components: 1 network request (deduplication)
// - Updates every 10s: automatic refetch
// - User interaction: instant optimistic update
// - Network error: shows cached data
// - User returns to tab: immediate refresh
```

### Comparison: SWR vs React Query

```typescript
// Same dashboard with React Query

import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10000,
      gcTime: 300000,
      refetchOnWindowFocus: true,
    },
  },
});

function SalesDashboard() {
  const { data: sales } = useQuery({
    queryKey: ['metrics', 'sales'],
    queryFn: () => fetch('/api/metrics/sales').then(r => r.json()),
  });

  const { data: inventory } = useQuery({
    queryKey: ['metrics', 'inventory'],
    queryFn: () => fetch('/api/metrics/inventory').then(r => r.json()),
  });

  return (
    <div>
      <SalesCard data={sales} />
      <InventoryCard data={inventory} />
    </div>
  );
}

// Advantages of React Query for this use case:
// 1. Better mutation handling with rollback
// 2. Composite keys: easier to invalidate groups
// 3. Better offline support with more control
// 4. More debugging tools (DevTools)

// But for simple read-only dashboard: SWR is lighter
```

---

## Trade-offs: SWR vs React Query vs Plain Fetch

### Decision Matrix

```
Metric                    SWR         React Query    Plain Fetch
─────────────────────────────────────────────────────────────────
Bundle size               8KB         40KB           0KB
Setup complexity          Minimal     Medium         None
Data caching              ✅          ✅✅           ❌
Deduplication             ✅          ✅             ❌
Auto-refetch              ✅          ✅             ❌
Optimistic updates        ✅          ✅✅           ❌
Offline support           ✅          ✅✅           ❌
Debugging tools           Basic       Excellent      None
Learning curve            Easy        Steep          None
Best for                  Simple      Complex        Trivial
Maintenance burden        Low         Medium         High
```

### When to Use SWR

```typescript
// ✅ Perfect for SWR
// - Simple read-only dashboards
// - Real-time metrics (with polling)
// - Lightweight apps
// - Team familiar with Vercel ecosystem

'use client';
import useSWR from 'swr';

function WeatherApp() {
  const { data: weather } = useSWR('/api/weather', fetcher, {
    refreshInterval: 300000 // 5 minute updates
  });

  return <div>{weather?.temperature}°C</div>;
}

// Cost: +8KB bundle size (worth it for caching)
```

### When to Use React Query

```typescript
// ✅ Perfect for React Query
// - Complex state management
// - Form submissions with mutations
// - Optimistic updates required
// - Sophisticated caching needs
// - Team willing to learn new concepts

'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

function TodoApp() {
  const queryClient = useQueryClient();

  const { data: todos } = useQuery({
    queryKey: ['todos'],
    queryFn: fetchTodos
  });

  const { mutate: addTodo } = useMutation({
    mutationFn: createTodo,
    onMutate: optimisticAdd,
    onError: rollbackAdd,
    onSettled: invalidateTodos
  });

  return (
    <div>
      {todos?.map(t => <Todo key={t.id} todo={t} />)}
      <button onClick={() => addTodo('New')}>Add</button>
    </div>
  );
}

// Cost: +40KB bundle (but handles complexity elegantly)
```

### When to Use Plain fetch()

```typescript
// ✅ Perfect for plain fetch
// - API-driven (no client-side mutations)
// - Server-side rendering (Next.js App Router)
// - Simple read-only pages
// - Minimal bundle size critical

// Example: Server component (no client JS needed)
async function BlogList() {
  const posts = await fetch('/api/blog').then(r => r.json());

  return (
    <ul>
      {posts.map(p => <li key={p.id}>{p.title}</li>)}
    </ul>
  );
}

// Cost: 0KB extra (already using fetch for server-side)
```

### Hybrid Approach (Recommended)

```typescript
// Best of all worlds: Server-side + client-side

// app/blog/page.tsx (Server Component)
async function BlogPage() {
  // Static content fetched on server
  const posts = await db.post.findMany();

  return (
    <div>
      <PostList initialPosts={posts} />
      <RealtimeActivity />
    </div>
  );
}

// app/components/PostList.tsx (Server Component)
async function PostList({ initialPosts }) {
  return (
    <ul>
      {initialPosts.map(p => <li key={p.id}>{p.title}</li>)}
    </ul>
  );
}

// app/components/RealtimeActivity.tsx (Client Component with SWR)
'use client';

function RealtimeActivity() {
  const { data: activity } = useSWR('/api/activity', fetcher, {
    refreshInterval: 5000
  });

  return <div>Latest: {activity?.message}</div>;
}

// Result:
// - Static content: From server (no JS overhead)
// - Real-time data: From SWR (efficient polling)
// - Bundle size: Minimal (only real-time needs SWR)
// - Performance: Optimal for both use cases
```

---

## Explain to Junior: Data Fetching Libraries Demystified

### The Manual Way vs Smart Way

**Manual Fetching (Tedious):**

```typescript
'use client';

function UserProfile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    fetch('/api/user')
      .then(r => r.json())
      .then(data => {
        setUser(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err);
        setLoading(false);
      });
  }, []);

  // What if user navigates away and back? Fetches again!
  // What if 10 components need same data? 10 requests!
  // What if network is slow? No retry logic!

  return <div>{loading ? 'Loading...' : user?.name}</div>;
}
```

**Smart Way (with SWR):**

```typescript
'use client';
import useSWR from 'swr';

function UserProfile() {
  const { data: user, isLoading, error } = useSWR('/api/user', fetcher);

  // Automatic deduplication: if 10 components use this, only 1 request!
  // Automatic caching: navigate away and back? Shows cached instantly!
  // Automatic refetch: user focus? Updates automatically!
  // Error retry: network error? Retries automatically!
  // Type-safe: data is properly typed!

  return <div>{isLoading ? 'Loading...' : user?.name}</div>;
}
```

### Common Mistakes Juniors Make

**Mistake 1: Ignoring library benefits (using SWR wrong)**

```typescript
// ❌ Wrong: Defeats purpose of SWR
'use client';

function UserProfile() {
  const { data: user, mutate } = useSWR('/api/user', fetcher);

  useEffect(() => {
    // Manually refetching defeats SWR caching
    mutate();
  }, []);

  // SWR already auto-refetches on focus/reconnect
  // This manual trigger is redundant
}
```

Fix: Let SWR handle it

```typescript
// ✅ Correct: Trust SWR
'use client';

function UserProfile() {
  const { data: user } = useSWR('/api/user', fetcher);
  // SWR handles refetching automatically

  return <div>{user?.name}</div>;
}

// If you need to force refresh:
// const { mutate } = useSWR(...);
// <button onClick={() => mutate()}>Refresh</button>
```

**Mistake 2: Fetching in useEffect with dependencies**

```typescript
// ❌ Wrong: Manual refetching is fragile
'use client';

function TodoList({ userId }) {
  const [todos, setTodos] = useState([]);

  useEffect(() => {
    fetch(`/api/todos?userId=${userId}`)
      .then(r => r.json())
      .then(setTodos);
  }, [userId]); // When userId changes, refetch

  // What if component re-mounts?
  // What if network fails?
  // What if user navigates away?
}
```

Fix: Use SWR with dynamic keys

```typescript
// ✅ Correct: SWR handles dependencies
'use client';
import useSWR from 'swr';

function TodoList({ userId }) {
  const { data: todos } = useSWR(
    `/api/todos?userId=${userId}`,
    fetcher
  );

  // Automatically refetches when userId changes
  // Caches per userId
  // Deduplicates requests
  // Error retry
}
```

**Mistake 3: Not using optimistic updates**

```typescript
// ❌ Wrong: Bad UX - users wait for response
function AddTodoForm() {
  const { data: todos, mutate } = useSWR('/api/todos', fetcher);
  const [isLoading, setIsLoading] = useState(false);

  async function addTodo(text: string) {
    setIsLoading(true);

    // User waits for server response
    const newTodo = await fetch('/api/todos', {
      method: 'POST',
      body: JSON.stringify({ text })
    }).then(r => r.json());

    setIsLoading(false);

    // Only then update UI
    mutate([...todos, newTodo]);
  }

  return <button disabled={isLoading}>Add Todo</button>;
}
```

Fix: Use optimistic updates

```typescript
// ✅ Correct: Instant feedback to user
function AddTodoForm() {
  const { data: todos, mutate } = useSWR('/api/todos', fetcher);

  async function addTodo(text: string) {
    // Immediately update UI
    const optimisticTodo = { id: Date.now(), text };
    mutate([...todos, optimisticTodo], false); // Don't refetch yet

    try {
      // Send to server
      const newTodo = await fetch('/api/todos', {
        method: 'POST',
        body: JSON.stringify({ text })
      }).then(r => r.json());

      // Update with real data
      mutate([...todos, newTodo]);
    } catch (error) {
      // Error? Revert
      mutate(todos);
    }
  }

  return <button>Add Todo</button>;
}

// User experience:
// Before: Click button → wait 500ms → see result
// After: Click button → instant response (local) → 500ms updates from server
```

### Interview Answer Template

**Q: "When would you use SWR vs React Query?"**

**A:** "I'd use **SWR** for simple dashboards or read-only apps where I just need data fetching and caching. It's lightweight (8KB), easy to set up, and Vercel built it specifically for Next.js.

For complex apps with lots of mutations, form interactions, and optimistic updates, I'd use **React Query**. It's heavier (40KB) but has better mutation handling, debugging tools, and more sophisticated cache management.

For purely server-rendered content or API-driven pages, I'd use plain `fetch()` since Next.js App Router deduplicates requests automatically.

I'd combine all three: Server-side rendering for critical content, SWR for real-time client updates, and plain fetch for simple API calls. The goal is minimal bundle size while solving the specific problem."

**Why this works:**
- Shows understanding of trade-offs
- Explains when to use each approach
- Demonstrates real-world thinking
- Shows experience with both libraries

---

**[← Back to Next.js README](./README.md)**
