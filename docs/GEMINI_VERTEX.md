# Gemini: Vertex AI vs Google AI Studio

This project supports **both**:

| Mode | When to use | Environment variables |
|------|-------------|------------------------|
| **Vertex AI** | Hackathon / production on **Google Cloud**; billing + Vertex AI API enabled | `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION`, auth via **service account** or `gcloud auth application-default login` |
| **Google AI Studio** | Quick dev with an **API key** from [AI Studio](https://aistudio.google.com/apikey) | `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) |

**Auto-detection:** If `GOOGLE_CLOUD_PROJECT` is set → Vertex. Else if `GEMINI_API_KEY` / `GOOGLE_API_KEY` is set → AI Studio.

Override with `GEMINI_PROVIDER=vertex` or `GEMINI_PROVIDER=studio`.

## Vertex AI setup (summary)

1. Create or pick a **GCP project**.
2. Enable **Vertex AI API** (`aiplatform.googleapis.com`).
3. Create a **service account** with role **Vertex AI User** (or broader for demos).
4. Download **JSON key**; on Windows set:
   ```text
   GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\key.json
   ```
5. In `server/.env`:
   ```env
   GOOGLE_CLOUD_PROJECT=your-project-id
   GOOGLE_CLOUD_LOCATION=us-central1
   GEMINI_PROVIDER=vertex
   GEMINI_MODEL=gemini-1.5-flash
   ```

**Note:** A “Gemini API key” from AI Studio is **not** the same as Vertex credentials. For Vertex you use **GCP project + ADC** (service account or `gcloud` user credentials).

## API

- `POST /api/ai/enrich/:residentId` — returns `{ resident_id, enrichment }` (does not update the DB).
- UI: **Edit resident** drawer → **Get AI suggestions** → **Apply…** → **Save**.

## Model name

Set `GEMINI_MODEL` if your region supports a different default (e.g. `gemini-2.0-flash-001` on Vertex). See [Vertex AI model versions](https://cloud.google.com/vertex-ai/generative-ai/docs/learn/model-versions).

## OpenAI fallback

If **Gemini fails** (rate limit, timeout, misconfiguration), the server tries **OpenAI** when `OPENAI_API_KEY` is set in `server/.env`:

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini   # optional; default is gpt-4o-mini
```

**Behavior:**
- Gemini configured: try Gemini first → on error, fall back to OpenAI.
- OpenAI only: use OpenAI directly (no Gemini required).
- Neither: error asking you to configure one or both.
