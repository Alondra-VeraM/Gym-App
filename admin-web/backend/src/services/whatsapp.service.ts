import path from 'path';
import pino from 'pino';
import QRCode from 'qrcode';
import qrcodeTerminal from 'qrcode-terminal';
import type { WASocket } from '@whiskeysockets/baileys';

type ConnectionStatus = 'disconnected' | 'connecting' | 'qr' | 'connected';

const AUTH_DIR = path.resolve(process.cwd(), 'baileys_auth');
const logger = pino({ level: 'silent' });

const loadBaileys = () =>
  Function('return import("@whiskeysockets/baileys")')() as Promise<
    typeof import('@whiskeysockets/baileys')
  >;

let sock: WASocket | null = null;
let connectionStatus: ConnectionStatus = 'disconnected';
let qrDataUrl: string | null = null;
let connectedPhone: string | null = null;
let lastError: string | null = null;
let initializing = false;
let reconnectTimer: NodeJS.Timeout | null = null;

export function getWhatsAppStatus() {
  return {
    status: connectionStatus,
    qrDataUrl,
    connectedPhone,
    lastError,
  };
}

export async function initWhatsApp(forceRestart = false): Promise<void> {
  if (initializing) return;
  if (sock && !forceRestart && (connectionStatus === 'connected' || connectionStatus === 'qr')) {
    return;
  }

  initializing = true;
  lastError = null;
  connectionStatus = 'connecting';

  try {
    const baileys = await loadBaileys();
    const {
      default: makeWASocket,
      useMultiFileAuthState,
      DisconnectReason,
      fetchLatestBaileysVersion,
    } = baileys;

    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();

    const socket = makeWASocket({
      version,
      auth: state,
      logger: logger as never,
      printQRInTerminal: false,
      browser: ['WorkOut Black', 'Chrome', '1.0.0'],
    });

    sock = socket;
    socket.ev.on('creds.update', saveCreds);

    socket.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        connectionStatus = 'qr';
        connectedPhone = null;
        try {
          qrDataUrl = await QRCode.toDataURL(qr, { width: 280, margin: 1 });
        } catch {
          qrDataUrl = null;
        }
        console.log('\n[WhatsApp Gym] Escanea este QR en Dispositivos vinculados:');
        qrcodeTerminal.generate(qr, { small: true });
      }

      if (connection === 'open') {
        connectionStatus = 'connected';
        qrDataUrl = null;
        lastError = null;
        connectedPhone = socket.user?.id?.split(':')[0]?.split('@')[0] ?? null;
        console.log(`[WhatsApp Gym] Conectado como ${connectedPhone ?? 'dispositivo vinculado'}`);
      }

      if (connection === 'close') {
        const statusCode = (
          lastDisconnect?.error as { output?: { statusCode?: number } } | undefined
        )?.output?.statusCode;
        const isLoggedOut = statusCode === DisconnectReason.loggedOut;

        connectionStatus = 'disconnected';
        connectedPhone = null;
        sock = null;

        if (!isLoggedOut) {
          if (reconnectTimer) clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(() => {
            void initWhatsApp();
          }, 3500);
        } else {
          lastError = 'Sesión de WhatsApp cerrada. Vuelve a vincular el QR.';
        }
      }
    });
  } catch (err) {
    connectionStatus = 'disconnected';
    lastError = (err as Error).message;
    console.error('[WhatsApp Gym] Error al iniciar Baileys:', lastError);
  } finally {
    initializing = false;
  }
}

export async function sendWhatsAppMessage(rawPhone: string, text: string): Promise<string> {
  if (!sock || connectionStatus !== 'connected') {
    throw new Error(
      'El WhatsApp del gimnasio aún no está vinculado. Escanea el código QR primero.',
    );
  }

  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 10) {
    throw new Error('Ingresa un número de WhatsApp válido (mínimo 10 dígitos).');
  }

  const candidates =
    digits.length === 10
      ? [`521${digits}`, `52${digits}`]
      : digits.startsWith('52') && digits.length === 12
        ? [`521${digits.slice(2)}`, digits]
        : [digits];

  let targetJid = `${candidates[0]}@s.whatsapp.net`;

  if (typeof sock.onWhatsApp === 'function') {
    for (const candidate of candidates) {
      const results = await sock.onWhatsApp(candidate);
      const match = results?.[0];
      if (match?.exists && match.jid) {
        targetJid = match.jid;
        break;
      }
    }
  }

  await sock.sendMessage(targetJid, { text });
  return targetJid;
}
