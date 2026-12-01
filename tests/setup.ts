// The simulation tests are long and synchronous. A breath between tests lets the
// test runner's worker answer its messages, so a file whose tests together run past
// a minute doesn't time out talking to the runner.
import { beforeEach } from 'vitest';

beforeEach(() => new Promise<void>((r) => setTimeout(r, 0)));
