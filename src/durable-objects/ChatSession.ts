/**
 * ChatSession Durable Object
 * Manages conversation state and context for each user session
 */

import { generateAIResponse } from '../services/aiService';
import { getEnrichedTeamData } from '../services/fplApi';

export interface Env {
  AI: any;
  DB: D1Database;
}

interface SessionState {
  sessionId: string;
  fplTeamId: number | null;
  conversationHistory: Array<{ role: string; content: string; timestamp: number }>;
  userPreferences: any;
  createdAt: number;
  lastActivity: number;
}

export class ChatSession implements DurableObject {
  private state: DurableObjectState;
  private env: Env;
  private sessionState: SessionState;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;

    // Initialize session state
    this.sessionState = {
      sessionId: '',
      fplTeamId: null,
      conversationHistory: [],
      userPreferences: {},
      createdAt: Date.now(),
      lastActivity: Date.now()
    };

    // Block until we load session state
    this.state.blockConcurrencyWhile(async () => {
      const stored = await this.state.storage.get<SessionState>('session');
      if (stored) {
        this.sessionState = stored;
      }
    });
  }

  /**
   * Handle incoming requests
   */
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === '/chat' && request.method === 'POST') {
        return await this.handleChat(request);
      }

      if (path === '/set-team' && request.method === 'POST') {
        return await this.handleSetTeam(request);
      }

      if (path === '/history' && request.method === 'GET') {
        return this.handleGetHistory();
      }

      if (path === '/clear' && request.method === 'POST') {
        return await this.handleClear();
      }

      return new Response('Not found', { status: 404 });
    } catch (error: any) {
      console.error('ChatSession error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  /**
   * Handle chat message
   */
  private async handleChat(request: Request): Promise<Response> {
    const { message } = await request.json();

    if (!message) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get team data if FPL team ID is set
    let teamData = null;
    if (this.sessionState.fplTeamId) {
      try {
        teamData = await getEnrichedTeamData(this.sessionState.fplTeamId);
      } catch (error) {
        console.error('Failed to fetch team data:', error);
      }
    }

    // Generate AI response
    const aiResponse = await generateAIResponse(this.env.AI, message, {
      teamData,
      conversationHistory: this.sessionState.conversationHistory,
      userPreferences: this.sessionState.userPreferences
    });

    // Update conversation history
    const timestamp = Date.now();
    this.sessionState.conversationHistory.push(
      { role: 'user', content: message, timestamp },
      { role: 'assistant', content: aiResponse, timestamp }
    );

    // Keep only last 20 messages (10 exchanges)
    if (this.sessionState.conversationHistory.length > 20) {
      this.sessionState.conversationHistory = this.sessionState.conversationHistory.slice(-20);
    }

    this.sessionState.lastActivity = timestamp;

    // Persist state
    await this.state.storage.put('session', this.sessionState);

    // Save to D1 for long-term storage
    if (this.sessionState.fplTeamId) {
      try {
        await this.env.DB.prepare(
          `INSERT INTO conversations (session_id, fpl_team_id, user_message, ai_response, created_at)
           VALUES (?, ?, ?, ?, datetime('now'))`
        ).bind(
          this.sessionState.sessionId,
          this.sessionState.fplTeamId,
          message,
          aiResponse
        ).run();
      } catch (error) {
        console.error('Failed to save conversation to DB:', error);
      }
    }

    return new Response(JSON.stringify({
      response: aiResponse,
      timestamp
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  /**
   * Set FPL team ID
   */
  private async handleSetTeam(request: Request): Promise<Response> {
    const { teamId } = await request.json();

    if (!teamId || typeof teamId !== 'number') {
      return new Response(JSON.stringify({ error: 'Valid team ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    this.sessionState.fplTeamId = teamId;
    this.sessionState.lastActivity = Date.now();

    await this.state.storage.put('session', this.sessionState);

    return new Response(JSON.stringify({ success: true, teamId }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  /**
   * Get conversation history
   */
  private handleGetHistory(): Response {
    return new Response(JSON.stringify({
      history: this.sessionState.conversationHistory,
      fplTeamId: this.sessionState.fplTeamId,
      sessionAge: Date.now() - this.sessionState.createdAt
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  /**
   * Clear conversation history
   */
  private async handleClear(): Promise<Response> {
    this.sessionState.conversationHistory = [];
    this.sessionState.lastActivity = Date.now();

    await this.state.storage.put('session', this.sessionState);

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
