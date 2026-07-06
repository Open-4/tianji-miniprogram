/**
 * LLM Provider Abstraction Layer
 * Strategy pattern for multiple LLM providers with automatic fallback
 */

const PROVIDERS = {
  DEEPSEEK: 'deepseek',
  QWEN: 'qwen',
  GPT4: 'gpt4'
};

const PROVIDER_CONFIG = {
  [PROVIDERS.DEEPSEEK]: {
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    costPerToken: 0.0001, // ¥0.0001 per token (cheapest)
    maxTokens: 4096,
    timeout: 15000
  },
  [PROVIDERS.QWEN]: {
    name: 'Qwen',
    baseUrl: 'https://dashscope.aliyuncs.com/api/v1',
    model: 'qwen-turbo',
    costPerToken: 0.0012, // ¥0.0012 per token
    maxTokens: 4096,
    timeout: 15000
  },
  [PROVIDERS.GPT4]: {
    name: 'GPT-4',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4-turbo-preview',
    costPerToken: 0.01, // $0.01 per token (most expensive)
    maxTokens: 4096,
    timeout: 20000
  }
};

// Fallback chain: try DeepSeek first, then Qwen, then GPT-4
const FALLBACK_CHAIN = [PROVIDERS.DEEPSEEK, PROVIDERS.QWEN, PROVIDERS.GPT4];

class LLMProvider {
  constructor(providerKey) {
    this.providerKey = providerKey;
    this.config = PROVIDER_CONFIG[providerKey];
    if (!this.config) {
      throw new Error(`Unknown LLM provider: ${providerKey}`);
    }
  }

  async chat(messages, options = {}) {
    const apiKey = this._getApiKey();
    if (!apiKey) {
      throw new Error(`API key not configured for ${this.config.name}`);
    }

    const requestBody = {
      model: this.config.model,
      messages: messages,
      max_tokens: options.maxTokens || this.config.maxTokens,
      temperature: options.temperature || 0.7,
      stream: options.stream || false
    };

    try {
      const response = await this._makeRequest(apiKey, requestBody);
      return this._parseResponse(response);
    } catch (error) {
      console.error(`${this.config.name} API error:`, error);
      throw error;
    }
  }

  async chatStream(messages, options = {}) {
    const apiKey = this._getApiKey();
    if (!apiKey) {
      throw new Error(`API key not configured for ${this.config.name}`);
    }

    const requestBody = {
      model: this.config.model,
      messages: messages,
      max_tokens: options.maxTokens || this.config.maxTokens,
      temperature: options.temperature || 0.7,
      stream: true
    };

    try {
      return await this._makeStreamRequest(apiKey, requestBody);
    } catch (error) {
      console.error(`${this.config.name} streaming error:`, error);
      throw error;
    }
  }

  _getApiKey() {
    const envKey = `LLM_API_KEY_${this.providerKey.toUpperCase()}`;
    return process.env[envKey] || null;
  }

  async _makeRequest(apiKey, body) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`${this.config.name} API error: ${error.error?.message || response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  async _makeStreamRequest(apiKey, body) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`${this.config.name} API error: ${error.error?.message || response.statusText}`);
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  _parseResponse(response) {
    if (!response.choices || response.choices.length === 0) {
      throw new Error('No response from LLM');
    }
    return {
      content: response.choices[0].message.content,
      usage: response.usage,
      model: response.model,
      provider: this.config.name
    };
  }
}

class LLMManager {
  constructor() {
    this.providers = {};
    FALLBACK_CHAIN.forEach(key => {
      this.providers[key] = new LLMProvider(key);
    });
  }

  async chat(messages, options = {}) {
    const preferredProvider = options.provider || FALLBACK_CHAIN[0];
    let startIndex = FALLBACK_CHAIN.indexOf(preferredProvider);
    if (startIndex === -1) startIndex = 0;

    for (let i = startIndex; i < FALLBACK_CHAIN.length; i++) {
      const providerKey = FALLBACK_CHAIN[i];
      const provider = this.providers[providerKey];

      try {
        console.log(`Attempting ${provider.config.name}...`);
        const result = await provider.chat(messages, options);
        console.log(`${provider.config.name} succeeded`);
        return result;
      } catch (error) {
        console.warn(`${provider.config.name} failed:`, error.message);
        if (i === FALLBACK_CHAIN.length - 1) {
          throw new Error('All LLM providers failed');
        }
        continue;
      }
    }
  }

  async chatStream(messages, options = {}) {
    const preferredProvider = options.provider || FALLBACK_CHAIN[0];
    const provider = this.providers[preferredProvider];

    try {
      return await provider.chatStream(messages, options);
    } catch (error) {
      console.error(`${provider.config.name} streaming failed:`, error.message);
      throw error;
    }
  }

  getProviderInfo() {
    return Object.keys(this.providers).map(key => ({
      key,
      name: this.providers[key].config.name,
      costPerToken: this.providers[key].config.costPerToken
    }));
  }
}

module.exports = {
  LLMManager,
  LLMProvider,
  PROVIDERS,
  PROVIDER_CONFIG,
  FALLBACK_CHAIN
};
