// rigor: small — shared zero-dependency SMTPS / STARTTLS / Webhook transactional mail sender for @tvastar/api & @tvastar/worker
import { randomUUID } from 'node:crypto';
import net from 'node:net';
import tls from 'node:tls';

export interface TransactionalMailInput {
  readonly from: string;
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly idempotencyKey?: string;
}

export type TransactionalMailResult =
  | { readonly ok: true; readonly messageId: string }
  | { readonly ok: false; readonly transient: boolean; readonly errorCode: string };

interface ParsedMailCredentials {
  readonly webhookUrl?: string;
  readonly bearerToken?: string;
  readonly host?: string;
  readonly port?: number;
  readonly secure?: boolean;
  readonly user?: string;
  readonly pass?: string;
}

function sanitizeHeaderValue(v: string): string {
  return v.replace(/[\r\n]+/g, ' ').trim();
}

function parseMailCredentials(rawJson: string | null | undefined): ParsedMailCredentials | null {
  if (!rawJson || rawJson.trim().length === 0) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;

  if (typeof obj['webhook_url'] === 'string' && obj['webhook_url'].trim().length > 0) {
    return {
      webhookUrl: obj['webhook_url'].trim(),
      bearerToken: typeof obj['bearer_token'] === 'string' ? obj['bearer_token'].trim() : undefined,
    };
  }

  if (typeof obj['smtp_url'] === 'string' && obj['smtp_url'].trim().length > 0) {
    try {
      const u = new URL(obj['smtp_url'].trim());
      const isSmtps = u.protocol === 'smtps:';
      return {
        host: u.hostname,
        port: u.port ? Number(u.port) : isSmtps ? 465 : 587,
        secure: isSmtps,
        user: u.username ? decodeURIComponent(u.username) : undefined,
        pass: u.password ? decodeURIComponent(u.password) : undefined,
      };
    } catch {
      return null;
    }
  }

  if (typeof obj['host'] === 'string' && obj['host'].trim().length > 0) {
    const port = typeof obj['port'] === 'number' ? obj['port'] : Number(obj['port'] ?? 465);
    const secure = typeof obj['secure'] === 'boolean' ? obj['secure'] : port === 465;
    return {
      host: obj['host'].trim(),
      port: Number.isFinite(port) && port > 0 ? port : 465,
      secure,
      user: typeof obj['user'] === 'string' ? obj['user'] : undefined,
      pass: typeof obj['pass'] === 'string' ? obj['pass'] : undefined,
    };
  }

  return null;
}

function readSmtpResponse(socket: net.Socket | tls.TLSSocket, timeoutMs: number): Promise<{ code: number; text: string }> {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('SMTP_TIMEOUT'));
    }, timeoutMs);

    const onData = (chunk: Buffer | string): void => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      // Keep scanning until we see a final reply line `NNN <space>...` terminated by newline
      for (let i = 0; i < lines.length - 1; i++) {
        const line = lines[i]!;
        if (/^\d{3} /.test(line) || /^\d{3}$/.test(line)) {
          cleanup();
          resolve({ code: Number(line.slice(0, 3)), text: buffer.trim() });
          return;
        }
      }
    };
    const onErr = (err: Error): void => {
      cleanup();
      reject(err);
    };
    const onClose = (): void => {
      cleanup();
      reject(new Error('SMTP_CLOSED'));
    };
    const cleanup = (): void => {
      clearTimeout(timer);
      socket.off('data', onData);
      socket.off('error', onErr);
      socket.off('close', onClose);
    };

    socket.on('data', onData);
    socket.on('error', onErr);
    socket.on('close', onClose);
  });
}

async function sendCmd(
  socket: net.Socket | tls.TLSSocket,
  cmd: string,
  expectedPrefix: number,
  timeoutMs: number,
): Promise<void> {
  socket.write(`${cmd}\r\n`);
  const reply = await readSmtpResponse(socket, timeoutMs);
  if (Math.floor(reply.code / 100) !== expectedPrefix) {
    const err = new Error(`SMTP_${reply.code}`);
    (err as Error & { smtpCode?: number }).smtpCode = reply.code;
    throw err;
  }
}

