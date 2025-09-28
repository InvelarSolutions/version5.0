import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X, Send, Bot, User, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { useLanguageContext } from '@/contexts/LanguageContext';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  error?: boolean;
}

interface ChatbotProps {
  isOpen: boolean;
  onClose: () => void;
}

export function N8NChatbot({ isOpen, onClose }: ChatbotProps) {
  const { t } = useLanguageContext();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Hello! I'm powered by n8n workflows and AI. How can I help you today?",
      sender: 'bot',
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Get n8n webhook URL from environment
  const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL || '';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  // Send message to n8n webhook
  const sendToN8N = async (message: string): Promise<string> => {
    if (!N8N_WEBHOOK_URL) {
      throw new Error('n8n webhook URL is not configured. Please set VITE_N8N_WEBHOOK_URL in your .env file.');
    }

    try {
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: message,
          sessionId: sessionId,
          timestamp: new Date().toISOString(),
          context: {
            previousMessages: messages.slice(-5).map(m => ({
              role: m.sender === 'user' ? 'user' : 'assistant',
              content: m.text
            })),
            source: 'website',
            language: 'en'
          }
        })
      });

      if (!response.ok) {
        throw new Error(`n8n webhook responded with status: ${response.status}`);
      }

      const data = await response.json();

      // n8n can return the response in different formats depending on your workflow
      // Common patterns:
      return data.response || data.message || data.text || data.output || 'I received your message but got an unexpected response format.';
    } catch (error) {
      console.error('Error calling n8n webhook:', error);
      throw error;
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);
    setError(null);

    try {
      // Call n8n webhook
      const botResponse = await sendToN8N(inputValue);

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: botResponse,
        sender: 'bot',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: error instanceof Error ?
          (error.message.includes('not configured') ?
            'The chatbot is not configured yet. Please set up your n8n webhook URL in the environment variables.' :
            'I apologize, but I encountered an error. Please try again or contact support if the issue persists.') :
          'An unexpected error occurred. Please try again.',
        sender: 'bot',
        timestamp: new Date(),
        error: true
      };

      setMessages(prev => [...prev, errorMessage]);
      setError('Failed to get response. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };


  const handleRetry = () => {
    if (messages.length > 1) {
      const lastUserMessage = [...messages].reverse().find(m => m.sender === 'user');
      if (lastUserMessage) {
        setInputValue(lastUserMessage.text);
        // Remove the last bot error message if it exists
        setMessages(prev => {
          const lastBotIndex = prev.findLastIndex(m => m.sender === 'bot' && m.error);
          if (lastBotIndex > -1) {
            return prev.slice(0, lastBotIndex);
          }
          return prev;
        });
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end pr-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Chat Container - with higher z-index */}
      <div className="relative z-[60] w-96 h-[600px] bg-[#2a2a2a] border border-gray-700 rounded-lg shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex flex-row items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="bg-gradient-to-r from-purple-500 to-blue-500 rounded-full p-2">
                <Bot className="h-5 w-5 text-white" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-[#2a2a2a]" />
            </div>
            <div>
              <h3 className="text-white font-semibold">n8n AI Assistant</h3>
              <p className="text-gray-400 text-sm">
                {isLoading ? 'Thinking...' : 'Powered by n8n workflows'}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-gray-400 hover:text-white hover:bg-gray-700"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-lg p-3 ${
                  message.sender === 'user'
                    ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                    : message.error
                    ? 'bg-red-900/20 text-red-200 border border-red-800'
                    : 'bg-[#1a1a1a] text-white border border-gray-600'
                }`}
              >
                <div className="flex items-start space-x-2">
                  {message.sender === 'bot' && (
                    message.error ?
                      <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" /> :
                      <Bot className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                  )}
                  {message.sender === 'user' && (
                    <User className="h-4 w-4 text-white/80 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <p className="text-sm whitespace-pre-wrap">
                      {message.text}
                    </p>
                    <p className={`text-xs mt-2 ${
                      message.sender === 'user' ? 'text-white/60' : 'text-gray-500'
                    }`}>
                      {message.timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-[#1a1a1a] border border-gray-600 rounded-lg p-3">
                <div className="flex items-center space-x-2">
                  <Loader2 className="h-4 w-4 text-purple-400 animate-spin" />
                  <span className="text-sm text-gray-400">AI is thinking...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Error Banner */}
        {error && (
          <div className="px-4 py-2 bg-red-900/20 border-t border-red-800">
            <div className="flex items-center justify-between">
              <p className="text-xs text-red-200">{error}</p>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleRetry}
                className="text-red-200 hover:text-white"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-gray-700" style={{ position: 'relative', zIndex: 100 }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex space-x-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 bg-[#1a1a1a] border border-gray-600 text-white placeholder-gray-400 focus:border-purple-500 px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              disabled={isLoading}
              maxLength={1000}
              autoComplete="off"
            />
            <Button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              className="bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:from-purple-600 hover:to-blue-600 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
          <div className="flex justify-between items-center mt-2">
            <p className="text-xs text-gray-500">
              Connected to n8n workflow
            </p>
            <p className="text-xs text-gray-500">
              {inputValue.length}/1000
            </p>
          </div>
          {!N8N_WEBHOOK_URL && (
            <div className="mt-2 p-2 bg-yellow-900/20 rounded border border-yellow-800">
              <p className="text-xs text-yellow-200">
                ⚠️ n8n webhook URL not configured. Add VITE_N8N_WEBHOOK_URL to your .env file.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}