const http = require('http');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const app = require('../app');
const { initSocket } = require('../socket');

const TEST_PORT = 5088;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

const runProductionDeploymentVerification = async () => {
  console.log('===========================================================');
  console.log(' SafeRoute Production Deployment & Login Verification Suite');
  console.log('===========================================================\n');

  let passedTests = 0;
  let totalTests = 0;

  const assert = (condition, testName) => {
    totalTests++;
    if (condition) {
      console.log(`✓ PASS: ${testName}`);
      passedTests++;
    } else {
      console.error(`✗ FAIL: ${testName}`);
    }
  };

  // 1. Verify getApiBaseUrl logic under simulated environments
  console.log('--- TEST 1: URL RESOLUTION SIMULATION ---');

  const simulateGetApiBaseUrl = ({ hostname, viteApiBaseUrl, isProd }) => {
    const isBrowser = true;
    const isLocalhost =
      hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';

    if (isBrowser && !isLocalhost) {
      const configuredUrl = viteApiBaseUrl;
      if (
        configuredUrl &&
        !configuredUrl.includes('localhost') &&
        !configuredUrl.includes('127.0.0.1')
      ) {
        return configuredUrl;
      }
      return '/api';
    }

    if (isProd) {
      const configuredUrl = viteApiBaseUrl;
      if (
        configuredUrl &&
        !configuredUrl.includes('localhost') &&
        !configuredUrl.includes('127.0.0.1')
      ) {
        return configuredUrl;
      }
      return '/api';
    }

    return viteApiBaseUrl || 'http://localhost:5000/api';
  };

  const urlRenderDefault = simulateGetApiBaseUrl({
    hostname: 'travel-safety-risk-system.onrender.com',
    viteApiBaseUrl: undefined,
    isProd: true
  });
  assert(
    urlRenderDefault === '/api',
    'Render domain without env var resolves to relative "/api"'
  );

  const urlRenderWithBadLocalhost = simulateGetApiBaseUrl({
    hostname: 'travel-safety-risk-system.onrender.com',
    viteApiBaseUrl: 'http://localhost:5000/api',
    isProd: true
  });
  assert(
    urlRenderWithBadLocalhost === '/api',
    'Render domain with accidental localhost env var automatically overrides to "/api"'
  );

  const urlLocalDev = simulateGetApiBaseUrl({
    hostname: 'localhost',
    viteApiBaseUrl: undefined,
    isProd: false
  });
  assert(
    urlLocalDev === 'http://localhost:5000/api',
    'Local development on localhost:5173 resolves to "http://localhost:5000/api"'
  );

  // 2. Check client dist exists
  console.log('\n--- TEST 2: CLIENT BUILD INTEGRITY ---');
  const distPath = path.resolve(__dirname, '../../client/dist');
  assert(fs.existsSync(distPath), 'client/dist directory exists');
  assert(fs.existsSync(path.join(distPath, 'index.html')), 'client/dist/index.html exists');

  // Start HTTP Server with Socket.IO
  const server = http.createServer(app);
  initSocket(server);

  await new Promise((resolve) => {
    server.listen(TEST_PORT, '0.0.0.0', () => {
      console.log(`[Test Server] Listening on ${BASE_URL}\n`);
      resolve();
    });
  });

  try {
    // 3. Test GET / -> Loads Frontend UI
    console.log('--- TEST 3: GET / (ROOT URL) ---');
    const rootRes = await axios.get(`${BASE_URL}/`, {
      headers: { Accept: 'text/html' }
    });
    assert(rootRes.status === 200, 'GET / returns HTTP 200');
    assert(
      rootRes.headers['content-type'] && rootRes.headers['content-type'].includes('text/html'),
      'GET / returns text/html content type'
    );
    assert(
      rootRes.data.includes('<div id="root">') || rootRes.data.includes('<div id="root"'),
      'GET / HTML includes #root element'
    );
    assert(
      rootRes.data.includes('SafeRoute') || rootRes.data.includes('travel-safety'),
      'GET / HTML contains SafeRoute title/meta'
    );
    assert(
      rootRes.data.includes('/assets/index-'),
      'GET / HTML links to compiled production JS/CSS bundles'
    );

    // 4. Test SPA Client-Side Routes Fallback to index.html
    console.log('\n--- TEST 4: SPA CLIENT-SIDE ROUTES (FALLBACK) ---');
    const spaRoutes = [
      '/account',
      '/alerts-notifications',
      '/search-destination',
      '/risk-dashboard',
      '/my-trips',
      '/saved-places',
      '/emergency-contacts',
      '/profile',
      '/settings',
      '/login',
      '/register'
    ];

    for (const route of spaRoutes) {
      const res = await axios.get(`${BASE_URL}${route}`, {
        headers: { Accept: 'text/html' }
      });
      assert(
        res.status === 200 && res.data.includes('<div id="root"'),
        `GET ${route} successfully serves SPA HTML (status: ${res.status})`
      );
    }

    // 5. Test Static Assets (CSS and JS files)
    console.log('\n--- TEST 5: STATIC ASSETS DELIVERY ---');
    const indexHtml = fs.readFileSync(path.join(distPath, 'index.html'), 'utf8');
    const jsMatch = indexHtml.match(/src="([^"]+\.js)"/);
    const cssMatch = indexHtml.match(/href="([^"]+\.css)"/);

    if (jsMatch && jsMatch[1]) {
      const jsUrl = `${BASE_URL}${jsMatch[1]}`;
      const jsRes = await axios.get(jsUrl);
      assert(
        jsRes.status === 200 && jsRes.headers['content-type'].includes('javascript'),
        `GET ${jsMatch[1]} serves JavaScript bundle with correct MIME type`
      );
    }

    if (cssMatch && cssMatch[1]) {
      const cssUrl = `${BASE_URL}${cssMatch[1]}`;
      const cssRes = await axios.get(cssUrl);
      assert(
        cssRes.status === 200 && cssRes.headers['content-type'].includes('css'),
        `GET ${cssMatch[1]} serves CSS stylesheet with correct MIME type`
      );
    }

    // 6. Test API Routes (specifically relative Auth and Health)
    console.log('\n--- TEST 6: BACKEND API ENDPOINTS ---');
    const healthRes = await axios.get(`${BASE_URL}/api/health`);
    assert(
      healthRes.status === 200 && healthRes.data.success === true,
      'GET /api/health returns 200 JSON { success: true }'
    );

    // Test API 404 handler (must return JSON, NOT index.html)
    try {
      await axios.get(`${BASE_URL}/api/nonexistent-route-for-testing`);
      assert(false, 'Unknown API route should return 404');
    } catch (err) {
      const notFoundRes = err.response;
      assert(
        notFoundRes &&
          notFoundRes.status === 404 &&
          notFoundRes.data.success === false &&
          notFoundRes.data.message === 'API route not found',
        'GET /api/nonexistent returns 404 JSON { success: false, message: "API route not found" }'
      );
    }

    // Test Auth validation endpoint (POST /api/auth/login)
    try {
      await axios.post(`${BASE_URL}/api/auth/login`, {});
      assert(false, 'POST /api/auth/login with empty body should fail validation');
    } catch (err) {
      assert(
        err.response && (err.response.status === 400 || err.response.status === 401),
        `POST /api/auth/login returns validation error (status: ${err.response.status})`
      );
    }

    // Test Auth session endpoint (GET /api/auth/me)
    try {
      await axios.get(`${BASE_URL}/api/auth/me`);
      assert(false, 'GET /api/auth/me without token should return 401');
    } catch (err) {
      assert(
        err.response && err.response.status === 401,
        `GET /api/auth/me returns 401 Unauthorized without token (status: ${err.response.status})`
      );
    }

    // 7. Test Socket.IO Polling Handshake
    console.log('\n--- TEST 7: SOCKET.IO HANDSHAKE ---');
    const socketRes = await axios.get(`${BASE_URL}/socket.io/?EIO=4&transport=polling`);
    assert(
      socketRes.status === 200 && socketRes.data.includes('sid'),
      'GET /socket.io/?EIO=4&transport=polling returns 200 with session handshake sid'
    );

  } catch (error) {
    console.error('Test execution error:', error.message);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    console.log('\n[Test Server] Stopped.');
  }

  console.log(`\n===========================================================`);
  console.log(` Results: ${passedTests}/${totalTests} Tests Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log(`===========================================================\n`);

  if (passedTests !== totalTests) {
    process.exit(1);
  } else {
    process.exit(0);
  }
};

runProductionDeploymentVerification();
