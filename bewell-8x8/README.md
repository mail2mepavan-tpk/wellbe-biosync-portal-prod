# Be Well 8x8 Communications System

An isolated SMS and calling feature for Be Well Lifestyle Centers.

## 🚀 Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

3. **Create database table:**
   - Run the SQL in `sql/create-sms-table.sql` in your Supabase dashboard

4. **Start the server:**
   ```bash
   npm start
   # or for development
   npm run dev
   ```

5. **Access the chat interface:**
   - Open http://localhost:3000/chat.html

## 📁 Project Structure

```
bewell-8x8/
├── index.js              # Express server entry point
├── routes/
│   └── sendSMS.js       # SMS sending endpoints
├── helpers/
│   └── supabase.js      # Supabase database helpers
├── public/
│   └── chat.html        # Communications dashboard UI
├── sql/
│   └── create-sms-table.sql  # Database schema
└── package.json
```

## 🔌 API Endpoints

### Send SMS
```
POST /send-sms
Body: {
  "to": "+1234567890",
  "message": "Your appointment is confirmed",
  "patient_id": "123"
}
```

### Get SMS Thread
```
GET /sms-thread/:patientId
```

## 🛠️ Configuration

### Environment Variables

- `EIGHT_BY_EIGHT_API_KEY` - Your 8x8 API key
- `EIGHT_BY_EIGHT_SENDER_NUMBER` - Your 8x8 phone number
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_ANON_KEY` - Supabase anon key
- `SUPABASE_SERVICE_KEY` - Supabase service key (optional)

### 8x8 API Integration

The system uses 8x8 Connect CPaaS API. You'll need to:

1. Get API credentials from 8x8
2. Configure webhook URL for incoming messages
3. Update the API endpoint in `routes/sendSMS.js` (currently placeholder)

## 📱 Features

### Phase 1 (Current)
- ✅ Send SMS via API
- ✅ Log messages to Supabase
- ✅ View conversation threads
- ✅ Basic chat interface

### Phase 2 (Planned)
- 📥 Receive SMS via webhook
- 🔍 Search conversations
- 📞 Call logging
- 🔗 Patient record integration

## 🔒 Security

- All messages are logged with timestamps
- Phone numbers are cleaned and validated
- Failed attempts are logged
- No modification to existing Be Well systems

## 🚧 Development Notes

1. **8x8 API**: Update the actual endpoint URL in `routes/sendSMS.js`
2. **Testing**: Use mock data in development
3. **Isolation**: This system is completely separate from main Be Well app
4. **Database**: Uses dedicated `sms_messages` table

## 📝 Database Schema

```sql
sms_messages:
- id (UUID)
- patient_id (TEXT)
- phone_number (TEXT)
- message (TEXT)
- direction ('incoming' | 'outgoing')
- timestamp (TIMESTAMPTZ)
- metadata (JSONB)
```

## 🎯 Usage

### From Patient File
```javascript
// Pass patient info to chat
window.open(`/chat.html?patient_id=${patientId}&name=${name}&phone=${phone}`);
```

### From Communications Dashboard
- Access directly at `/chat.html`
- Search for patients
- View all conversations
- Send new messages

## ⚠️ Important Notes

- This is a **standalone system**
- Does **NOT** modify any existing Be Well files
- Uses its own database table
- Has its own Express server
- Can be deployed separately

## 📞 Future Enhancements

- WebRTC calling via 8x8
- Voice transcription
- Call recordings
- SMS templates
- Bulk messaging
- Analytics dashboard