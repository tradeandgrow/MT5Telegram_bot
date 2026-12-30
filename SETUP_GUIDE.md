# 24/7 Centralized Vendor Master Control Setup (100% Free)

## Step 1: Update `master_config.json` in your GitHub Repo
Open your GitHub file:
`https://github.com/tradeandgrow/MT5Telegram_bot/blob/main/master_config.json`

Paste the contents of `vendor_control/master_config.json`:
```json
{
  "super_admin_chat_ids": [8146742778],
  "codeword": "TGMASTER2026",
  "hub_url": "https://mt5-vendor-hub.<your-subdomain>.workers.dev",
  "hub_secret": "TG_HUB_SECRET_2026_CHANGE_ME"
}
```
- Anytime you change your phone/Telegram account, just update `super_admin_chat_ids` in GitHub — ALL broker servers auto-sync on restart and every 15 minutes!

## Step 2: Deploy 24/7 Free Cloudflare Worker (5 Minutes)
1. Go to https://dash.cloudflare.com (Free account) -> **Workers & Pages** -> **KV** -> Create Namespace named **`BROKERS_KV`**.
2. Go to **Workers & Pages** -> **Create Worker** (name it e.g. `mt5-vendor-hub`) -> **Edit Code** -> paste `vendor_control/cloudflare_worker.js` -> **Deploy**.
3. Open Worker **Settings** -> **Bindings** -> Add **KV Namespace**: Variable name = `BROKERS_KV`, select your `BROKERS_KV` namespace.
4. Open Worker **Settings** -> **Variables and Secrets** -> Add Secret: `HUB_SECRET` = exact same string as `hub_secret` in `master_config.json`.
5. Copy your Worker URL (`https://mt5-vendor-hub.<your-subdomain>.workers.dev`) into `"hub_url"` inside GitHub `master_config.json`!

## Step 3: Use Master Control in Telegram
From any SuperAdmin Telegram Chat ID listed in GitHub `master_config.json`, simply send your `codeword` (e.g. `TGMASTER2026`) to ANY broker's bot:
- Your codeword message is instantly auto-deleted.
- All Active/Offline Brokers appear as clickable buttons.
- Tap any Broker to see: MT5 Company, Display Name, License ID, Bot `@username`, Server IP, First Registered Date, License Type, Expiry Date & Days Left, Bound Managers, Online Status, and 1-Click Remote Lock/Unlock!
