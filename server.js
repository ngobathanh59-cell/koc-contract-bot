// server.js — webhook server thay the jarvis-lark-bot
// Endpoints:
//   POST /webhook/contract        {record_id}  -> tao hop dong tu record
//   POST /webhook/sync-templates  {action:"sync"} -> dong bo danh sach template
//   GET  /                        health check
const express = require('express');
const { generateContract, syncTemplates, F } = require('./contract');
const lark = require('./lark');

const app = express();
app.use(express.json({ limit: '2mb' }));

const PORT = process.env.PORT || 3000;

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}

async function setStatus(recordId, text, extraFields = {}) {
  try {
    await lark.updateRecord(recordId, { [F.TRANG_THAI]: text, ...extraFields });
  } catch (e) {
    log(`WARN: khong ghi duoc trang thai cho ${recordId}: ${e.message}`);
  }
}

app.get('/', (req, res) => {
  res.json({ ok: true, service: 'koc-contract-bot', time: new Date().toISOString() });
});

app.post('/webhook/contract', async (req, res) => {
  const recordId = req.body?.record_id;
  if (!recordId) return res.status(400).json({ success: false, error: 'Thiếu record_id' });
  log('contract request for', recordId);
  // tra loi ngay cho Lark automation, xu ly async (giong bot cu: status processing)
  res.json({ success: true, status: 'processing', record_id: recordId });

  (async () => {
    await setStatus(recordId, '⏳ Đang tạo hợp đồng...');
    try {
      const { url, docName } = await generateContract(recordId);
      await setStatus(recordId, '✅ Thành công', {
        [F.KET_QUA]: { link: url, text: docName },
      });
      log('contract OK:', recordId, url);
    } catch (e) {
      log('contract FAILED:', recordId, e.message);
      await setStatus(recordId, `❌ Lỗi: ${e.message}`.slice(0, 500));
    }
  })().catch((e) => log('unhandled:', e));
});

app.post('/webhook/sync-templates', async (req, res) => {
  log('sync-templates request');
  try {
    const result = await syncTemplates();
    log('sync OK:', JSON.stringify(result));
    res.json({ success: true, ...result });
  } catch (e) {
    log('sync FAILED:', e.message);
    res.status(500).json({ success: false, error: e.message });
  }
});

// kiem tra cau hinh khi khoi dong
const required = ['LARK_APP_ID', 'LARK_APP_SECRET', 'BASE_APP_TOKEN', 'TABLE_ID', 'TEMPLATE_FOLDER_TOKEN'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.warn('⚠️  Thiếu biến môi trường:', missing.join(', '), '- server vẫn chạy nhưng webhook sẽ lỗi.');
}

app.listen(PORT, () => log(`koc-contract-bot listening on :${PORT}`));
