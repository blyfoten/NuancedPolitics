const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const DEFAULT_TIMEOUT_MS = parseInt(process.env.AI_CLI_TIMEOUT_MS, 10) || 90000;

const KNOWN_EFFORTS = ['low', 'medium', 'high'];

const PROVIDER_SUGGESTED_MODELS = {
  auto: [''],
  agy: ['', 'gemini-2.5-flash', 'gemini-2.5-pro'],
  claude: ['', 'haiku', 'sonnet', 'opus']
};

/**
 * Resolve a CLI binary path by checking explicit env overrides, PATH,
 * and common user binary directories (e.g. ~/.local/bin).
 */
function findBinary(name, envOverride) {
  if (envOverride && isExecutable(envOverride)) {
    return envOverride;
  }

  const pathDirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  const extraDirs = [
    path.join(os.homedir(), '.local', 'bin'),
    path.join(os.homedir(), 'bin'),
    '/usr/local/bin',
    '/usr/bin'
  ];

  const searchDirs = Array.from(new Set([...pathDirs, ...extraDirs]));
  for (const dir of searchDirs) {
    const candidate = path.join(dir, name);
    if (isExecutable(candidate)) {
      return candidate;
    }
  }
  return null;
}

function isExecutable(filePath) {
  try {
    fs.accessSync(filePath, fs.constants.X_OK);
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

/**
 * Inspect locally installed headless CLI providers.
 */
function detectCliProviders() {
  const agyPath = findBinary('agy', process.env.AGY_CLI_PATH);
  const claudePath = findBinary('claude', process.env.CLAUDE_CLI_PATH);

  const envPreferred = (process.env.AI_PROVIDER || '').toLowerCase();
  let defaultProvider = 'auto';
  if (envPreferred === 'agy' && agyPath) {
    defaultProvider = 'agy';
  } else if (envPreferred === 'claude' && claudePath) {
    defaultProvider = 'claude';
  } else if (agyPath) {
    defaultProvider = 'agy';
  } else if (claudePath) {
    defaultProvider = 'claude';
  }

  return {
    defaultProvider,
    providers: {
      agy: {
        name: 'Antigravity CLI (agy)',
        available: Boolean(agyPath),
        path: agyPath,
        suggestedModels: PROVIDER_SUGGESTED_MODELS.agy
      },
      claude: {
        name: 'Claude Code CLI (claude)',
        available: Boolean(claudePath),
        path: claudePath,
        suggestedModels: PROVIDER_SUGGESTED_MODELS.claude
      }
    },
    efforts: KNOWN_EFFORTS
  };
}

/**
 * Build a safe environment for headless CLI child processes.
 * Ensures ~/.local/bin is in PATH and strips nested-session guards.
 */
function buildChildEnv() {
  const env = { ...process.env };
  const localBin = path.join(os.homedir(), '.local', 'bin');
  const currentPath = env.PATH || '';
  if (!currentPath.split(path.delimiter).includes(localBin)) {
    env.PATH = `${localBin}${path.delimiter}${currentPath}`;
  }
  // Avoid nested-session refusal if the Node server was launched inside a CLI session
  delete env.CLAUDECODE;
  return env;
}

/**
 * Parse JSON envelope printed by `agy --output-format json` or `claude --output-format json`.
 */
function parseCliEnvelope(rawStdout) {
  const trimmed = rawStdout.trim();
  if (!trimmed) {
    throw new Error('CLI returned empty output');
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    // Fallback: scan lines from bottom up for the final JSON envelope
    const lines = trimmed.split(/\r?\n/).reverse();
    for (const line of lines) {
      const candidate = line.trim();
      if (candidate.startsWith('{') && candidate.endsWith('}')) {
        try {
          return JSON.parse(candidate);
        } catch {
          // keep looking
        }
      }
    }
    throw new Error(`Could not parse CLI JSON output: ${trimmed.slice(0, 200)}`);
  }
}

/**
 * Extract structured JSON from a text response (handles markdown code fences or surrounding prose).
 */
function extractJsonFromText(text) {
  const trimmed = String(text || '').trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(withoutFences);
  } catch {
    // Try extracting the outermost JSON object or array
    const objStart = withoutFences.indexOf('{');
    const objEnd = withoutFences.lastIndexOf('}');
    const arrStart = withoutFences.indexOf('[');
    const arrEnd = withoutFences.lastIndexOf(']');

    const candidates = [];
    if (arrStart !== -1 && arrEnd > arrStart) {
      candidates.push({ start: arrStart, slice: withoutFences.slice(arrStart, arrEnd + 1) });
    }
    if (objStart !== -1 && objEnd > objStart) {
      candidates.push({ start: objStart, slice: withoutFences.slice(objStart, objEnd + 1) });
    }
    candidates.sort((a, b) => a.start - b.start);

    for (const c of candidates) {
      try {
        return JSON.parse(c.slice);
      } catch {
        // continue
      }
    }
    throw new Error(`Model response was not valid JSON: ${trimmed.slice(0, 200)}`);
  }
}

/**
 * Spawn a single CLI provider in headless print mode.
 */
function invokeSingleProvider(providerName, binaryPath, { prompt, model, effort, jsonSchema, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const effectiveTimeout = timeoutMs || DEFAULT_TIMEOUT_MS;
    const timeoutSeconds = Math.max(10, Math.ceil(effectiveTimeout / 1000));
    const cleanModel = typeof model === 'string' ? model.trim() : '';
    const cleanEffort = KNOWN_EFFORTS.includes(effort) ? effort : 'low';

    let args;
    let useStdin = false;

    if (providerName === 'agy') {
      args = [
        '--output-format', 'json',
        '--disable-slash-commands',
        '--effort', cleanEffort,
        '--print-timeout', `${timeoutSeconds}s`
      ];
      if (cleanModel && cleanModel !== 'default') {
        args.push('--model', cleanModel);
      }
      if (jsonSchema) {
        args.push('--json-schema', JSON.stringify(jsonSchema));
      }
      // Attach prompt via --print=<prompt> to avoid flag parsing ambiguity
      args.push(`--print=${prompt}`);
    } else if (providerName === 'claude') {
      args = [
        '-p',
        '--output-format', 'json',
        '--no-session-persistence',
        '--tools', '',
        '--disable-slash-commands',
        '--permission-prompts', 'none',
        '--effort', cleanEffort
      ];
      if (cleanModel && cleanModel !== 'default') {
        args.push('--model', cleanModel);
      }
      if (jsonSchema) {
        args.push('--json-schema', JSON.stringify(jsonSchema));
      }
      useStdin = true;
    } else {
      return reject(new Error(`Unsupported CLI provider: ${providerName}`));
    }

    const startedAt = Date.now();
    const child = spawn(binaryPath, args, {
      cwd: os.tmpdir(),
      env: buildChildEnv(),
      shell: false,
      stdio: [useStdin ? 'pipe' : 'ignore', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 3000).unref();
      reject(new Error(`${providerName} CLI timed out after ${timeoutSeconds}s`));
    }, effectiveTimeout);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`Failed to start ${providerName} CLI: ${err.message}`));
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      const durationMs = Date.now() - startedAt;

      if (code !== 0) {
        const detail = (stderr || stdout || `exit code ${code}`).trim().slice(0, 400);
        return reject(new Error(`${providerName} CLI exited with code ${code}: ${detail}`));
      }

      try {
        const envelope = parseCliEnvelope(stdout);

        if (envelope.is_error === true || envelope.status === 'ERROR' || envelope.status === 'FAILED') {
          const errMsg = envelope.error || envelope.result || envelope.response || 'Unknown CLI error';
          return reject(new Error(`${providerName} CLI reported error: ${errMsg}`));
        }

        const rawText = typeof envelope.response === 'string'
          ? envelope.response
          : (typeof envelope.result === 'string' ? envelope.result : '');

        let data = null;
        if (envelope.structured_output !== undefined && envelope.structured_output !== null) {
          data = envelope.structured_output;
        } else if (jsonSchema) {
          data = extractJsonFromText(rawText);
        }

        resolve({
          provider: providerName,
          text: rawText.trim(),
          data,
          durationMs
        });
      } catch (parseErr) {
        reject(new Error(`${providerName} CLI output error: ${parseErr.message}`));
      }
    });

    if (useStdin) {
      child.stdin.on('error', () => {
        // Ignore EPIPE if process exits early; handled by 'close'
      });
      child.stdin.write(prompt, 'utf8');
      child.stdin.end();
    }
  });
}

