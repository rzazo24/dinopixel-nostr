// The whole game on this computer: http://localhost:8080 with its API, a database in memory and NO relays (nothing is published).
import { startSite } from '../tests/lib.mjs';
const port = Number(process.argv[2] || 8080);
await startSite(port);
console.log('http://localhost:' + port + '  (scores last until you stop it)');
