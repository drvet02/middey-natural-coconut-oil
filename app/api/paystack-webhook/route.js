import legacyHandler from '../../../legacy-api/paystack-webhook.js';
import { adaptLegacyHandler } from '../_legacy-adapter';

export const runtime = 'nodejs';
export const GET = adaptLegacyHandler(legacyHandler);
export const POST = adaptLegacyHandler(legacyHandler);
