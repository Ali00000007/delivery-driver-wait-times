const express = require('express');
const cors = require('cors');
// Node.js 18+ has native fetch, no need for node-fetch

const app = express();
const PORT = process.env.PORT || 3000;
const OVERPASS_USER_AGENT = process.env.OVERPASS_USER_AGENT || 'DeliveryApp/1.0 (development)';

app.use(cors());
app.use(express.json());

// Multiple Overpass API servers to try (in case one is busy)
const OVERPASS_SERVERS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.openstreetmap.ru/api/interpreter',
];

async function tryOverpassRequest(query, serverIndex = 0) {
  if (serverIndex >= OVERPASS_SERVERS.length) {
    throw new Error('All Overpass servers are busy. Please try again later.');
  }

  const overpassUrl = OVERPASS_SERVERS[serverIndex];
  console.log(`🌐 Trying server ${serverIndex + 1}/${OVERPASS_SERVERS.length}: ${overpassUrl}`);

  try {
    const response = await fetch(overpassUrl, {
      method: 'POST',
      body: query,
      headers: {
        'Content-Type': 'text/plain',
        'User-Agent': OVERPASS_USER_AGENT,
      },
    });

    console.log('📥 Response status:', response.status);
    const contentType = response.headers.get('content-type');
    console.log('📥 Content-Type:', contentType);

    // Check if response is JSON
    if (contentType && contentType.includes('application/json')) {
      const data = await response.json();
      console.log('✅ Successfully fetched', data.elements?.length || 0, 'elements');
      return { success: true, data };
    } else {
      // Handle HTML or error responses (server might be busy)
      const text = await response.text();
      
      if (response.status === 429 || response.status >= 500 || text.includes('runtime error') || text.includes('timeout') || text.includes('too busy')) {
        console.log('⚠️ Server busy, trying next server...');
        return { success: false, retry: true };
      }
      
      console.error('❌ Non-JSON response:', text.substring(0, 300));
      return { success: false, error: 'Invalid response from Overpass API' };
    }
  } catch (error) {
    console.error('❌ Fetch error:', error.message);
    return { success: false, retry: true };
  }
}

app.post('/overpass', async (req, res) => {
  console.log('📍 Received request to /overpass');
  try {
    const { query } = req.body;
    console.log('Query received:', query?.substring(0, 100) + '...');
    
    if (!query) {
      console.error('❌ No query provided');
      return res.status(400).json({ error: 'Query is required' });
    }

    // Try each server in sequence
    for (let i = 0; i < OVERPASS_SERVERS.length; i++) {
      const result = await tryOverpassRequest(query, i);
      
      if (result.success) {
        return res.json(result.data);
      }
      
      if (!result.retry) {
        return res.status(500).json({ 
          error: result.error || 'Failed to fetch data from Overpass API'
        });
      }
      
      // Continue to next server if retry is true
    }

    // All servers failed
    console.error('❌ All Overpass servers failed or are busy');
    return res.status(503).json({ 
      error: 'All Overpass servers are currently busy or unavailable. Please try again in a moment.',
    });
  } catch (error) {
    console.error('❌ Error in /overpass endpoint:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({ 
      error: 'Failed to fetch data from Overpass API',
      message: error.message 
    });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`Overpass proxy server running on port ${PORT}`);
  });

  // Handle errors
  server.on('error', (err) => {
    console.error('Server error:', err);
    process.exit(1);
  });

  // Handle uncaught exceptions
  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
  });
}

module.exports = { app, tryOverpassRequest };
