# Zero-Cost Infrastructure Options for Elise Learns

## Recommendation

For a bootstrap budget of zero, keep Whisper and NeuTTS on the existing Windows computer and use free cloud services only for structured progress recovery and small audio backups. Do not put the model processes on a free serverless runtime.

The recommended first architecture is:

```text
React frontend (Vercel or local)
        |
        v
FastAPI sync API on Render Free, with sleep accepted
        |
        +--> Neon Free Postgres for milestones, observations, plans, and sync metadata
        |
        +--> Cloudflare R2 Standard for parent recordings and small media files

Whisper/Faster-Whisper + NeuTTS
        |
        +--> Run locally on the Windows computer at first
```

This gives the project cross-device progress recovery without paying for a model server. When the computer is available, local STT/TTS can handle private voice work. When it is unavailable, the app falls back to computer speech and records observations for later synchronization.

## What the current code tells us

The current backend is FastAPI with Motor/MongoDB, Piper TTS, and manual sync endpoints. The frontend stores progress in localStorage and parent clips in IndexedDB. The main sync flow currently sends one progress/settings payload and sends each audio clip as Base64 JSON. Milestones and observations use additional localStorage keys and a second sync path. This means recovery is not yet complete: the next storage change should first unify all progress data under one stable family/child identity and versioned record format.

The existing `render.yaml` already targets a Render Free Python service. This is suitable for a lightweight API, but not for reliable model inference. Render Free services sleep after 15 minutes without inbound traffic, take about a minute to wake, and have an ephemeral filesystem. Render states that free Postgres databases expire after 30 days, so Render Postgres should not be used as the permanent recovery database.

The backend `.env` file currently contains a MongoDB connection string that appears to include live credentials. Those credentials should be rotated immediately and the secret should be moved to deployment environment variables. The connection string should not be committed to GitHub.

## Database options

### Neon Free Postgres

Neon is the simplest database replacement for the current MongoDB persistence layer if we want to keep a conventional backend. Its current Free plan is permanent and does not require a credit card. The documented allowances include 1 GB of Postgres storage per project, 100 compute-hours per project, 20 GB of total free storage across the account, and 5 GB of public network transfer per project. It scales to zero after inactivity, so the first request after a quiet period may be slower. Neon supports serverless HTTP queries, which is useful for small APIs and edge runtimes.

Neon is the best fit for the application’s structured data:

- caregiver and child profiles
- curriculum targets
- milestones
- observations
- weekly plans
- sync versions and timestamps
- consent and voice-profile metadata

Audio should not be stored as Base64 in Postgres.

### Cloudflare D1

D1 is also viable for structured progress data if we are willing to replace or supplement the FastAPI persistence code with a Cloudflare Worker. The current free allowances are 5 million rows read per day, 100,000 rows written per day, and 5 GB of total storage. D1 has no data-transfer charge. It is a good fit for small relational data, but it requires a JavaScript/TypeScript Worker API or a separate service that calls the Worker.

D1 is attractive for a Cloudflare-only future architecture, but Neon requires less change to the existing Python backend.

## Object storage options

### Cloudflare R2 Standard

R2 is a strong free-tier fit for parent recordings. The current Standard free allowance is 10 GB-month of storage, 1 million Class A operations, and 10 million Class B operations per month. Egress is free. The recordings should be stored as private objects with unpredictable IDs, never as public files.

The backend should issue authenticated upload and download requests. The database should store only object keys and metadata such as:

- caregiver profile
- duration
- sample rate
- transcript
- created time
- checksum
- deletion status

The current Base64-in-MongoDB approach should be retired because it increases database size and makes synchronization inefficient.

## FastAPI hosting

### Render Free

Render Free can host the existing FastAPI sync API for development and light personal use. It will sleep after inactivity, wake slowly, and lose local filesystem changes on restart. That is acceptable if all durable data is in Neon and R2.

