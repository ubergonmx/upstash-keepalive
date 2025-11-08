/**
 * Upstash Redis Keepalive Worker
 *
 * This Worker pings multiple Upstash Redis databases every 6 hours to prevent
 * them from becoming inactive and being deleted.
 *
 * Setup:
 * 1. Set your Upstash credentials as Cloudflare secrets:
 *    wrangler secret put UPSTASH_URL_1
 *    wrangler secret put UPSTASH_TOKEN_1
 *
 * 2. For additional databases, add more secret pairs:
 *    wrangler secret put UPSTASH_URL_2
 *    wrangler secret put UPSTASH_TOKEN_2
 *
 * The scheduled trigger runs every 6 hours (configured in wrangler.jsonc).
 *
 * Testing:
 * - Run `npm run dev` to start the dev server
 * - Run `curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"` to test the scheduled handler
 */

import { Redis } from '@upstash/redis/cloudflare';

export default {
	async fetch(req: Request, env: Env): Promise<Response> {
		const url = new URL(req.url);
		
		// Manual trigger endpoint for testing
		if (url.pathname === '/ping') {
			const results = await pingAllDatabases(env);
			return new Response(JSON.stringify(results, null, 2), {
				headers: { 'Content-Type': 'application/json' },
			});
		}

		const scheduledUrl = new URL(req.url);
		scheduledUrl.pathname = '/__scheduled';
		scheduledUrl.searchParams.append('cron', '* * * * *');
		return new Response(
			`Upstash Keepalive Worker\n\n` +
			`Scheduled to run every 6 hours.\n\n` +
			`Manual test: curl ${url.origin}/ping\n` +
			`Scheduled test: curl "${scheduledUrl.href}" (requires --test-scheduled flag)\n`,
			{
				headers: { 'Content-Type': 'text/plain' },
			}
		);
	},

	// The scheduled handler runs every 6 hours (configured in wrangler.jsonc)
	async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
		console.log(`Keepalive triggered at ${controller.cron}`);
		
		const results = await pingAllDatabases(env);
		
		// Log results
		console.log(`Pinged ${results.total} database(s): ${results.successful} successful, ${results.failed} failed`);
		
		if (results.errors.length > 0) {
			console.error('Errors:', results.errors);
		}
	},
} satisfies ExportedHandler<Env>;

/**
 * Pings all configured Upstash Redis databases
 */
async function pingAllDatabases(env: Env): Promise<{
	total: number;
	successful: number;
	failed: number;
	databases: Array<{ id: number; status: 'success' | 'error'; message?: string }>;
	errors: string[];
}> {
	const results = {
		total: 0,
		successful: 0,
		failed: 0,
		databases: [] as Array<{ id: number; status: 'success' | 'error'; message?: string }>,
		errors: [] as string[],
	};

	// Check for up to 10 database configurations
	for (let i = 1; i <= 10; i++) {
		const urlKey = `UPSTASH_URL_${i}` as keyof Env;
		const tokenKey = `UPSTASH_TOKEN_${i}` as keyof Env;
		
		const url = env[urlKey] as string | undefined;
		const token = env[tokenKey] as string | undefined;

		// Skip if this database is not configured
		if (!url || !token) {
			continue;
		}

		results.total++;

		try {
			const redis = new Redis({ url, token });
			
			// Use a simple ping operation to keep the database active
			// Using incr on a keepalive counter
			const count = await redis.incr('keepalive:counter');
			
			results.successful++;
			results.databases.push({
				id: i,
				status: 'success',
				message: `Counter: ${count}`,
			});
			
			console.log(`✓ Database ${i}: keepalive successful (count: ${count})`);
		} catch (error) {
			results.failed++;
			const errorMessage = error instanceof Error ? error.message : String(error);
			results.errors.push(`Database ${i}: ${errorMessage}`);
			results.databases.push({
				id: i,
				status: 'error',
				message: errorMessage,
			});
			
			console.error(`✗ Database ${i}: keepalive failed - ${errorMessage}`);
		}
	}

	if (results.total === 0) {
		console.warn('No Upstash databases configured. Please set UPSTASH_URL_1 and UPSTASH_TOKEN_1 secrets.');
	}

	return results;
}
