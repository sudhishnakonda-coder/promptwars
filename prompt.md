# MASTER PROMPT — AI-Powered Lost & Found Assistant

## 1. Role

Act as an expert Full-Stack Developer, AI Engineer, and UI/UX Designer.

Build a simple, fully functional, responsive AI-powered Lost & Found application named **ReFind AI**.

## 2. Project Goal

Develop an AI-powered platform that helps users recover lost belongings by intelligently matching lost-item reports with found-item reports using images, descriptions, locations, and dates.

Use Google Gemini AI to analyse items, identify potential matches, and generate ownership verification questions.

## 3. Mandatory Features

### Authentication
- User registration.
- User login and logout.
- JWT authentication.
- Protected dashboard.

### Report Lost Item
- Enter item name and category.
- Enter item description.
- Enter last known location.
- Select date of loss.
- Upload or paste an item photograph (optional).
- Submit and save the report.

### Report Found Item
- Upload or paste an item photograph.
- Enter item name and description.
- Select category.
- Enter found location and date.
- Add private identifying details for ownership verification.
- Submit and save the report.

### AI Image Analysis
Use Gemini AI to:
- Identify the item.
- Detect colour, category, and visible characteristics.
- Automatically generate an item description.
- Suggest improvements to the report.

### AI Matching
Automatically compare lost and found reports based on:
- Images and visual characteristics.
- Item descriptions.
- Category.
- Location.
- Date.

Display:
- Potential matching items.
- Match score from 0 to 100.
- Reason for matching.
- Claim Item button.

### Ownership Verification
- Generate 2–3 verification questions using private item details.
- Allow the claimant to submit answers.
- Use AI to evaluate the answers.
- Allow the finder to approve or reject the claim.
- Never reveal expected answers to the claimant.

### Notifications
- Notify users when a potential match is found.
- Notify finders when someone claims an item.
- Notify claimants when a claim is approved or rejected.

### History
- Display previously submitted reports.
- Display previous AI analyses.
- Display claim status.
- Display recovered items.

## 4. Technology Stack

### Frontend
- React.js
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React Icons

### Backend
- Node.js
- Express.js
- JWT
- bcrypt
- Multer
- Zod

### Database
- Replit PostgreSQL
- `pg` package

### AI Integration
- Google Gemini API
- Official `@google/genai` SDK

## 5. Application Pages

| Route | Page |
|---|---|
| `/` | Landing Page |
| `/login` | Login |
| `/register` | Registration |
| `/dashboard` | Dashboard |
| `/report-lost` | Report Lost Item |
| `/report-found` | Report Found Item |
| `/matches` | AI Matches |
| `/claims` | Ownership Claims |
| `/history` | Report History |
| `/notifications` | Notifications |

## 6. UI/UX Design

Create a clean, minimal, modern interface.

### Colour Palette

- Primary: `#2563EB`
- Accent: `#10B981`
- Background: `#F8FAFC`
- Cards: `#FFFFFF`
- Text: `#1E293B`

### Design Requirements

- Use Inter or Poppins font.
- Responsive sidebar navigation.
- Rounded cards and subtle shadows.
- Simple and attractive forms.
- Image upload with preview.
- Loading indicators during AI processing.
- Success and error notifications.
- Mobile-friendly layout.
- Avoid unnecessary animations and complex designs.

### Dashboard

Display four statistic cards:

- Lost Items
- Found Items
- Potential Matches
- Recovered Items

Include two main action buttons:

- Report Lost Item
- Report Found Item

Display recent reports and potential matches below the cards.

## 7. User Flow

1. User registers or logs in.
2. User reports a lost or found item.
3. Gemini AI analyses the uploaded image and description.
4. Report is saved in PostgreSQL.
5. AI compares the report with existing opposite-type reports.
6. Potential matches are displayed.
7. Relevant users receive notifications.
8. User claims a matching item.
9. AI generates ownership verification questions.
10. User submits answers.
11. Finder reviews the AI recommendation and approves or rejects the claim.
12. Users coordinate the handover.
13. Finder and claimant confirm recovery.
14. Item status changes to Recovered.

