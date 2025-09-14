import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from "baileys";
import qrcode from "qrcode-terminal";
import fs from "fs";

// -------- Cria a pasta auth se não existir --------
const authFolder = './auth';
if(!fs.existsSync(authFolder)) fs.mkdirSync(authFolder);

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState(authFolder);

    const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({
        version,
        auth: state
    });

    sock.ev.on('creds.update', saveCreds);

    // -------- QR Code --------
    sock.ev.on("connection.update", ({ qr, connection, lastDisconnect }) => {
        if(qr) {
            console.log("Escaneie o QR Code abaixo:");
            qrcode.generate(qr, { small: true });
        }
        if(connection === 'close'){
            if(lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut){
                console.log("Reconectando...");
                startBot();
            } else {
                console.log("Sessão desconectada, scan QR novamente.");
            }
        } else if(connection === 'open'){
            console.log("Bot conectado!");
        }
    });

    // -------- Mensagens --------
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if(!msg.key.fromMe && msg.message?.conversation){
            const jid = msg.key.remoteJid;
            const text = msg.message.conversation.toLowerCase();

            if(text === "!ping") {
                await sock.sendMessage(jid, { text: "Pong!" });
            }
        }
    });
}

startBot();
