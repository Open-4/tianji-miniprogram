/**
 * Streaming Output Adapter
 * SSE (Server-Sent Events) implementation for cloud functions
 */

const { LLMManager } = require('../common/llm-provider');
const { checkOutputSafety, addDisclaimer } = require('../common/content-safety');

const llmManager = new LLMManager();

async function handleStreamRequest(messages, options = {}) {
  const provider = options.provider || 'deepseek';

  try {
    const stream = await llmManager.chatStream(messages, {
      provider,
      temperature: options.temperature || 0.7,
      maxTokens: options.maxTokens || 2000
    });

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      },
      body: stream
    };
  } catch (error) {
    console.error('Stream request error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 500,
        message: '流式输出服务暂时不可用'
      })
    };
  }
}

async function processStreamResponse(stream, onChunk, onComplete, onError) {
  const reader = stream.body.getReader();
  const decoder = new TextDecoder();
  let fullContent = '';
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6).trim();

          if (data === '[DONE]') {
            continue;
          }

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content || '';

            if (content) {
              fullContent += content;
              await onChunk(content, fullContent);
            }
          } catch (e) {
            console.warn('Failed to parse SSE data:', data);
          }
        }
      }
    }

    const safetyCheck = await checkOutputSafety(fullContent);
    const finalContent = safetyCheck.safe ? safetyCheck.filteredText : fullContent;

    await onComplete(finalContent);

  } catch (error) {
    console.error('Stream processing error:', error);
    await onError(error);
  }
}

function createSSEResponse() {
  const chunks = [];

  return {
    write(data) {
      chunks.push(`data: ${JSON.stringify(data)}\n\n`);
    },

    writeChunk(content) {
      chunks.push(`data: ${JSON.stringify({ type: 'chunk', content })}\n\n`);
    },

    writeDone() {
      chunks.push('data: [DONE]\n\n');
    },

    writeError(message) {
      chunks.push(`data: ${JSON.stringify({ type: 'error', message })}\n\n`);
    },

    getBody() {
      return chunks.join('');
    },

    getResponse() {
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        },
        body: this.getBody()
      };
    }
  };
}

module.exports = {
  handleStreamRequest,
  processStreamResponse,
  createSSEResponse
};
