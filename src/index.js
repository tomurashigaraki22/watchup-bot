const { Telegraf } = require('telegraf')
const fs = require('fs')
const path = require('path')
require('dotenv').config()

const token = process.env.BOT_TOKEN
if (!token) {
  console.error('BOT_TOKEN is missing. Set BOT_TOKEN environment variable and rerun.')
  process.exit(1)
}

const dataDir = path.join(process.cwd(), 'data')
const storePath = path.join(dataDir, 'chat_ids.json')

function ensureStore() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })
  if (!fs.existsSync(storePath)) fs.writeFileSync(storePath, JSON.stringify({}, null, 2))
}

function loadStore() {
  ensureStore()
  try {
    const raw = fs.readFileSync(storePath, 'utf-8')
    return JSON.parse(raw || '{}')
  } catch {
    return {}
  }
}

function saveStore(store) {
  fs.writeFileSync(storePath, JSON.stringify(store, null, 2))
}

function formatChatIdMessage(chatId) {
  return (
    '✅ WatchUp Alert Chat ID\n\n' +
    'Your Chat ID:\n' +
    String(chatId) + '\n\n' +
    '📌 How to use this :\n' +
    '1.  Open the WatchUp website\n' +
    '2.  Go to Alert Settings\n' +
    '3. Paste this  Chat ID into the “Chat ID” field\n' +
    '4.  Save settings\n\n' +
    'You will now receive WatchUp alerts in this  chat.'
  )
}

const bot = new Telegraf(token)
let store = loadStore()

async function handleChatId(ctx) {
  const chat = ctx.chat
  const from = ctx.from
  if (!chat || !chat.id) {
    return ctx.reply('No chat ID was provided by the platform. Please restart using /start')
  }
  if (chat.type && chat.type !== 'private') {
    return ctx.reply('For your security, please message me privately to receive your Chat ID.')
  }
  const userKey = String(from?.id || chat.id)
  const chatId = String(chat.id)
  if (!store[userKey]) {
    store[userKey] = chatId
    saveStore(store)
  }
  return ctx.reply(formatChatIdMessage(store[userKey]))
}

bot.start(handleChatId)
bot.command('chatid', handleChatId)
bot.command('alerts', handleChatId)

bot.catch(async (err, ctx) => {
  try {
    await ctx.reply('An error occurred. Please restart using /start')
  } catch {}
})

bot.launch().then(() => {
  // Bot started
}).catch((e) => {
  console.error('Failed to launch bot:', e)
  process.exit(1)
})

process.once('SIGINT', () => bot.stop('SIGINT'))
process.once('SIGTERM', () => bot.stop('SIGTERM'))

