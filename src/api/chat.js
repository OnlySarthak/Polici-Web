import { get, post } from './client';

/**
 * Send a chat message to the AI agent (Legacy endpoint).
 * Cookies (user_id, insurance_id, etc.) are automatically included.
 * @param {string} prompt - The user's message
 * @param {string} sessionId - UUID for this chat session (LangGraph thread_id)
 * @returns {Promise<{response: string}>}
 */
export const sendChatMessage = (prompt, sessionId) =>
  get('/chat/', { prompt, session_id: sessionId });

/**
 * Send a chat message using the SSE Stream.
 * @param {string} prompt - The user's message
 * @param {string} sessionId - UUID for this chat session
 * @param {function} onEvent - Callback for when an SSE event arrives
 */
export const streamChatMessage = async (prompt, sessionId, onEvent) => {
  const response = await fetch('/api/v1/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // The browser will automatically send cookies (if same-origin or credentials: 'include')
    },
    body: JSON.stringify({ message: prompt, session_id: sessionId })
  });

  if (!response.body) {
    throw new Error('ReadableStream not supported in this browser.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    
    // Keep the last partial line in the buffer
    buffer = lines.pop();

    let currentEvent = null;
    let currentData = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        // Empty line means end of an event
        if (currentEvent === 'message' && currentData) {
          try {
            const parsed = JSON.parse(currentData);
            onEvent(parsed);
          } catch (e) {
            console.error("Failed to parse SSE data", currentData, e);
          }
        }
        currentEvent = null;
        currentData = null;
        continue;
      }

      if (line.startsWith('event:')) {
        currentEvent = line.substring(6).trim();
      } else if (line.startsWith('data:')) {
        currentData = line.substring(5).trim();
      }
    }
  }
};

/**
 * Reset the chat state for the current session on the backend.
 */
export const clearChat = () => get('/chat/refresh');