## 8. Item Categories

- Electronics
- ID Cards
- Wallets and Bags
- Books and Stationery
- Keys
- Clothing
- Accessories
- Documents
- Others

## 9. Database Schema

Create the following PostgreSQL tables.

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE items (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    item_name VARCHAR(100) NOT NULL,
    report_type VARCHAR(10) NOT NULL
        CHECK (report_type IN ('lost', 'found')),
    category VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(200) NOT NULL,
    item_date DATE NOT NULL,
    image_data BYTEA,
    image_mime_type VARCHAR(50),
    private_details TEXT,
    ai_analysis JSONB,
    status VARCHAR(20) DEFAULT 'open'
        CHECK (status IN ('open', 'matched', 'recovered')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE matches (
    id SERIAL PRIMARY KEY,
    lost_item_id INTEGER NOT NULL REFERENCES items(id),
    found_item_id INTEGER NOT NULL REFERENCES items(id),
    match_score INTEGER NOT NULL
        CHECK (match_score BETWEEN 0 AND 100),
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (lost_item_id, found_item_id)
);

CREATE TABLE claims (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES matches(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    questions JSONB,
    answers JSONB,
    ai_feedback TEXT,
    status VARCHAR(20) DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
    finder_confirmed BOOLEAN DEFAULT FALSE,
    claimant_confirmed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (match_id, user_id)
);

CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

Store compressed images directly in PostgreSQL to avoid requiring an additional storage service.

## 10. Backend API Routes

### Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Items

- `POST /api/items`
- `GET /api/items`
- `GET /api/items/my-items`
- `GET /api/items/:id`
- `PUT /api/items/:id`
- `DELETE /api/items/:id`
- `GET /api/items/:id/image`

### AI

- `POST /api/ai/analyze-image`
- `POST /api/ai/improve-description`

### Matches

- `GET /api/matches`
- `POST /api/matches/find/:itemId`

### Claims

- `POST /api/claims`
- `GET /api/claims`
- `POST /api/claims/:id/verify`
- `PATCH /api/claims/:id/status`
- `POST /api/claims/:id/confirm`

### Notifications

- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`

## 11. Gemini AI Configuration

Install the official SDK.

```bash
npm install @google/genai
```

Configure Gemini on the backend.

```javascript
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

export default ai;
```

Use the model configured in `GEMINI_MODEL`.

Keep the API key on the server only.

## 12. AI System Prompt

You are ReFind AI, an intelligent Lost & Found Assistant.

Your responsibilities are to:

- Analyse item photographs.
- Identify visible item characteristics.
- Generate accurate descriptions.
- Compare lost and found items.
- Identify potential matches.
- Generate ownership verification questions.
- Evaluate ownership verification answers.

Do not invent item details.

Do not expose private ownership information.

Do not request passwords, PINs, or sensitive identification numbers.

Do not confirm ownership automatically.

Always return structured JSON responses when requested.

## 13. AI Prompts and JSON Responses

### Image Analysis Prompt

Analyse the uploaded item photograph and identify its name, category, colour, visible characteristics, and description.

Return JSON in the following format:

```json
{
  "itemName": "Black Backpack",
  "category": "Wallets and Bags",
  "color": "Black",
  "features": [
    "Two compartments",
    "Silver zipper"
  ],
  "description": "A black backpack with two compartments and silver zippers."
}
```

### Item Matching Prompt

Compare the lost-item report with the found-item report using their descriptions, images or extracted visual features, category, location, and date.

Return:

```json
{
  "matchScore": 90,
  "isMatch": true,
  "reason": "Both items have similar colours, descriptions and locations."
}
```

Use the following match classifications:

- 85–100: High match.
- 70–84: Medium match.
- Below 70: Low match.

Only notify users about matches scoring 70 or above.

A match score indicates similarity, not proof of ownership.

### Ownership Verification Prompt

Generate 2–3 questions based on the private identifying details of the found item.

Return:

```json
{
  "questions": [
    "What is the colour of the inner compartment?",
    "Describe any distinctive mark on the item."
  ]
}
```

If private evidence is insufficient, require manual verification.

### Verification Evaluation Prompt

Compare the user's answers with the private item details and provide a recommendation.

Return:

```json
{
  "verificationScore": 85,
  "recommendation": "REVIEW_FOR_APPROVAL",
  "feedback": "The answers are consistent with the available item details."
}
```

Final approval must be performed by the finder.

All JSON values above are examples. Generate actual responses using Gemini.

## 14. Simple Agentic Workflow

Implement three AI service modules:

### Image Analysis Agent
Analyses uploaded photographs and generates descriptions.

### Matching Agent
Automatically compares newly submitted reports with existing reports and creates potential matches.

### Verification Agent
Generates ownership questions and evaluates answers.

Connect these agents through backend service functions.

When a new report is submitted, automatically execute the matching process and create notifications.

Limit matching to relevant, open, opposite-type reports.

No external agent framework or complex orchestration system is required.

## 15. Validation and Security

- Validate form inputs using Zod.
- Hash passwords using bcrypt.
- Protect backend routes using JWT.
- Use parameterized SQL queries.
- Allow only JPEG, PNG, and WebP images.
- Limit image size to 5 MB.
- Validate actual image file contents.
- Keep private verification details server-side.
- Do not publicly display sensitive ID card photographs.
- Users can edit or delete only their own reports.
- Users can access only their own claims and notifications.
- Validate all AI-generated JSON.
- Prevent multiple approved claims for the same found item using database transactions and constraints.
- Apply rate limits to authentication and AI endpoints.

## 16. Environment Variables

Create a `.env.example` file.

```env
PORT=3000
DATABASE_URL=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
JWT_SECRET=
```

Use Replit Secrets to configure actual credentials.

Verify that the selected Gemini model is available.

Never expose secret keys in frontend code.

## 17. Folder Structure

```text
refind-ai/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── context/
│   │   ├── App.jsx
│   │   └── index.css
│   └── package.json
│
├── server/
│   ├── config/
│   │   ├── db.js
│   │   └── gemini.js
│   ├── routes/
│   ├── controllers/
│   ├── middleware/
│   ├── services/
│   │   ├── imageAnalysis.js
│   │   ├── matching.js
│   │   └── verification.js
│   ├── schema.sql
│   ├── server.js
│   └── package.json
│
├── .env.example
├── .gitignore
└── README.md
```

## 18. Implementation Phases

### Phase 1
Set up React, Tailwind CSS, Express, and PostgreSQL.

### Phase 2
Implement authentication and dashboard.

### Phase 3
Implement lost and found item reporting with image uploads.

### Phase 4
Integrate Gemini image analysis and automatic matching.

### Phase 5
Implement ownership verification, notifications, and recovery confirmation.

### Phase 6
Implement report history, test all features, fix errors, and prepare deployment.

## 19. Acceptance Criteria

The application must allow users to:

- Register and log in.
- Report lost and found items.
- Upload or paste photographs.
- Receive real AI-generated item descriptions.
- Discover potential matches automatically.
- Verify ownership through AI-generated questions.
- Approve or reject claims.
- Receive notifications.
- View previous reports and analyses.
- Confirm item recovery.

All records must persist in PostgreSQL.

All buttons, forms, routes, and AI integrations must work correctly.

## 20. Final Instruction

Build the complete ReFind AI application using the above requirements.

Keep the application simple, minimal, beginner-friendly, and visually attractive.

Do not introduce unnecessary features, complex architecture, or additional frameworks.

Use real Gemini API integration and PostgreSQL database operations.

Do not use fake AI responses or placeholder functionality.

Test the complete lost-and-found workflow.

Provide a README containing setup instructions, environment variables, and commands to run the application.

**Start building the application now.**