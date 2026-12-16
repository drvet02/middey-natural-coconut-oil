import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

let apiKey = process.env.SHIPBUBBLE_API_KEY;
let envFile = '';
let envText = '';

for (const candidate of ['.env.local', '.env']) {
  try {
    const candidateText = await readFile(path.join(process.cwd(), candidate), 'utf8');
    const keyLine = candidateText.match(/^\s*SHIPBUBBLE_API_KEY\s*=\s*(.*)\s*$/m);
    if (!apiKey && keyLine) apiKey = keyLine[1].trim().replace(/^(["'])(.*)\1$/, '$2');
    if (apiKey && (keyLine || process.env.SHIPBUBBLE_API_KEY)) {
      envFile = candidate;
      envText = candidateText;
      break;
    }
  } catch {
    // Try the other supported local environment file.
  }
}

if (!apiKey || /replace_me|your_/i.test(apiKey)) {
  console.error('Add your Shipbubble sandbox API key to .env.local or .env, then run this command again.');
  process.exit(1);
}

if (!envFile) {
  envFile = '.env.local';
  try { envText = await readFile(path.join(process.cwd(), envFile), 'utf8'); }
  catch { envText = ''; }
}

const input = createInterface({ input: stdin, output: stdout });

try {
  console.log('Enter the actual address couriers should collect from in Badagry. These details are sent to Shipbubble for validation.');
  const name = (await input.question('Sender / business name: ')).trim();
  const email = (await input.question('Dispatch email: ')).trim();
  const phone = (await input.question('Dispatch phone (include country code, e.g. +234): ')).trim();
  const address = (await input.question('Full street address, area, Badagry, Lagos, Nigeria: ')).trim();

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !/^[+()\d\s-]{7,30}$/.test(phone) || address.length < 10) {
    console.error('Please enter a business name, valid email and phone, and a full street address.');
    process.exitCode = 1;
  } else {
    console.log('\nShipbubble includes 50 free address validations; successful validations after that cost ₦5 each.');
    const confirm = (await input.question('Send these details to Shipbubble now? (y/N): ')).trim().toLowerCase();
    if (!['y', 'yes'].includes(confirm)) {
      console.log('Cancelled. Nothing was sent and .env was not changed.');
    } else {
      const response = await fetch('https://api.shipbubble.com/v1/shipping/address/validate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ name, email, phone, address }),
      });
      const result = await response.json().catch(() => null);
      const addressCode = Number(result?.data?.address_code);

      if (!response.ok || result?.status !== 'success' || !Number.isSafeInteger(addressCode) || addressCode < 1) {
        console.error(`Shipbubble could not validate this address: ${result?.message || `HTTP ${response.status}`}`);
        if (Array.isArray(result?.errors) && result.errors.length) console.error(result.errors.join('\n'));
        process.exitCode = 1;
      } else {
        const assignment = `SHIPBUBBLE_SENDER_ADDRESS_CODE=${addressCode}`;
        if (/^\s*SHIPBUBBLE_SENDER_ADDRESS_CODE\s*=.*$/m.test(envText)) {
          envText = envText.replace(/^\s*SHIPBUBBLE_SENDER_ADDRESS_CODE\s*=.*$/m, assignment);
        } else {
          envText = `${envText.replace(/\s*$/, '')}\n${assignment}\n`;
        }
        await writeFile(path.join(process.cwd(), envFile), envText, 'utf8');
        console.log(`\nValidated pickup: ${result.data.formatted_address || address}`);
        console.log(`Saved SHIPBUBBLE_SENDER_ADDRESS_CODE=${addressCode} to ${envFile}`);
        console.log('Restart the dev server before requesting delivery rates again.');
      }
    }
  }
} catch (error) {
  console.error(`Could not validate the address: ${error.message}`);
  process.exitCode = 1;
} finally {
  input.close();
}
