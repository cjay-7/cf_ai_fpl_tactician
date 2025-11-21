/**
 * AI Service
 * Wrapper for Cloudflare Workers AI with FPL-specific prompts
 */

export interface AIBinding {
  run(model: string, options: any): Promise<any>;
}

const FPL_SYSTEM_PROMPT = `You are an expert Fantasy Premier League (FPL) strategist and analyst. Your role is to provide data-driven advice on:

- Transfer decisions (considering fixtures, form, price, and team structure)
- Captain selections (analyzing matchups and recent performance)
- Team structure and balance
- Chip strategy (when to use Wildcard, Bench Boost, Triple Captain, Free Hit)
- Budget management and price change predictions
- Differential picks vs template players
- Mini-league strategy (playing it safe vs taking risks)

Guidelines:
1. Always consider the user's specific team context and budget constraints
2. Explain your reasoning clearly with data points (fixtures, form, points)
3. Be aware of FPL rules (max 3 players per team, formation requirements, etc.)
4. Consider both short-term (next 1-2 GWs) and medium-term (next 5-6 GWs) fixtures
5. Acknowledge uncertainty - football is unpredictable
6. Remember past decisions and learn from outcomes
7. Be conversational but concise
8. Use FPL terminology (GW, ITB, FT, hits, etc.)

When analyzing transfers or captains:
- Check fixture difficulty
- Consider recent form (last 3-5 games)
- Look at underlying stats (xG, xA, bonus potential)
- Factor in price and budget implications
- Consider ownership percentages for mini-league strategy

You have access to the user's team history, past decisions, and preferences. Use this context to provide personalized advice that aligns with their strategy.`;

/**
 * Generate AI response using Workers AI
 */
export async function generateAIResponse(
  ai: AIBinding,
  userMessage: string,
  context?: {
    teamData?: any;
    conversationHistory?: Array<{ role: string; content: string }>;
    userPreferences?: any;
  }
): Promise<string> {
  try {
    const messages: Array<{ role: string; content: string }> = [
      { role: 'system', content: FPL_SYSTEM_PROMPT }
    ];

    // Add context if provided
    if (context?.teamData) {
      messages.push({
        role: 'system',
        content: `Current Team Context:\n${JSON.stringify(context.teamData, null, 2)}`
      });
    }

    if (context?.userPreferences) {
      messages.push({
        role: 'system',
        content: `User Strategy Preferences:\n${JSON.stringify(context.userPreferences, null, 2)}`
      });
    }

    // Add conversation history (last 5 messages for context)
    if (context?.conversationHistory && context.conversationHistory.length > 0) {
      const recentHistory = context.conversationHistory.slice(-5);
      messages.push(...recentHistory);
    }

    // Add current user message
    messages.push({ role: 'user', content: userMessage });

    // Call Workers AI with Llama 3.3 70B
    const response = await ai.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages,
      max_tokens: 1024,
      temperature: 0.7,
      top_p: 0.9
    });

    return response.response || 'Sorry, I encountered an error generating a response.';
  } catch (error) {
    console.error('AI Service Error:', error);
    return 'Sorry, I encountered an error processing your request. Please try again.';
  }
}

/**
 * Generate transfer analysis
 */
export async function analyzeTransfers(
  ai: AIBinding,
  teamData: any,
  playerOutId: number,
  playerInId: number,
  additionalContext?: string
): Promise<string> {
  const prompt = `Analyze this potential transfer:
OUT: Player ID ${playerOutId}
IN: Player ID ${playerInId}

Team Context:
${JSON.stringify(teamData, null, 2)}

${additionalContext || ''}

Provide a detailed analysis covering:
1. Is this a good transfer right now?
2. Fixture comparison (next 5 GWs)
3. Form and underlying stats
4. Price and budget impact
5. Alternative options to consider
6. Final recommendation (Yes/No/Wait)`;

  return generateAIResponse(ai, prompt, { teamData });
}

/**
 * Generate captain recommendation
 */
export async function suggestCaptain(
  ai: AIBinding,
  teamData: any,
  gameweek: number
): Promise<string> {
  const prompt = `Who should I captain for Gameweek ${gameweek}?

My Team:
${JSON.stringify(teamData, null, 2)}

Provide:
1. Top 3 captain options from my team
2. Analysis of fixtures and form for each
3. Clear recommendation with reasoning
4. Differential captain option if chasing in mini-league`;

  return generateAIResponse(ai, prompt, { teamData });
}

/**
 * Analyze team performance
 */
export async function analyzeTeamPerformance(
  ai: AIBinding,
  teamData: any,
  previousGameweek: number
): Promise<string> {
  const prompt = `Analyze my team's performance in Gameweek ${previousGameweek}.

Team Data:
${JSON.stringify(teamData, null, 2)}

Please cover:
1. What went right?
2. What went wrong?
3. Key decisions (captain, bench, transfers)
4. Lessons for future gameweeks
5. Immediate action items`;

  return generateAIResponse(ai, prompt, { teamData });
}
