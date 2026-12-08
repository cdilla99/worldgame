import { createLocalReviewServer } from './local-review/server.mjs';

try {
  const review = await createLocalReviewServer();
  console.log('\nEarthling local review: ' + review.url);
  console.log('Sample accounts and disposable progress. Production connections blocked.');
  console.log('Keep this terminal open. Press Ctrl+C to stop.\n');
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await review.close(); process.exit(0); });
} catch (error) {
  console.error(error.code === 'EADDRINUSE' ? 'Port 4174 is already in use. Stop the previous local review server and retry.' : error.message);
  process.exitCode = 1;
}
