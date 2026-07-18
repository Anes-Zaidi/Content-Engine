/**
 * CLI: topic -> a validated ContentDocument JSON, written to
 * src/content/generated/, ready to feed straight into `npm run render`.
 *
 * Usage: npm run write -- "<topic>" [--template=threeMistakes|superset] [--out=filename.json]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { writeScript, type AnthropicClientLike } from '../src/scriptwriter/writeScript.ts';
import { createOpenRouterClient } from '../src/scriptwriter/openRouterClient.ts';
import type { ScriptTemplate } from '../src/scriptwriter/prompt.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '..', 'src', 'content', 'generated');

function parseArgs(argv: string[]): { topic: string; template: ScriptTemplate; outFile?: string } {
  const [topic, ...rest] = argv;
  if (!topic) {
    console.error('Usage: npm run write -- "<topic>" [--template=threeMistakes|superset] [--out=filename.json]');
    process.exit(1);
  }

  const templateFlag = rest.find((arg) => arg.startsWith('--template='))?.split('=')[1];
  const template = (templateFlag ?? 'threeMistakes') as ScriptTemplate;
  if (!['threeMistakes', 'superset'].includes(template)) {
    console.error(`Invalid --template value "${template}" — expected threeMistakes or superset`);
    process.exit(1);
  }

  const outFile = rest.find((arg) => arg.startsWith('--out='))?.split('=')[1];
  return { topic, template, outFile };
}

/** OpenRouter preferred when both are set — it's what's actually configured
 * to work in this project today (GPT-OSS-120B); direct Anthropic stays
 * supported for whoever has a real console.anthropic.com key instead. */
function createClient(): AnthropicClientLike {
  if (process.env.OPENROUTER_API_KEY) {
    console.log(`Using OpenRouter (${process.env.OPENROUTER_MODEL ?? 'openai/gpt-oss-120b'})`);
    return createOpenRouterClient();
  }
  if (process.env.ANTHROPIC_API_KEY) {
    console.log('Using Anthropic directly');
    return new Anthropic();
  }
  console.error(
    'Set OPENROUTER_API_KEY (openrouter.ai/keys) or ANTHROPIC_API_KEY (console.anthropic.com) in your environment.',
  );
  process.exit(1);
}

async function main() {
  const { topic, template, outFile } = parseArgs(process.argv.slice(2));
  const client = createClient();

  console.log(`Writing a "${template}" script for: ${topic}`);
  const doc = await writeScript(topic, template, client);

  mkdirSync(OUT_DIR, { recursive: true });
  const fileName = outFile ?? `${doc.id}.json`;
  const outPath = join(OUT_DIR, fileName);
  writeFileSync(outPath, `${JSON.stringify(doc, null, 2)}\n`, 'utf-8');

  console.log(`Wrote ${outPath}`);
  console.log(`Scenes: ${doc.scenes.map((s) => `${s.id} (${s.sceneType})`).join(', ')}`);
  console.log(`\nRender it with:\n  npm run render -- ${outPath.replace(/\\/g, '/')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