/**
 * Determine ordered candidate providers to try for a request.
 */
function resolveProviderOrder(requestedProvider) {
  const status = detectCliProviders();
  const req = (requestedProvider || 'auto').toLowerCase();

  if (req === 'agy') {
    if (!status.providers.agy.available) {
      throw new Error('Antigravity CLI (agy) is not installed or not found in PATH.');
    }
    return [{ name: 'agy', path: status.providers.agy.path }];
  }

  if (req === 'claude') {
    if (!status.providers.claude.available) {
      throw new Error('Claude Code CLI (claude) is not installed or not found in PATH.');
    }
    return [{ name: 'claude', path: status.providers.claude.path }];
  }

  // 'auto': prefer env AI_PROVIDER if valid, otherwise agy -> claude
  const envPref = (process.env.AI_PROVIDER || '').toLowerCase();
  const order = envPref === 'claude' ? ['claude', 'agy'] : ['agy', 'claude'];

  const candidates = order
    .filter((name) => status.providers[name].available)
    .map((name) => ({ name, path: status.providers[name].path }));

  if (candidates.length === 0) {
    throw new Error('No headless AI CLI found. Please install `agy` or `claude` CLI and ensure it is authenticated.');
  }

  return candidates;
}

/**
 * Execute a headless prompt against `agy` or `claude` CLI (with automatic fallback in `auto` mode).
 */
async function runHeadlessPrompt({
  prompt,
  provider = 'auto',
  model = '',
  effort = 'low',
  jsonSchema = null,
  timeoutMs = DEFAULT_TIMEOUT_MS
}) {
  const candidates = resolveProviderOrder(provider);
  const errors = [];

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    // Only pass an explicit model on the primary choice unless the provider was explicitly selected
    const effectiveModel = (i === 0 || provider !== 'auto') ? model : '';

    try {
      return await invokeSingleProvider(candidate.name, candidate.path, {
        prompt,
        model: effectiveModel,
        effort,
        jsonSchema,
        timeoutMs
      });
    } catch (err) {
      console.error(`[aiRunner] ${candidate.name} failed:`, err.message);
      errors.push(`${candidate.name}: ${err.message}`);
    }
  }

  throw new Error(`All headless AI CLI providers failed (${errors.join(' | ')})`);
}

module.exports = {
  detectCliProviders,
  runHeadlessPrompt,
  extractJsonFromText,
  KNOWN_EFFORTS,
  PROVIDER_SUGGESTED_MODELS
};
