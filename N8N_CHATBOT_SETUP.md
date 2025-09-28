# n8n Chatbot Setup Guide

This guide will help you set up the n8n workflow for your AI chatbot.

## Prerequisites

1. **n8n Instance**: You need access to an n8n instance (cloud or self-hosted)
2. **AI Service**: Access to an AI service (OpenAI, Claude, Cohere, etc.)

## Step 1: Create the n8n Workflow

### 1.1 Create a New Workflow
1. Log into your n8n instance
2. Click "New Workflow"
3. Name it "Website Chatbot"

### 1.2 Add Webhook Node
1. Add a **Webhook** node
2. Set the following:
   - **Webhook Method**: POST
   - **Path**: Give it a unique path (e.g., `chatbot`)
   - **Response Mode**: "When last node finishes"
   - **Response Data**: "First entry JSON"

### 1.3 Add AI Node (Choose one)

#### Option A: OpenAI
1. Add an **OpenAI** node
2. Connect it to the Webhook node
3. Configure:
   - **Resource**: Chat Message
   - **Model**: gpt-4 or gpt-3.5-turbo
   - **Messages**:
     ```json
     {
       "role": "system",
       "content": "You are a helpful assistant for Invelar, an AI automation company. Be professional and helpful."
     }
     ```
   - **User Message**: `{{ $json.message }}`
   - Add your OpenAI API key in credentials

#### Option B: Anthropic Claude
1. Add an **HTTP Request** node for Claude API
2. Configure similar to OpenAI

#### Option C: Custom AI
1. Use **HTTP Request** node to connect to your AI service

### 1.4 Format Response
1. Add a **Set** node after the AI node
2. Configure to format the response:
   ```json
   {
     "response": "{{ $json.choices[0].message.content }}",
     "sessionId": "{{ $node["Webhook"].json.sessionId }}",
     "timestamp": "{{ $now }}"
   }
   ```

### 1.5 Save and Activate
1. Save the workflow
2. Activate it (toggle the Active switch)
3. Copy the webhook URL (click on Webhook node → "Production URL")

## Step 2: Configure Your Website

1. Open your `.env` file
2. Add your n8n webhook URL:
   ```
   VITE_N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/YOUR_WEBHOOK_ID
   ```
3. Restart your development server

## Step 3: Advanced Features (Optional)

### Add Context Memory
1. Add a **Redis** or **Database** node to store conversation history
2. Retrieve previous messages at the start of the workflow
3. Include context in the AI prompt

### Add Logging
1. Add a **Database** node to log all conversations
2. Store: message, response, sessionId, timestamp

### Add Error Handling
1. Add an **Error Trigger** node
2. Configure fallback responses

### Add Multiple Languages
1. Check the language in the webhook data
2. Route to different AI prompts based on language

### Add Intent Recognition
1. Add a classification step before main AI
2. Route to different workflows based on intent

## Step 4: Test Your Chatbot

1. Open your website at http://localhost:3000
2. Open the chatbot
3. Send a test message
4. Check n8n execution logs for debugging

## Webhook Data Structure

Your website sends this data to n8n:

```json
{
  "message": "User's message",
  "sessionId": "unique_session_id",
  "timestamp": "2024-01-01T12:00:00Z",
  "context": {
    "previousMessages": [
      {
        "role": "user",
        "content": "Previous message"
      }
    ],
    "source": "website",
    "language": "en"
  }
}
```

n8n should respond with:

```json
{
  "response": "AI's response message",
  "sessionId": "same_session_id",
  "timestamp": "2024-01-01T12:00:01Z"
}
```

## Troubleshooting

### CORS Issues
If you get CORS errors:
1. In n8n Webhook node, enable "Response Headers"
2. Add:
   - `Access-Control-Allow-Origin`: `*`
   - `Access-Control-Allow-Methods`: `POST, OPTIONS`
   - `Access-Control-Allow-Headers`: `Content-Type`

### Connection Errors
1. Verify webhook URL is correct
2. Check n8n instance is running
3. Ensure workflow is activated
4. Check browser console for errors

### No Response
1. Check n8n execution logs
2. Verify AI credentials are set
3. Test webhook directly with curl:
   ```bash
   curl -X POST https://your-webhook-url \
     -H "Content-Type: application/json" \
     -d '{"message": "test"}'
   ```

## Security Considerations

1. **Rate Limiting**: Add rate limiting in n8n to prevent abuse
2. **Authentication**: Consider adding API key validation
3. **Input Validation**: Validate and sanitize user input
4. **HTTPS**: Always use HTTPS for production
5. **Secrets**: Never commit API keys to git

## Next Steps

1. Customize the AI system prompt for your business
2. Add more sophisticated conversation flows
3. Integrate with CRM or support systems
4. Add analytics tracking
5. Implement conversation export features