# Upstash Redis Keepalive Worker

A Cloudflare Worker that automatically pings your Upstash Redis databases every 6 hours to prevent them from becoming inactive and being removed by Upstash.

## Features

- 🔄 Automatic scheduled pings every 6 hours
- 🔐 Secure secret management (credentials never exposed in code)
- 📊 Support for multiple Upstash Redis databases
- 🧪 Manual testing endpoint
- 📝 Detailed logging and error reporting

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- [Cloudflare account](https://dash.cloudflare.com/sign-up)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/) installed globally or via npm

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Upstash Credentials

Instead of hardcoding your Upstash credentials in the code, you&apos;ll store them as **Cloudflare Secrets**. This keeps your credentials secure even when publishing this repository publicly.

#### For your first database:

```bash
wrangler secret put UPSTASH_URL_1
# When prompted, paste: https://close-quail-26523.upstash.io

wrangler secret put UPSTASH_TOKEN_1
# When prompted, paste: AWebAAIncDIzMzgyY2FjMmEzOGQ0ZDFhOThlNTZhM2I1ZGVlMmI4NHAyMjY1MjM
```

#### For additional databases (optional):

You can add as many databases as you need by using numbered pairs:

```bash
wrangler secret put UPSTASH_URL_2
wrangler secret put UPSTASH_TOKEN_2

wrangler secret put UPSTASH_URL_3
wrangler secret put UPSTASH_TOKEN_3

# ... and so on
```

The worker automatically detects all configured database pairs (up to 10).

### 3. Deploy to Cloudflare

```bash
npm run deploy
```

Your worker will be deployed and will automatically run every 6 hours based on the cron schedule in `wrangler.jsonc`.

## Testing

### Local Development

Start the development server with scheduled event support:

```bash
npm run dev
```

### Test the Scheduled Handler Locally

In a separate terminal, trigger the scheduled event manually:

```bash
curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"
```

### Test via Manual Ping Endpoint

You can also test by hitting the `/ping` endpoint:

```bash
curl http://localhost:8787/ping
```

This will return a JSON response showing the status of all configured databases:

```json
{
  "total": 1,
  "successful": 1,
  "failed": 0,
  "databases": [
    {
      "id": 1,
      "status": "success",
      "message": "Counter: 42"
    }
  ],
  "errors": []
}
```

### Test in Production

After deploying, you can test the production endpoint:

```bash
curl https://upstash-keepalive.YOUR-SUBDOMAIN.workers.dev/ping
```

## How It Works

1. **Scheduled Execution**: The worker runs automatically every 6 hours based on the cron trigger configured in `wrangler.jsonc`
2. **Database Detection**: On each run, it checks for configured database credentials (UPSTASH_URL_1, UPSTASH_TOKEN_1, etc.)
3. **Keepalive Ping**: For each configured database, it executes a simple `incr` command on a `keepalive:counter` key
4. **Logging**: Success and error information is logged to Cloudflare&apos;s console for monitoring

## Monitoring

To view logs and monitor your worker:

```bash
wrangler tail
```

Or view logs in the [Cloudflare Dashboard](https://dash.cloudflare.com) under Workers & Pages > your-worker > Logs.

## Configuration

### Cron Schedule

The cron schedule is configured in `wrangler.jsonc`:

```jsonc
"triggers": {
  "crons": [
    "* */6 * * *"  // Runs every 6 hours
  ]
}
```

You can modify this schedule if needed. Cron format: `minute hour day month dayOfWeek`

Examples:
- `0 */4 * * *` - Every 4 hours at minute 0
- `0 */12 * * *` - Every 12 hours at minute 0
- `0 0 * * *` - Once per day at midnight

## Security

- **Secrets are encrypted**: Cloudflare encrypts your secrets and they&apos;re never exposed in your code or logs
- **Safe for public repos**: Since credentials are stored as secrets, you can safely publish this repository
- **No hardcoded credentials**: The code never contains actual URLs or tokens

## Adding More Databases

To add a new database, simply add new secret pairs:

```bash
wrangler secret put UPSTASH_URL_4
wrangler secret put UPSTASH_TOKEN_4
```

No code changes are required! The worker automatically detects all configured database pairs on each run.

## Troubleshooting

### Secrets not working locally?

For local development, you can create a `.dev.vars` file (this file is gitignored):

```ini
UPSTASH_URL_1=https://your-database.upstash.io
UPSTASH_TOKEN_1=your-token-here
```

**Warning**: Never commit `.dev.vars` to version control!

### Worker not running on schedule?

- Ensure you&apos;ve deployed the worker: `npm run deploy`
- Check the Cloudflare Dashboard to verify the cron trigger is active
- Free tier accounts have [usage limits](https://developers.cloudflare.com/workers/platform/limits/)

### Database still getting deleted?

- Verify your secrets are set correctly: The worker should log activity
- Check worker logs to ensure it&apos;s running successfully
- Upstash&apos;s free tier policies may vary - check their documentation

## License

MIT

## Contributing

Feel free to open issues or submit pull requests!