It is not suitable for holding voice models or relying on local files. It is also not suitable for Render Free Postgres as a long-term backup because that database expires after 30 days.

### Cloudflare Workers

Workers Free is suitable for a small API gateway, authentication checks, rate limiting, and signed R2 URLs. It includes 100,000 requests per day and 10 ms CPU time per invocation. That is enough for a small family application, but 10 ms is not enough to run Python model inference.

A future Cloudflare-first architecture could use Workers + D1 + R2, but it would require rewriting the current persistence endpoints in TypeScript or introducing a Worker gateway in front of FastAPI.

## STT and TTS infrastructure

### STT: Whisper/Faster-Whisper

The local Whisper folder is well suited for private parent-recording transcription. Keep transcription local initially. The current Python adapter uses Faster-Whisper with the `base.en` model, CPU, and int8 inference. That is adequate for short parent recordings. Larger models can be tested later, but they will use more memory and increase latency.

STT should be used to create and verify the reference transcript for the parent’s voice sample. It is not the voice-cloning system itself.

### TTS: NeuTTS

The local NeuTTS folder is the stronger candidate for parent-voice generation. It accepts reference audio and reference text and can create new speech in the reference speaker’s style. Keep the service local while the feature is being validated.

The current wrapper needs correction: `encode_reference()` accepts the audio path only, while `infer()` receives the generated text, reference codes, and reference transcript. The wrapper currently passes the transcript to `encode_reference()` as an extra argument.

A local service also avoids sending a parent’s recording to ElevenLabs or another third party. The browser should call the existing FastAPI backend, and the backend should call the local NeuTTS process through a private localhost endpoint or an in-process adapter.

## Why not free cloud model hosting?

Free web hosts are generally acceptable for a small API but not for persistent STT/TTS inference. Model services need memory, warm model processes, predictable CPU time, and durable reference files. Free services commonly sleep, have ephemeral disks, restrict CPU time, or require paid plans for private ML containers.

Hugging Face Spaces is useful for demonstrations, but its current documentation says that Gradio and Docker Spaces require a paid plan for creation, with a limited ZeroGPU exception for personal accounts. Free hardware also sleeps and has non-persistent disk. It should not be the recovery system for private family recordings.

## Zero-cost phased plan

### Phase 1: reliable recovery without AI cloning

1. Replace the exposed MongoDB credential and move secrets out of `.env`.
2. Add one stable family/child identity.
3. Store milestones, observations, age, plans, and settings in Neon.
4. Store audio objects in R2 or continue IndexedDB temporarily.
5. Add automatic retry and an offline sync queue.
6. Add export/import of a complete JSON progress backup.
7. Keep exact parent phrase clips local and synchronized only when the parent enables sync.

### Phase 2: private local voice services

1. Fix and test the NeuTTS wrapper.
2. Add local STT transcription for reference recordings.
3. Convert browser recordings to mono 16 kHz WAV before encoding.
4. Cache encoded parent reference codes locally.
5. Add local AI parent voice as an explicit opt-in setting.
6. Use the priority order: exact parent clip, local cloned parent voice, device voice, optional cloud voice.

### Phase 3: optional cloud inference later

Only when the application needs access from devices that cannot reach the home computer should we consider a paid or sponsored model host. At that point, the same FastAPI interface can be moved to a proper CPU/GPU service without changing the frontend contract.

## Final conclusion

The best zero-budget path is not an all-cloud stack. It is a hybrid: Neon or D1 for small structured recovery data, R2 for audio objects, Render Free only for a lightweight API, and Whisper/NeuTTS kept local. This avoids monthly cost, preserves privacy, and gives the project a route to cross-device recovery without prematurely committing to an unreliable free model host.

## Sources

- Neon pricing and free plan: https://neon.com/pricing
- Neon serverless driver: https://neon.com/docs/serverless/serverless-driver
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Cloudflare D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Render free services: https://render.com/docs/free
- Hugging Face Spaces overview: https://huggingface.co/docs/hub/spaces-overview
