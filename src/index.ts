/**
 * Main Worker Entry Point
 * Handles routing and request processing
 */

import { ChatSession } from './durable-objects/ChatSession';

export { ChatSession };

export interface Env {
  CHAT_SESSION: DurableObjectNamespace;
  AI: any;
  DB: D1Database;
  ENVIRONMENT?: string;
}

/**
 * Main request handler
 */
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS headers for frontend
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // Health check
      if (path === '/health') {
        return new Response(JSON.stringify({ status: 'ok', timestamp: Date.now() }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Session-based routes (forward to Durable Object)
      if (path.startsWith('/api/session/')) {
        return handleSessionRequest(request, env, corsHeaders);
      }

      // FPL API proxy routes
      if (path.startsWith('/api/fpl/')) {
        return handleFPLRequest(request, env, corsHeaders);
      }

      // Root
      if (path === '/') {
        return new Response('FPL Tactician AI - Worker Running', {
          headers: { ...corsHeaders, 'Content-Type': 'text/plain' }
        });
      }

      return new Response('Not found', {
        status: 404,
        headers: corsHeaders
      });
    } catch (error: any) {
      console.error('Worker error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  }
};

/**
 * Handle session-based requests (Durable Object)
 */
async function handleSessionRequest(request: Request, env: Env, corsHeaders: any): Promise<Response> {
  const url = new URL(request.url);

  // Extract or generate session ID
  let sessionId = url.searchParams.get('sessionId');
  if (!sessionId) {
    sessionId = crypto.randomUUID();
  }

  // Get Durable Object stub
  const id = env.CHAT_SESSION.idFromName(sessionId);
  const stub = env.CHAT_SESSION.get(id);

  // Forward request to Durable Object
  const doUrl = new URL(request.url);
  doUrl.pathname = doUrl.pathname.replace('/api/session', '');

  const doRequest = new Request(doUrl.toString(), {
    method: request.method,
    headers: request.headers,
    body: request.body
  });

  const response = await stub.fetch(doRequest);

  // Clone response and add CORS headers
  const newResponse = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });

  Object.entries(corsHeaders).forEach(([key, value]) => {
    newResponse.headers.set(key, value as string);
  });

  // Include session ID in response
  newResponse.headers.set('X-Session-ID', sessionId);

  return newResponse;
}

/**
 * Handle FPL API requests
 */
async function handleFPLRequest(request: Request, env: Env, corsHeaders: any): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace('/api/fpl', '');

  // Import FPL API functions
  const {
    getBootstrapData,
    getCurrentGameweek,
    getEnrichedTeamData,
    getFixtures
  } = await import('./services/fplApi');

  try {
    if (path === '/bootstrap') {
      const data = await getBootstrapData();
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (path === '/current-gameweek') {
      const gw = await getCurrentGameweek();
      return new Response(JSON.stringify({ gameweek: gw }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (path.startsWith('/team/')) {
      const teamId = parseInt(path.split('/')[2]);
      if (isNaN(teamId)) {
        return new Response(JSON.stringify({ error: 'Invalid team ID' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const data = await getEnrichedTeamData(teamId);
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (path === '/fixtures') {
      const gw = url.searchParams.get('gameweek');
      const fixtures = await getFixtures(gw ? parseInt(gw) : undefined);
      return new Response(JSON.stringify(fixtures), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    console.error('FPL API error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}
