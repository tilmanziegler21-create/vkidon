import { handleUpdate, type Incoming } from "@vkidon/api/bot";
import { openDatabase } from "@vkidon/api/db";
import { deliverOutbox } from "@vkidon/api/notify";

const token = process.env.TELEGRAM_BOT_TOKEN ?? "";
const databaseUrl = process.env.DATABASE_URL ?? "";
const webAppUrl = process.env.WEBAPP_URL?.trim() || null;

if (!databaseUrl) {
  console.error("DATABASE_URL is required. The bot is not polling.");
  process.exit(0);
}
if (!token) {
  console.error("TELEGRAM_BOT_TOKEN is empty. The bot is not polling and is not sending messages.");
  process.exit(0);
}

const { db, queryClient } = openDatabase(databaseUrl);
let offset = 0;
let stopped = false;

async function telegram<T>(method: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`telegram ${method} ${response.status}`);
  return (await response.json()) as T;
}

async function speak(outgoing: { chatId: string; text: string; buttons: Array<{ label: string; data: string }> }) {
  const replyMarkup =
    outgoing.buttons.length === 0
      ? undefined
      : { inline_keyboard: outgoing.buttons.map((button) => [{ text: button.label, callback_data: button.data }]) };
  await telegram("sendMessage", {
    chat_id: outgoing.chatId,
    text: outgoing.text,
    reply_markup: replyMarkup,
  });
}

function incomingFrom(update: Record<string, unknown>): Incoming | null {
  const callback = update.callback_query;
  if (callback && typeof callback === "object") {
    const query = callback as Record<string, unknown>;
    const from = query.from as Record<string, unknown> | undefined;
    const message = query.message as Record<string, unknown> | undefined;
    const chat = message?.chat as Record<string, unknown> | undefined;
    if (!from || typeof from.id !== "number" || !chat || (typeof chat.id !== "number" && typeof chat.id !== "string")) {
      return null;
    }
    return {
      chatId: String(chat.id),
      telegramId: String(from.id),
      languageCode: typeof from.language_code === "string" ? from.language_code : null,
      firstName: typeof from.first_name === "string" ? from.first_name : null,
      lastName: typeof from.last_name === "string" ? from.last_name : null,
      username: typeof from.username === "string" ? from.username : null,
      text: null,
      callbackData: typeof query.data === "string" ? query.data : null,
    };
  }
  const message = update.message;
  if (!message || typeof message !== "object") return null;
  const record = message as Record<string, unknown>;
  const from = record.from as Record<string, unknown> | undefined;
  const chat = record.chat as Record<string, unknown> | undefined;
  if (!from || typeof from.id !== "number" || !chat || (typeof chat.id !== "number" && typeof chat.id !== "string")) return null;
  if (typeof record.text !== "string") return null;
  return {
    chatId: String(chat.id),
    telegramId: String(from.id),
    languageCode: typeof from.language_code === "string" ? from.language_code : null,
    firstName: typeof from.first_name === "string" ? from.first_name : null,
    lastName: typeof from.last_name === "string" ? from.last_name : null,
    username: typeof from.username === "string" ? from.username : null,
    text: record.text,
    callbackData: null,
  };
}

async function poll(): Promise<void> {
  const body = await telegram<{ ok: boolean; result: Array<Record<string, unknown> & { update_id: number }> }>(
    "getUpdates",
    { offset, timeout: 25 },
  );
  for (const update of body.result ?? []) {
    offset = update.update_id + 1;
    const incoming = incomingFrom(update);
    if (!incoming) continue;
    const outgoing = await handleUpdate(db, incoming, new Date(), webAppUrl);
    await speak(outgoing);
    const callback = update.callback_query as { id?: string } | undefined;
    if (callback?.id) {
      await telegram("answerCallbackQuery", { callback_query_id: callback.id });
    }
  }
}

async function flush(): Promise<void> {
  await deliverOutbox(db, async (telegramId, text) => {
    await telegram("sendMessage", { chat_id: telegramId, text });
  }, new Date());
}

const timer = setInterval(() => {
  void flush().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "outbox");
  });
}, 5000);
timer.unref?.();

process.on("SIGINT", () => {
  stopped = true;
});

void flush().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "outbox");
});

while (!stopped) {
  try {
    await poll();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "poll");
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}

clearInterval(timer);
await queryClient.end();
