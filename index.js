const { default: makeWASocket, useMultiFileAuthState } = require("@whiskeysockets/baileys")
const pino = require("pino")

const OWNER = "201224264513"

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState("session")

    const sock = makeWASocket({
        auth: state,
        browser: ["Chrome (Linux)", "", ""],
        logger: pino({ level: "silent" })
    })

    sock.ev.on("creds.update", saveCreds)

    // 🔑 pairing code
    setTimeout(async () => {
        if (!sock.authState.creds.registered) {
            try {
                const code = await sock.requestPairingCode(OWNER)
                console.log("🔑 الكود:", code)
            } catch (e) {
                console.log("❌ خطأ:", e.message)
            }
        }
    }, 4000)

    // 📩 استقبال الرسائل
    sock.ev.on("messages.upsert", async ({ messages }) => {
        const msg = messages[0]
        if (!msg.message) return

        const text = msg.message.conversation || msg.message.extendedTextMessage?.text
        const from = msg.key.remoteJid
        const sender = msg.key.participant || from

        if (!text) return

        console.log("📩", text)

        // 🔥 أوامر

        // ping
        if (text === "!ping") {
            await sock.sendMessage(from, { text: "🏓 pong" })
        }

        // menu
        if (text === "!menu") {
            await sock.sendMessage(from, {
                text: `🔥 ULTRA BOT 🔥

!ping - اختبار
!menu - القائمة
!owner - المطور
!time - الوقت
!id - الايدي
!say - البوت يقول كلام
!spam - تكرار رسالة
!hack - تأثير وهمي 😈`
            })
        }

        // owner
        if (text === "!owner") {
            await sock.sendMessage(from, { text: "👑 المطور: " + OWNER })
        }

        // time
        if (text === "!time") {
            const now = new Date().toLocaleString()
            await sock.sendMessage(from, { text: "⏰ " + now })
        }

        // id
        if (text === "!id") {
            await sock.sendMessage(from, { text: "🆔 " + from })
        }

        // say
        if (text.startsWith("!say ")) {
            const msgText = text.replace("!say ", "")
            await sock.sendMessage(from, { text: msgText })
        }

        // spam (بسيط وآمن)
        if (text.startsWith("!spam ")) {
            const args = text.split(" ")
            const count = Math.min(parseInt(args[1]) || 1, 5) // max 5
            const msgText = args.slice(2).join(" ")

            for (let i = 0; i < count; i++) {
                await sock.sendMessage(from, { text: msgText || "🔥🔥🔥" })
            }
        }

        // hack (شكل بس 😂)
        if (text === "!hack") {
            await sock.sendMessage(from, { text: "💻 جاري الاختراق..." })
            setTimeout(() => {
                sock.sendMessage(from, { text: "📡 جاري سحب البيانات..." })
            }, 2000)
            setTimeout(() => {
                sock.sendMessage(from, { text: "✅ تم الاختراق بنجاح 😈 (هزار)" })
            }, 4000)
        }
    })
}

startBot()
