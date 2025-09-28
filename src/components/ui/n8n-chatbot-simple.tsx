import { useState, useRef, useEffect } from 'react';
import { useLanguageContext } from '@/contexts/LanguageContext';

interface ChatbotProps {
  isOpen: boolean;
  onClose: () => void;
}

export function N8NChatbot({ isOpen, onClose }: ChatbotProps) {
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<Array<{id: string; text: string; sender: 'user' | 'bot'}>>([
    {
      id: '1',
      text: "Hello! I'm Lucy, the Invelar AI Assistant! How can I help you?",
      sender: 'bot'
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL || '';

  useEffect(() => {
    if (isOpen) {
      // Force focus after a delay
      const timer = setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.click();
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      text: inputValue,
      sender: 'user' as const
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          sessionId: 'session_' + Date.now(),
          timestamp: new Date().toISOString()
        })
      });

      const data = await response.json();

      // Check for error in response
      const responseText = data.response || data.text || data.message ||
                          (data.error ? `Error: ${data.error}` : 'I received your message.');

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        text: responseText,
        sender: 'bot'
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        text: 'Sorry, I encountered an error. Please try again.',
        sender: 'bot'
      }]);
    } finally {
      setIsLoading(false);
      // Refocus input after sending
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-[9998]"
        onClick={onClose}
        style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
      />

      {/* Chat Window - Absolutely positioned */}
      <div
        className="fixed right-4 top-1/2 transform -translate-y-1/2 w-96 h-[600px] bg-[#2a2a2a] rounded-lg shadow-2xl border border-gray-700 flex flex-col z-[9999]"
        style={{ position: 'fixed', zIndex: 9999 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center overflow-hidden">
              {/* Replace src with actual Invelar logo path */}
              <img
                src="/invelar-logo.png"
                alt="Invelar Logo"
                className="w-full h-full object-cover"
                onError={(e) => {
                  // Fallback to text if image fails to load
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
              <span className="text-white font-bold hidden">L</span>
            </div>
            <div>
              <h3 className="text-white font-semibold">Lucy</h3>
              <p className="text-gray-400 text-xs">Invelar AI Assistant</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2"
          >
            ✕
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] p-3 rounded-lg ${
                  msg.sender === 'user'
                    ? 'bg-purple-500 text-white'
                    : 'bg-gray-700 text-white'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-700 text-white p-3 rounded-lg">
                <span className="animate-pulse">Thinking...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Area - Absolutely positioned at bottom */}
        <div
          className="p-4 border-t border-gray-700 bg-[#2a2a2a]"
          style={{ position: 'relative', zIndex: 10000 }}
        >
          <div className="flex space-x-2">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => {
                console.log('Input changed:', e.target.value);
                setInputValue(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSend();
                }
              }}
              onFocus={() => console.log('Input focused')}
              onClick={() => console.log('Input clicked')}
              placeholder="Type your message..."
              className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none"
              style={{
                WebkitAppearance: 'none',
                MozAppearance: 'none',
                appearance: 'none',
                position: 'relative',
                zIndex: 10001
              }}
              disabled={isLoading}
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !inputValue.trim()}
              className="px-6 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:bg-gray-600 disabled:cursor-not-allowed"
              style={{ position: 'relative', zIndex: 10001 }}
            >
              Send
            </button>
          </div>
          {!N8N_WEBHOOK_URL && (
            <p className="text-yellow-400 text-xs mt-2">
              ⚠️ n8n webhook not configured
            </p>
          )}
        </div>
      </div>
    </>
  );
}