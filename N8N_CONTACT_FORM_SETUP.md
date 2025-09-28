# n8n Contact Form Workflow Setup Guide

This guide will help you set up the n8n workflow for handling contact form submissions from your website.

## Quick Setup

### Step 1: Create the n8n Workflow

1. **Create a New Workflow** in n8n
   - Name it "Contact Form Handler"

2. **Add Webhook Node** (Entry Point)
   - **Webhook Method**: POST
   - **Path**: `contact-form`
   - **Response Mode**: "When last node finishes"
   - **Response Data**: "First entry JSON"
   - **Response Headers**: Add these for CORS:
     - `Access-Control-Allow-Origin`: `*`
     - `Access-Control-Allow-Methods`: `POST, OPTIONS`
     - `Access-Control-Allow-Headers`: `Content-Type`

3. **Add Code Node** (Validate & Format Data)
   ```javascript
   // Get form data from webhook
   const formData = $input.first().json;

   // Validate required fields
   const requiredFields = ['first_name', 'last_name', 'email', 'phone'];
   const missingFields = [];

   for (const field of requiredFields) {
     if (!formData[field]) {
       missingFields.push(field);
     }
   }

   if (missingFields.length > 0) {
     return {
       json: {
         success: false,
         message: `Missing required fields: ${missingFields.join(', ')}`
       }
     };
   }

   // Format email-friendly data
   const emailContent = `
   New Contact Form Submission

   Name: ${formData.first_name} ${formData.last_name}
   Email: ${formData.email}
   Phone: ${formData.phone}
   Company: ${formData.company_name || 'Not provided'}
   Industry: ${formData.industry || 'Not specified'}
   Newsletter: ${formData.newsletter_subscription ? 'Yes' : 'No'}

   Message:
   ${formData.additional_notes || 'No additional notes'}

   Submitted at: ${formData.timestamp}
   Source: ${formData.source}
   `;

   return {
     json: {
       ...formData,
       emailContent: emailContent,
       submissionId: `CONTACT-${Date.now()}`
     }
   };
   ```

4. **Add Email Node** (Send to Your Team)
   - **Resource**: Send Email
   - **Send To**: your-team@company.com
   - **Subject**: `New Contact Form: {{ $json.first_name }} {{ $json.last_name }}`
   - **Email Type**: Text
   - **Message**: `{{ $json.emailContent }}`
   - Configure your email credentials (Gmail, SendGrid, etc.)

5. **Add Google Sheets Node** (Optional - Store Submissions)
   - **Resource**: Append Row
   - **Sheet**: Your contact form sheet
   - **Columns**: Map the form fields to columns:
     - Column A: `{{ $json.submissionId }}`
     - Column B: `{{ $json.first_name }}`
     - Column C: `{{ $json.last_name }}`
     - Column D: `{{ $json.email }}`
     - Column E: `{{ $json.phone }}`
     - Column F: `{{ $json.company_name }}`
     - Column G: `{{ $json.industry }}`
     - Column H: `{{ $json.newsletter_subscription }}`
     - Column I: `{{ $json.additional_notes }}`
     - Column J: `{{ $json.timestamp }}`

6. **Add Email Node** (Auto-Reply to User)
   - **Resource**: Send Email
   - **Send To**: `{{ $json.email }}`
   - **Subject**: "Thank you for contacting Invelar"
   - **Email Type**: HTML
   - **Message**:
   ```html
   <h2>Thank you for reaching out!</h2>
   <p>Dear {{ $json.first_name }},</p>
   <p>We've received your message and will get back to you within 24 hours.</p>
   <p>Here's a summary of your submission:</p>
   <ul>
     <li>Name: {{ $json.first_name }} {{ $json.last_name }}</li>
     <li>Email: {{ $json.email }}</li>
     <li>Phone: {{ $json.phone }}</li>
   </ul>
   <p>Best regards,<br>The Invelar Team</p>
   ```

7. **Add Code Node** (Success Response)
   ```javascript
   return {
     json: {
       success: true,
       message: 'Form submitted successfully',
       submissionId: $('Code').item.json.submissionId
     }
   };
   ```

### Step 2: Configure Your Website

1. **Activate the workflow** in n8n
2. **Copy the webhook URL** (click on Webhook node → "Production URL")
3. **Add to your .env file**:
   ```
   VITE_N8N_CONTACT_FORM_WEBHOOK_URL=https://your-n8n-instance.com/webhook/YOUR_WEBHOOK_ID
   ```
4. **Restart your development server**

### Step 3: Test the Integration

1. Fill out the contact form on your website
2. Check n8n execution logs
3. Verify email notifications are sent
4. Check Google Sheets (if configured)

## Data Structure

### Website sends to n8n:
```json
{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john@example.com",
  "phone": "+1 234-567-8900",
  "company_name": "Acme Corp",
  "industry": "Technology",
  "additional_notes": "Interested in automation",
  "newsletter_subscription": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "source": "website",
  "page_url": "https://yoursite.com/contact"
}
```

### n8n responds with:
```json
{
  "success": true,
  "message": "Form submitted successfully",
  "submissionId": "CONTACT-1234567890"
}
```

## Advanced Features

### Add Slack Notification
1. Add a **Slack** node after validation
2. Send instant notification to your team channel
3. Include form details and quick actions

### Add CRM Integration
1. Add **HubSpot/Salesforce/Pipedrive** node
2. Create new contact/lead automatically
3. Map form fields to CRM fields

### Add Data Enrichment
1. Add **Clearbit/Hunter** node
2. Enrich email with company data
3. Add enriched data to your database

### Add Spam Protection
1. Add validation in the first Code node:
```javascript
// Check for spam patterns
const spamPatterns = ['viagra', 'casino', 'lottery'];
const isSpam = spamPatterns.some(pattern =>
  JSON.stringify(formData).toLowerCase().includes(pattern)
);

if (isSpam) {
  return {
    json: {
      success: false,
      message: 'Invalid submission detected'
    }
  };
}
```

## Troubleshooting

### Form not submitting
1. Check webhook URL in .env file
2. Verify workflow is activated
3. Check browser console for errors
4. Test webhook with curl:
```bash
curl -X POST https://your-webhook-url \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Test","last_name":"User","email":"test@example.com","phone":"123-456-7890"}'
```

### Not receiving emails
1. Check email credentials in n8n
2. Verify email addresses are correct
3. Check spam folder
4. Review n8n execution logs

### CORS errors
1. Ensure webhook node has CORS headers
2. Check if n8n instance allows external requests
3. Consider using a proxy in production

## Security Best Practices

1. **Rate Limiting**: Add rate limiting in n8n
2. **Validation**: Always validate required fields
3. **Sanitization**: Clean input data before processing
4. **HTTPS**: Use HTTPS in production
5. **Authentication**: Consider adding API key validation
6. **Error Handling**: Don't expose internal errors to users