async function sendViaSmtp(
  creds: Required<Pick<ParsedMailCredentials, 'host' | 'port' | 'secure'>> & ParsedMailCredentials,
  msg: TransactionalMailInput,
  timeoutMs: number = 10_000,
): Promise<TransactionalMailResult> {
  let socket: net.Socket | tls.TLSSocket | null = null;
  try {
    socket = creds.secure
      ? tls.connect({ host: creds.host, port: creds.port, servername: creds.host })
      : net.createConnection({ host: creds.host, port: creds.port });

    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('SMTP_CONNECT_TIMEOUT')), timeoutMs);
      const ev = creds.secure ? 'secureConnect' : 'connect';
      socket!.once(ev, () => {
        clearTimeout(t);
        resolve();
      });
      socket!.once('error', (e) => {
        clearTimeout(t);
        reject(e);
      });
    });

    const banner = await readSmtpResponse(socket, timeoutMs);
    if (banner.code !== 220) {
      return { ok: false, transient: banner.code >= 400 && banner.code < 500, errorCode: `SMTP_${banner.code}` };
    }

    await sendCmd(socket, 'EHLO tvastar.ops.example.org', 2, timeoutMs);

    if (!creds.secure && creds.port === 587) {
      await sendCmd(socket, 'STARTTLS', 2, timeoutMs);
      const plain = socket as net.Socket;
      socket = tls.connect({ socket: plain, servername: creds.host });
      await new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('SMTP_TLS_TIMEOUT')), timeoutMs);
        (socket as tls.TLSSocket).once('secureConnect', () => {
          clearTimeout(t);
          resolve();
        });
        socket!.once('error', (e) => {
          clearTimeout(t);
          reject(e);
        });
      });
      await sendCmd(socket, 'EHLO tvastar.ops.example.org', 2, timeoutMs);
    }

    if (creds.user && creds.pass !== undefined) {
      await sendCmd(socket, 'AUTH LOGIN', 3, timeoutMs);
      await sendCmd(socket, Buffer.from(creds.user, 'utf8').toString('base64'), 3, timeoutMs);
      await sendCmd(socket, Buffer.from(creds.pass, 'utf8').toString('base64'), 2, timeoutMs);
    }

    const fromAddr = sanitizeHeaderValue(msg.from);
    const toAddr = sanitizeHeaderValue(msg.to);
    await sendCmd(socket, `MAIL FROM:<${fromAddr}>`, 2, timeoutMs);
    await sendCmd(socket, `RCPT TO:<${toAddr}>`, 2, timeoutMs);
    await sendCmd(socket, 'DATA', 3, timeoutMs);

    const messageId = `<${randomUUID()}@tvastar.ops.example.org>`;
    const dotStuffedBody = msg.text.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
    const rawMime = [
      `From: ${fromAddr}`,
      `To: ${toAddr}`,
      `Subject: ${sanitizeHeaderValue(msg.subject)}`,
      `Message-ID: ${messageId}`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      '',
      dotStuffedBody,
      '.',
    ].join('\r\n');

    await sendCmd(socket, rawMime, 2, timeoutMs);
    socket.write('QUIT\r\n');
    socket.end();
    return { ok: true, messageId };
  } catch (err) {
    const code = (err as { smtpCode?: number } | undefined)?.smtpCode;
    const transient = code === undefined || (code >= 400 && code < 500);
    return {
      ok: false,
      transient,
      errorCode: err instanceof Error ? err.message.slice(0, 64) : 'SMTP_SEND_ERROR',
    };
  } finally {
    socket?.destroy();
  }
}

export async function sendTransactionalMail(
  mailCredentialsJson: string | null | undefined,
  msg: TransactionalMailInput,
): Promise<TransactionalMailResult> {
  const creds = parseMailCredentials(mailCredentialsJson);
  if (!creds) {
    return { ok: false, transient: true, errorCode: 'EMAIL_TRANSPORT_UNCONFIGURED' };
  }

  if (creds.webhookUrl) {
    try {
      const headers: Record<string, string> = { 'content-type': 'application/json' };
      if (creds.bearerToken) {
        headers['authorization'] = `Bearer ${creds.bearerToken}`;
      }
      if (msg.idempotencyKey) {
        headers['idempotency-key'] = msg.idempotencyKey;
      }
      const res = await fetch(creds.webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          from: msg.from,
          to: msg.to,
          subject: msg.subject,
          text: msg.text,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (res.ok) {
        return { ok: true, messageId: `webhook_${randomUUID()}` };
      }
      return {
        ok: false,
        transient: res.status >= 500 || res.status === 429,
        errorCode: `WEBHOOK_HTTP_${res.status}`,
      };
    } catch {
      return { ok: false, transient: true, errorCode: 'WEBHOOK_NETWORK_ERROR' };
    }
  }

  if (creds.host && creds.port) {
    return sendViaSmtp(
      { ...creds, host: creds.host, port: creds.port, secure: Boolean(creds.secure) },
      msg,
    );
  }

  return { ok: false, transient: true, errorCode: 'EMAIL_TRANSPORT_UNCONFIGURED' };
}
