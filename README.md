# Ghost Coach — AI-Powered Sports Coaching Assistant

Ghost Coach is a next-generation sports coaching assistant. An athlete uploads a photo of their physical stance or posture, which is stored securely, analyzed via Google's Gemini Vision model, and translated into a structured, sport-specific coaching feedback report.

This repository implements a fully functional **Modular Monolithic Architecture** utilizing a **Spring Boot 3.5.x Java 21 REST backend** and a **Next.js 16 (App Router) TypeScript SPA frontend**.

---

## 🚀 Setup & Run (Under 5 Minutes)

### Prerequisites
*   **Java Development Kit (JDK)**: Version 21 or higher.
*   **Node.js**: Version 18.x or higher.
*   **PostgreSQL**: A running instance with a database named `ghost_coach`.

---

### 1. Backend Setup & Run (`ghost-coach-backend`)
1.  Navigate to the backend directory:
    ```bash
    cd ghost-coach-backend
    ```
2.  Configure your environment parameters. By default, the application is set to connect to:
    *   **Database URL**: `jdbc:postgresql://localhost:5432/ghost_coach`
    *   **Username / Password**: `postgres` / `postgres`
3.  Set your Gemini API Key as an environment variable (obtainable for free at [Google AI Studio](https://aistudio.google.com)):
    *   On Windows (PowerShell): `$env:GEMINI_API_KEY="your_api_key_here"`
    *   On Linux/macOS: `export GEMINI_API_KEY="your_api_key_here"`
4.  Run the application using the Maven wrapper:
    ```bash
    ./mvnw spring-boot:run
    ```
    The server will start and listen on port **`8080`**.

---

### 2. Frontend Setup & Run (`ghost-coach-frontend`)
1.  Navigate to the frontend directory:
    ```bash
    cd ../ghost-coach-frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Configure the environment variables. Ensure a `.env.local` file exists at the root of `ghost-coach-frontend` containing:
    ```env
    NEXT_PUBLIC_API_URL=http://localhost:8080
    ```
4.  Launch the Next.js development server:
    ```bash
    npm run dev
    ```
    The application will compile and become accessible at **`http://localhost:3000`**.

---

## 📐 System Architecture & Design Decisions

```mermaid
graph TD
    Client[Next.js Frontend: Port 3000] -->|REST Calls + JWT| SecurityChain[Spring Security Filter Chain]
    SecurityChain -->|Auth Routes| AuthController[Auth Controller]
    SecurityChain -->|Coaching Routes| CoachingController[Coaching Controller]
    SecurityChain -->|Chat Routes| ChatController[Chat Controller]
    
    AuthController --> AuthService[Auth Service]
    CoachingController --> CoachingService[Coaching Service]
    ChatController --> ChatService[Chat Service]
    
    CoachingService --> GeminiVisionService[Gemini Vision Service]
    ChatService --> GeminiChatService[Gemini Chat Service]
    
    GeminiVisionService -->|multimodal prompt| GeminiAPI[Google Gemini Flash API]
    GeminiChatService -->|dialogue context| GeminiAPI
    
    AuthService --> DB[(PostgreSQL Database)]
    CoachingService --> DB
    ChatService --> DB
```

### 1. Monolithic Package-by-Feature Structure
The backend is packaged strictly by feature domain (`auth`, `coaching`, `chat`, `common`) rather than by technical layers. This keeps controllers, services, repositories, and custom DTOs cohesive, decoupled, and easy to maintain or extract into microservices later.

### 2. Decoupled Spring Security & Database Models
JPA Entity definitions are kept as pure POJOs. They are completely decoupled from Spring Security interfaces (e.g. `UserDetails`). Instead, a service adapter (`CustomUserDetailsService`) handles the translation to native framework credentials on demand, keeping domain objects clean.

### 3. Database Binary Storage (`BYTEA`) for Uploaded Stances
Instead of relying on local server filesystems (which introduce cluster state issues) or configuring external cloud storage (like AWS S3), uploaded stance photos are saved directly as binary data (`BYTEA`) in PostgreSQL. They are retrieved via secure byte-streaming endpoints guarded by stateless JWT headers.

### 4. JWT & Expiry-Proof Refresh Tokens
Auth checks use short-lived Access Tokens (JWT, 1-hour expiration) and database-backed Refresh Tokens (7-day expiration). The system automatically reuses existing active Refresh Token database rows for a user on login, preventing row bloat.

---

## 🛠️ Feature-Wise Specifications & Database Schema

---

### Feature 1: Player Registration & Authentication
*   **Description:** Creates player accounts capturing metadata (FullName, Sport, Position, Age, Experience Level) to prime the AI. Users log in to receive an Access Token and a Refresh Token.
*   **Redirection Guard UX:** Home landing, login, and registration pages check auth status. Logged-in users are automatically redirected to `/dashboard` with a loading overlay, avoiding page-layout flashes.

#### 🗄️ Database Design (Tables: `users`, `refresh_tokens`)

##### `users` Table
Stores registered athlete profile metadata.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `bigint` | `PRIMARY KEY`, `GENERATED BY DEFAULT` | Unique identifier. |
| `full_name` | `varchar(255)` | `NOT NULL` | The athlete's display name. |
| `email` | `varchar(255)` | `NOT NULL`, `UNIQUE` | Registration & login email. |
| `password` | `varchar(255)` | `NOT NULL` | BCrypt encrypted password. |
| `sport` | `varchar(255)` | `NOT NULL` | Chosen sport (Cricket, Football, etc.). |
| `position` | `varchar(255)` | `NOT NULL` | Role/position within the sport. |
| `age` | `integer` | `NOT NULL` | Player's age (determines load limits). |
| `experience_level` | `varchar(255)` | `NOT NULL` | Beginner, Intermediate, or Advanced. |
| `created_at` | `timestamp` | `NOT NULL` | Entity creation timestamp. |
| `updated_at` | `timestamp` | `NOT NULL` | Entity modification timestamp. |

##### `refresh_tokens` Table
Manages user authentication refresh cycles.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `bigint` | `PRIMARY KEY`, `GENERATED BY DEFAULT` | Unique identifier. |
| `token` | `varchar(255)` | `NOT NULL`, `UNIQUE` | Secure UUID refresh token. |
| `expiry_date` | `timestamp` | `NOT NULL` | Expiry cutoff (7 days from issue). |
| `user_id` | `bigint` | `FOREIGN KEY REFERENCES users(id)` | User owner. |
| `created_at` | `timestamp` | `NOT NULL` | Creation timestamp. |
| `updated_at` | `timestamp` | `NOT NULL` | Modification timestamp. |

---

### Feature 2: Stance Upload & AI Feedback
*   **Description:** Athletes upload a technique posture photo (JPEG/PNG, max 5MB). The system invokes the Gemini Vision API using a system prompt configured with player profile settings.
*   **Coaching Report:** Returns a structured evaluation report including:
    *   **Overall Score:** A rating out of 10.
    *   **Strengths:** 2-3 aspects performed correctly.
    *   **Improvements:** 2-3 flaws explained in plain English.
    *   **Priority Fix:** The primary correction to target next.
    *   **Drill Suggestion:** A step-by-step exercise.
    *   **Confidence Level:** High, Medium, or Low.

#### 🗄️ Database Design (Tables: `coaching_sessions`, `reports`)

##### `coaching_sessions` Table
Connects uploaded images to players.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `bigint` | `PRIMARY KEY`, `GENERATED BY DEFAULT` | Unique identifier. |
| `title` | `varchar(255)` | `NOT NULL` | Custom title for the session. |
| `image_data` | `bytea` | `NOT NULL` | Raw image binary payload. |
| `image_content_type`| `varchar(50)` | `NOT NULL` | MIME type (e.g. `image/jpeg`). |
| `user_id` | `bigint` | `FOREIGN KEY REFERENCES users(id)` | Session creator. |
| `report_id` | `bigint` | `FOREIGN KEY REFERENCES reports(id)` | Linked coaching evaluation. |
| `created_at` | `timestamp` | `NOT NULL` | Upload timestamp. |
| `updated_at` | `timestamp` | `NOT NULL` | Modification timestamp. |

##### `reports` Table
Stores structured coaching feedback parsed from Gemini.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `bigint` | `PRIMARY KEY`, `GENERATED BY DEFAULT` | Unique identifier. |
| `overall_score` | `double precision`| `NOT NULL` | Rating out of 10. |
| `strengths` | `text` | `NOT NULL` | Serialized JSON array of strengths. |
| `areas_to_improve` | `text` | `NOT NULL` | Serialized JSON array of improvements. |
| `priority_fix` | `varchar(1000)`| `NOT NULL` | Critical core target. |
| `drill_suggestion` | `varchar(1500)`| `NOT NULL` | Suggested drills and steps. |
| `confidence_level` | `varchar(20)` | `NOT NULL` | Low, Medium, or High. |
| `raw_report_json` | `text` | `NULL` | Full raw JSON feedback string. |
| `created_at` | `timestamp` | `NOT NULL` | Generation timestamp. |
| `updated_at` | `timestamp` | `NOT NULL` | Modification timestamp. |

---

### Feature 3: Session History
*   **Description:** Displays chronological lists of past uploads with thumbnails, overall scores, and priority fixes.
*   **Paginated Index:** Implements server-side pagination (`GET /api/sessions?page=0&size=10`) using a custom `PaginatedResponse` DTO wrapper containing page numbers, total elements, and records lists.
*   **Secure Image Render:** Image bytes are retrieved via secure requests carrying the JWT header, converted to client blob URLs, and displayed without public folder exposure.

---

### Feature 4: AI Improvement Chat
*   **Description:** Allows users to ask technical questions about their posture analysis report.
*   **Sliding Message Window:** Feeds the last 10 messages from the database as chat context to restrict context token costs.
*   **Multimodal Chat Memory:** Includes the stance image directly in the chat prompt payload, allowing the AI to visual-reference the posture throughout the chat.
*   **Graceful 503 Fallbacks:** If the Gemini API hits a rate limit or a 503 error, the system catches the exception. The user's query is successfully saved, and the coach replies inline explaining the high demand instead of crashing the thread.
*   **Inline React Markdown Renderer:** Custom regex-based component formats the coach's bullet lists, bold text, headers, and spacing without requiring external HTML rendering dependencies.

#### 🗄️ Database Design (Tables: `chats`, `chat_messages`)

##### `chats` Table
Groups messages into conversations.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `bigint` | `PRIMARY KEY`, `GENERATED BY DEFAULT` | Unique identifier. |
| `title` | `varchar(255)` | `NOT NULL` | Chat name (derived from 1st message). |
| `session_id` | `bigint` | `FOREIGN KEY REFERENCES coaching_sessions(id)`| Linked session. |
| `created_at` | `timestamp` | `NOT NULL` | Thread start timestamp. |
| `updated_at` | `timestamp` | `NOT NULL` | Modification timestamp. |

##### `chat_messages` Table
Individual dialogue items.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `bigint` | `PRIMARY KEY`, `GENERATED BY DEFAULT` | Unique identifier. |
| `sender` | `varchar(20)` | `NOT NULL` | `'player'` or `'coach'`. |
| `message_text` | `text` | `NOT NULL` | Text body of the message. |
| `chat_id` | `bigint` | `FOREIGN KEY REFERENCES chats(id)` | Parent chat session. |
| `created_at` | `timestamp` | `NOT NULL` | Message timestamp. |
| `updated_at` | `timestamp` | `NOT NULL` | Modification timestamp. |

---

### Feature 5: Session Comparison
*   **Description:** Displays technical progress side-by-side.
*   **Selectable Sessions:** Players pick any two past sessions (e.g. Session A from last week, Session B from today) to review score progression, compare technical metrics, check priority changes, and coordinate drills.

---

## 🧠 AI Prompt Engineering & LLM Integration

### 1. Vision Analysis Prompt (Feature 2)
The prompt constructs a structured system instruction utilizing the athlete's metadata:
```text
System Prompt:
You are an expert sports coach specializing in {User.Sport}.
Analyze this stance/technique image for an athlete with the following profile:
- Name: {User.FullName}
- Role/Position: {User.Position}
- Age: {User.Age}
- Experience Level: {User.ExperienceLevel}

Provide an accurate, highly specific analysis targeting their demographic.
You must return your feedback in a strict JSON format conforming to the schema layout:
{
  "overallScore": 8.2,
  "strengths": ["Strength 1", "Strength 2"],
  "areasToImprove": ["Area 1", "Area 2"],
  "priorityFix": "Core single priority correction...",
  "drillSuggestion": "Specific drill recommendations...",
  "confidenceLevel": "High"
}
```

### 2. Follow-Up Chat Prompt (Feature 4)
The chat prompt feeds the raw JSON report from the database and player details to ensure the coach remains context-aware:
```text
System Prompt:
You are an expert sports coach specializing in {User.Sport}.
You are holding a follow-up conversation with the athlete {User.FullName} (Position: {User.Position}, Level: {User.ExperienceLevel}, Age: {User.Age}).
Below are the details of the player's recent posture/technique analysis session:
--- POSTURE ANALYSIS REPORT ---
{Report.RawReportJson}
-------------------------------

Provide detailed, specific, and actionable advice to help them address the priority correction, perform the drill correctly, or warm up properly.
Tailor all terms, tips, and exercises specifically to the sport of {User.Sport}.
Keep your answers concise, practical, and highly encouraging.
```

---

## 🔮 Future Roadmap (What We Would Build Next)

If this were a real-world production application, here are the core features and scaling enhancements we would prioritize next:

1. **Cloud Object Storage (S3 / GCS) & CDN Integration**:
   - Instead of storing heavy image bytes as binary payloads (`BYTEA`) directly in the PostgreSQL database, migrate to a dedicated object store (like AWS S3 or Google Cloud Storage). Save only the secure, pre-signed URLs in the database and serve them via a CDN (like Cloudflare) for minimal latency and database size control.

2. **Computer Vision Pose Annotations (Overlay Canvas)**:
   - Integrate pose-estimation models (like Google MediaPipe or YOLOv8-pose) to detect joints, limbs, and postural coordinates in the uploaded stance. Overlay skeleton lines and angles directly onto the image in the browser using HTML5 Canvas, pointing out precise mechanical flaws visually.

3. **Asynchronous Analysis Work Queue**:
   - Stance photo uploading and Vision API processing take several seconds. To prevent blocking the main HTTP thread pool, handle the analysis asynchronously using a task queue (like RabbitMQ or Celery) and notify the player via WebSockets or Server-Sent Events (SSE) once the report compiles.

4. **Athlete Analytics & Progression Metrics**:
   - Build a dashboard telemetry tracker. Display interactive charts (using Chart.js or Recharts) showing the player's overall score progress over time, highlighting performance trends, technical improvements, and coaching drill compliance statistics.



