# Deploy readiness

A live link is optional; the repository must also work locally without one. No deployment has been performed by this guide.

One option is a Docker host that supports Node 20 images, HTTPS and persistent service processes. Build the root Dockerfile and route public HTTPS traffic to container port 3000. Configure any optional secrets in the host's environment dashboard, never in the repository. No environment variable is required for keyless operation. If using Sarvam, set `SARVAM_API_KEY` on the server and optionally the model variables and `DIAGNOSE_PROVIDER`; see `.env.example`. Set `NEXT_PUBLIC_ENABLE_GU` at image build time to enable experimental Gujarati. Keep the API key out of client-side variables.

Microphone access on phones generally requires a secure context such as HTTPS. The speech API rate limit is in memory, per instance, and resets on restart; it is not a shared distributed limit. Sessions and teacher labels live in each user's browser localStorage, not a shared server database; a different device or browser will not see them. See [privacy and limits](PRIVACY_AND_LIMITS.md).

## Post-deploy checks

- Open the HTTPS link on a phone.
- Test the microphone after granting permission.
- Test the clearly labelled Demo voices.
- Open `/api/config` and check that the configured providers are shown without key material.
