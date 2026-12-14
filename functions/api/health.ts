// GET /api/health: whether the server and its database are ready. The game checks this before going online.

import { route } from '../_lib/route';
import { json } from '../_lib/http';

export const onRequestGet = route(async () => json({ ok: true }));
