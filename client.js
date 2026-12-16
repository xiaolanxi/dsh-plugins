// dsh-oa-approval-workbench — OA 待办审批工作台 browser half.
//
// Registers one page tab type ("oaApproval") into the right Sidebar through the
// public two-stage path of @deepseek-ai/dsh-client-ui-sidebar-right:
//   stage 1 — ctx.sidebarRightTabs.register({ id, kind, title, guide })
//   stage 2 — ctx.slots.inject('sidebar.right.pane.tab', ...) keyed by the same id
//
// Data scope: the local, user-verified OA data service at http://127.0.0.1:18900
//   GET  /api/plan      — to-do workflows with AI opinions and submit status
//   GET  /api/submitted — submit-state map
//   POST /api/refresh   — live re-fetch of the OA to-do list (chunked progress)
//   POST /api/save      — persist edited opinions into the service's analysis
//   POST /api/open      — pop a real browser window for manual completion
//   POST /api/submit    — dry-run or real submit (chunked progress)
// plus the current session's own model (documented ISession.prompt verb) for
// follow-up re-analysis of a single workflow. No other data source, no tools.

window.__ModuleLoader__.load({
  id: 'dsh-oa-approval-workbench',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const PLUGIN_ID = 'dsh-oa-approval-workbench';
    const KIND = 'oaApproval';
    const NS = 'oaApprovalWorkbench';
    const LS_KEY = 'oaApprovalWorkbench.v1.state';
    const API = 'http://127.0.0.1:18900';
    const REPLY_TIMEOUT_MS = 240000;
    const LATE_WINDOW_MS = 300000;

    // ---------------------------------------------------------------------------
    // Locale
    // ---------------------------------------------------------------------------
    const zh = {
      guideTitle: 'OA 审批工作台',
      guideDesc: '待办流程、AI 意见与一键提交',
      tabTitle: 'OA 审批工作台',
      noSession: '请先在左侧选择一个会话，右侧栏面板随会话生效。',
      serviceDown: 'OA 数据服务未运行（http://127.0.0.1:18900 无法访问）。',
      serviceDownHint: '请在 playwright-setup 目录启动服务后重试：设置 PLAYWRIGHT_BROWSERS_PATH 指向 browsers 目录，然后运行 node fb-server.mjs。',
      loginExpired: 'OA 登录态可能已过期：请用 oa-login-manual.mjs 重新登录后刷新。',
      retry: '重试',
      refresh: '刷新待办',
      refreshing: '刷新中…',
      selectAll: '全选',
      selectNone: '全不选',
      analyzedAt: '分析时间',
      risk: '风险',
      riskHigh: '高',
      riskMid: '中',
      riskLow: '低',
      unknown: '未知',
      statusSubmitted: '已提交',
      statusFailed: '提交失败',
      onlyNotify: '仅知悉·无需审批',
      action: '提交动作',
      opinion: '审批意见',
      saveOpinion: '保存意见',
      opinionSaved: '意见已保存',
      askPlaceholder: '输入追加问题（结合表单字段、隐藏字段与全部流转意见重新分析）…',
      ask: 'AI 重新分析',
      analyzing: '分析中…',
      openFlow: '一键打开流程',
      opening: '启动浏览器…',
      submitThis: '提交此流程',
      submitSelected: '提交勾选（{n}）',
      dryRun: '试运行',
      realSubmit: '真实提交',
      cancel: '取消',
      confirmTitle: '确认提交',
      confirmBody: '试运行不会真正提交；真实提交会实际审批 OA 流程，不可撤销。请选择操作：',
      noSelection: '尚未勾选任何流程。',
      emptyList: '当前没有待办流程。',
      loadError: '读取失败：',
      submitLog: '提交日志',
      done: '完成',
      askTitle: '追加问题',
      askOriginal: 'AI 原意见',
      askUpdated: '更新后意见',
      askFailed: '重新分析失败：',
      askTimeout: '240 秒内未捕获到回复；回复可能稍后出现在主聊天中。',
      showRaw: '查看原始回复',
      fetchHint: '数据来自本机 OA 服务（127.0.0.1:18900），提交动作通过其 Playwright 登录态执行。',
      workbenchLink: '打开原工作台页面',
    };
    const en = {
      guideTitle: 'OA approval workbench',
      guideDesc: 'Pending workflows, AI opinions, and submits',
      tabTitle: 'OA approval workbench',
      noSession: 'Select a session on the left first; the panel works within a session.',
      serviceDown: 'The OA data service is not running (http://127.0.0.1:18900 unreachable).',
      serviceDownHint: 'Start it from the playwright-setup directory and retry: set PLAYWRIGHT_BROWSERS_PATH to the browsers directory, then run node fb-server.mjs.',
      loginExpired: 'The OA login state may have expired: re-login with oa-login-manual.mjs, then refresh.',
      retry: 'Retry',
      refresh: 'Refresh to-dos',
      refreshing: 'Refreshing…',
      selectAll: 'Select all',
      selectNone: 'Select none',
      analyzedAt: 'Analyzed at',
      risk: 'Risk',
      riskHigh: 'High',
      riskMid: 'Mid',
      riskLow: 'Low',
      unknown: 'Unknown',
      statusSubmitted: 'Submitted',
      statusFailed: 'Submit failed',
      onlyNotify: 'FYI only · no approval action',
      action: 'Action',
      opinion: 'Approval opinion',
      saveOpinion: 'Save opinion',
      opinionSaved: 'Opinion saved',
      askPlaceholder: 'Follow-up question (re-analysis over form fields, hidden fields, and all flow opinions)…',
      ask: 'Re-analyze with AI',
      analyzing: 'Analyzing…',
      openFlow: 'Open in browser',
      opening: 'Starting browser…',
      submitThis: 'Submit this one',
      submitSelected: 'Submit selected ({n})',
      dryRun: 'Dry run',
      realSubmit: 'Real submit',
      cancel: 'Cancel',
      confirmTitle: 'Confirm submit',
      confirmBody: 'A dry run does not submit; a real submit approves the OA workflow for real and cannot be undone. Choose:',
      noSelection: 'Nothing selected yet.',
      emptyList: 'No pending workflows.',
      loadError: 'Load failed: ',
      submitLog: 'Submit log',
      done: 'Done',
      askTitle: 'Follow-up question',
      askOriginal: 'Original AI opinion',
      askUpdated: 'Updated opinion',
      askFailed: 'Re-analysis failed: ',
      askTimeout: 'No reply captured within 240 s; it may still land in the main chat.',
      showRaw: 'Show raw reply',
      fetchHint: 'Data comes from the local OA service (127.0.0.1:18900); submits run through its Playwright login state.',
      workbenchLink: 'Open the original workbench page',
    };
    const dicts = { zh, en };

    // ---------------------------------------------------------------------------
    // Persistence (browser-local only; selections and edited opinions)
    // ---------------------------------------------------------------------------
    function loadState() {
      try {
        const raw = localStorage.getItem(LS_KEY);
        if (!raw) return { selected: {}, opinions: {}, actions: {} };
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return { selected: {}, opinions: {}, actions: {} };
        return {
          selected: typeof parsed.selected === 'object' && parsed.selected ? parsed.selected : {},
          opinions: typeof parsed.opinions === 'object' && parsed.opinions ? parsed.opinions : {},
          actions: typeof parsed.actions === 'object' && parsed.actions ? parsed.actions : {},
        };
      } catch {
        return { selected: {}, opinions: {}, actions: {} };
      }
    }
    function saveState(state) {
      try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
    }

    // ---------------------------------------------------------------------------
    // Local OA data service client (http://127.0.0.1:18900)
    // ---------------------------------------------------------------------------
    async function fetchPlan(signal) {
      const res = await fetch(API + '/api/plan', { signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }
    async function fetchSubmitted(signal) {
      const res = await fetch(API + '/api/submitted', { signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }
    async function apiPost(path, body) {
      const res = await fetch(API + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        let msg = 'HTTP ' + res.status;
        try { const data = await res.json(); if (data?.error) msg = String(data.error); } catch { /* plain */ }
        throw new Error(msg);
      }
      return res.json();
    }
    /** POST a chunked-progress endpoint; onLine receives each parsed line object. */
    async function streamPost(path, body, onLine) {
      const res = await fetch(API + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!line) continue;
          try { onLine(JSON.parse(line)); } catch { onLine({ status: 'log', msg: line }); }
        }
      }
      const tail = buffer.trim();
      if (tail) { try { onLine(JSON.parse(tail)); } catch { onLine({ status: 'log', msg: tail }); } }
    }

    // ---------------------------------------------------------------------------
    // Follow-up re-analysis through the current session's own model.
    //
    // Send with the documented ISession.prompt verb on the retained binding,
    // then capture the first durable assistant/message appended AFTER the
    // baseline (taken before the prompt is sent) whose text content is
    // non-empty. On timeout the subscription stays alive for a grace window
    // and a late reply is delivered through onLateReply.
    // ---------------------------------------------------------------------------
    function contentText(content) {
      if (!Array.isArray(content)) return '';
      return content.filter(b => b && typeof b === 'object' && b.type === 'text' && typeof b.text === 'string')
        .map(b => b.text).join('');
    }
    function sendAndCaptureReply(ctx, sessionId, text, onLateReply) {
      const sessions = ctx.get('sessions');
      const binding = sessions?.binding?.(sessionId);
      if (!binding || !binding.session) return Promise.reject(new Error('no binding'));
      const session = binding.session;
      return new Promise((resolve, reject) => {
        let baseline = 0;
        try { baseline = binding.eventSource.getSnapshot()?.entries?.length ?? 0; } catch { baseline = 0; }
        let settled = false;
        let unsubscribe = null;
        let lateTimer = null;
        const cleanup = () => {
          clearTimeout(timer);
          clearTimeout(lateTimer);
          if (unsubscribe) { try { unsubscribe(); } catch { /* already disposed */ } unsubscribe = null; }
        };
        const finish = (fn, value) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          fn(value);
        };
        const check = () => {
          if (settled) return;
          let snapshot;
          try { snapshot = binding.eventSource.getSnapshot(); } catch { return; }
          const entries = snapshot?.entries ?? [];
          for (let i = baseline; i < entries.length; i++) {
            const entry = entries[i];
            if (entry?.type === 'event' && entry.event?.type === 'assistant/message') {
              const reply = contentText(entry.event.data?.message?.content);
              if (!reply.trim()) continue;
              cleanup();
              finish(resolve, { timeout: false, reply });
              return;
            }
          }
        };
        try {
          unsubscribe = binding.eventSource.subscribe(() => { try { check(); } catch { /* keep waiting */ } });
        } catch (error) { cleanup(); finish(reject, error); return; }
        const timer = setTimeout(() => {
          finish(resolve, { timeout: true });
          lateTimer = setTimeout(() => {
            if (unsubscribe) { try { unsubscribe(); } catch { /* already disposed */ } unsubscribe = null; }
          }, LATE_WINDOW_MS);
        }, REPLY_TIMEOUT_MS);
        check();
        session.prompt([{ type: 'text', text }], 'queue').then(result => {
          if (!result?.ok && !settled) {
            const code = result?.error?.code ?? 'unknown';
            cleanup();
            finish(reject, new Error(String(result?.error?.message ?? code)));
          }
        }).catch(error => { if (!settled) { cleanup(); finish(reject, error); } });
      });
    }

    function fieldsBlock(item) {
      const lines = [];
      const fields = Array.isArray(item.fields) ? item.fields : [];
      for (const f of fields) {
        if (f && typeof f.label === 'string') lines.push('- ' + f.label + '：' + String(f.value ?? ''));
      }
      const hidden = Array.isArray(item.hiddenFields) ? item.hiddenFields : [];
      for (const f of hidden) {
        if (f && typeof f.name === 'string') {
          const value = String(f.value ?? '').replace(/<br\s*\/?>/gi, '\n').slice(0, 600);
          lines.push('- [隐藏字段] ' + f.name + '：' + value);
        }
      }
      return lines.join('\n');
    }
    function opinionsBlock(item) {
      const list = Array.isArray(item.opinions) ? item.opinions : [];
      return list.map((o, i) =>
        (i + 1) + '. ' + String(o?.person ?? '') + '（' + String(o?.dept ?? '') + '）：' + String(o?.remark ?? '') + (o?.detail ? ' / ' + String(o.detail) : '')
      ).join('\n') || '（无流转意见）';
    }
    function reanalyzePrompt(item, question, currentOpinion) {
      return [
        '你是 OA 审批助理。下面是一条 OA 待办流程的完整资料（表单字段、隐藏字段、全部流转意见）' +
        '与审批人追加的问题。请结合这些资料重新分析该流程，并给出更新后的审批意见。',
        '只输出严格 JSON（不要 markdown 代码块，不要多余文字），字段：',
        '{"risk": "高|中|低", "riskNote": "一句话", "suggestedAction": "批准|同意并提交|提交|通过",',
        ' "suggestedOpinion": "更新后的完整审批意见（100字以内）", "reason": "一句话说明依据"}',
        '',
        '流程标题：' + String(item.title ?? ''),
        '流程编号：' + String(item.requestid ?? ''),
        '分类：' + String(item.category ?? ''),
        '摘要：' + String(item.summary ?? ''),
        '',
        '表单字段与隐藏字段：',
        fieldsBlock(item) || '（无）',
        '',
        '全部流转意见：',
        opinionsBlock(item),
        '',
        '当前审批意见（草稿）：' + String(currentOpinion ?? ''),
        '',
        '审批人追加的问题：' + String(question ?? ''),
        '',
        '请回答 JSON。',
      ].join('\n');
    }
    function parseOpinionJson(text) {
      const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
      const body = fenced ? fenced[1] : text;
      const start = body.indexOf('{');
      const end = body.lastIndexOf('}');
      if (start < 0 || end <= start) return null;
      try {
        const obj = JSON.parse(body.slice(start, end + 1));
        const action = String(obj.suggestedAction ?? '').trim();
        if (!obj.suggestedOpinion) return null;
        return {
          risk: ['高', '中', '低'].includes(String(obj.risk)) ? String(obj.risk) : undefined,
          riskNote: String(obj.riskNote ?? ''),
          suggestedAction: ['批准', '同意并提交', '提交', '通过'].includes(action) ? action : undefined,
          suggestedOpinion: String(obj.suggestedOpinion),
          reason: String(obj.reason ?? ''),
        };
      } catch { return null; }
    }

    // ---------------------------------------------------------------------------
    // Styles — theme tokens only; one style element owned by apply's effect
    // ---------------------------------------------------------------------------
    const css = `
.oa-root { display: flex; flex-direction: column; height: 100%; min-height: 0; color: var(--dsw-alias-label-primary); font-size: 13px; }
.oa-toolbar { display: flex; align-items: center; gap: 8px; padding: 10px 14px 8px; flex-wrap: wrap; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.oa-toolbar-btns { display: flex; gap: 8px; flex-wrap: wrap; }
.oa-hint { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.oa-body { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 14px 16px; display: flex; flex-direction: column; gap: 12px; }
.oa-btn { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 5px 12px; font: inherit; cursor: pointer; }
.oa-btn:hover { background: var(--dsw-alias-bg-layer-2); }
.oa-btn[data-primary="true"] { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); font-weight: 600; }
.oa-btn[data-danger="true"] { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
.oa-btn:disabled { opacity: 0.5; cursor: default; }
.oa-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 10px 12px; background: var(--dsw-alias-bg-layer-1); display: flex; flex-direction: column; gap: 6px; }
.oa-card-head { display: flex; align-items: flex-start; gap: 8px; }
.oa-card-title { font-weight: 600; flex: 1; min-width: 0; line-height: 1.35; }
.oa-badge { font-size: 11px; padding: 1px 8px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.oa-badge[data-risk="高"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent); color: var(--dsw-alias-state-error-primary); }
.oa-badge[data-risk="中"] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 18%, transparent); color: var(--dsw-alias-state-warn-primary); }
.oa-badge[data-risk="低"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 18%, transparent); color: var(--dsw-alias-state-success-primary); }
.oa-badge[data-kind="submitted"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 18%, transparent); color: var(--dsw-alias-state-success-primary); }
.oa-badge[data-kind="failed"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent); color: var(--dsw-alias-state-error-primary); }
.oa-meta { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.oa-keypoints { margin: 0; padding-left: 18px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.oa-keypoints li { margin: 1px 0; }
.oa-label { font-size: 12px; color: var(--dsw-alias-label-secondary); margin-bottom: 2px; }
.oa-textarea, .oa-select, .oa-input { width: 100%; box-sizing: border-box; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 7px 9px; font: inherit; resize: vertical; }
.oa-textarea { min-height: 64px; }
.oa-textarea:focus, .oa-input:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
.oa-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.oa-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 4px; }
.oa-select { width: auto; }
.oa-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; white-space: pre-wrap; }
.oa-ok { color: var(--dsw-alias-state-success-primary); font-size: 12px; }
.oa-log { border: 1px dashed var(--dsw-alias-border-l1); border-radius: 8px; padding: 8px 10px; font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; word-break: break-word; max-height: 180px; overflow-y: auto; }
.oa-overlay { position: fixed; inset: 0; background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent); display: flex; align-items: center; justify-content: center; z-index: 40; }
.oa-dialog { background: var(--dsw-alias-bg-overlay); border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; padding: 16px 18px; max-width: 420px; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 8px 32px color-mix(in srgb, var(--dsw-alias-bg-base) 40%, transparent); }
.oa-dialog-title { font-weight: 600; }
.oa-dialog-body { font-size: 12px; color: var(--dsw-alias-label-secondary); line-height: 1.5; }
.oa-ask-box { border-top: 1px dashed var(--dsw-alias-border-l1); padding-top: 8px; display: flex; flex-direction: column; gap: 6px; }
.oa-raw { font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; word-break: break-word; max-height: 160px; overflow-y: auto; border: 1px dashed var(--dsw-alias-border-l1); border-radius: 8px; padding: 6px 8px; }
.oa-empty { color: var(--dsw-alias-label-secondary); text-align: center; padding: 24px 12px; }
.oa-down { border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, transparent); border-radius: 10px; padding: 14px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); display: flex; flex-direction: column; gap: 8px; }
.oa-down-title { color: var(--dsw-alias-state-error-primary); font-weight: 600; }
.oa-link { color: var(--dsw-alias-brand-primary); text-decoration: none; font-size: 12px; }
.oa-link:hover { text-decoration: underline; }
`;

    // ---------------------------------------------------------------------------
    // The guide glyph (also the icon's geometry)
    // ---------------------------------------------------------------------------
    function GuideGlyph(props) {
      return h('svg', {
        viewBox: '0 0 24 24', width: props?.size ?? 18, height: props?.size ?? 18, 'aria-hidden': true,
      },
      h('rect', { x: 4, y: 3.5, width: 16, height: 17.5, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 }),
      h('path', { d: 'M7.8 8.2h8.4M7.8 11.4h8.4', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
      h('path', { d: 'M7.8 15l2 2 3.6-3.6', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }

    // ---------------------------------------------------------------------------
    // Components
    // ---------------------------------------------------------------------------
    function ServiceDown({ t, onRetry, detail }) {
      return h('div', { className: 'oa-root' },
        h('div', { className: 'oa-down' },
          h('div', { className: 'oa-down-title' }, t('serviceDown')),
          h('div', { className: 'oa-hint' }, detail ? String(detail) : t('serviceDownHint')),
          h('div', null, h('button', { className: 'oa-btn', onClick: onRetry }, t('retry')))));
    }

    function ConfirmDialog({ t, count, onDry, onCommit, onCancel }) {
      return h('div', { className: 'oa-overlay', role: 'presentation', onMouseDown: e => { if (e.target === e.currentTarget) onCancel(); } },
        h('div', { className: 'oa-dialog', role: 'dialog', 'aria-label': t('confirmTitle') },
          h('div', { className: 'oa-dialog-title' }, t('confirmTitle') + ' · ' + count),
          h('div', { className: 'oa-dialog-body' }, t('confirmBody')),
          h('div', { className: 'oa-actions' },
            h('button', { className: 'oa-btn', 'data-primary': true, onClick: onDry }, t('dryRun')),
            h('button', { className: 'oa-btn', 'data-danger': true, onClick: onCommit }, t('realSubmit')),
            h('button', { className: 'oa-btn', onClick: onCancel }, t('cancel')))));
    }

    function AskBox({ ctx, sessionId, item, currentOpinion, onApplied, t }) {
      const [question, setQuestion] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const [error, setError] = React.useState('');
      const [raw, setRaw] = React.useState('');
      const [timeoutHit, setTimeoutHit] = React.useState(false);
      const ask = async () => {
        const q = question.trim();
        if (!q || busy) return;
        setBusy(true); setError(''); setRaw(''); setTimeoutHit(false);
        try {
          const outcome = await sendAndCaptureReply(ctx, sessionId, reanalyzePrompt(item, q, currentOpinion), late => {
            const parsed = parseOpinionJson(late.reply);
            if (parsed) { onApplied(parsed, late.reply); setRaw(''); }
            else setRaw(late.reply);
          });
          if (outcome.timeout) {
            setTimeoutHit(true);
          } else {
            const parsed = parseOpinionJson(outcome.reply);
            if (!parsed) { setRaw(outcome.reply); setError(t('askFailed') + 'unparseable reply'); }
            else { onApplied(parsed, outcome.reply); setRaw(''); setQuestion(''); }
          }
        } catch (e) {
          setError(t('askFailed') + String(e?.message ?? e));
        } finally {
          setBusy(false);
        }
      };
      return h('div', { className: 'oa-ask-box' },
        h('div', { className: 'oa-label' }, t('askTitle')),
        h('textarea', {
          className: 'oa-textarea', style: { minHeight: 44 },
          value: question, placeholder: t('askPlaceholder'),
          onChange: e => setQuestion(e.target.value),
        }),
        h('div', { className: 'oa-row' },
          h('button', { className: 'oa-btn', 'data-primary': true, disabled: busy || !question.trim(), onClick: () => void ask() },
            busy ? t('analyzing') : t('ask')),
          timeoutHit ? h('span', { className: 'oa-hint' }, t('askTimeout')) : null),
        error ? h('div', { className: 'oa-error' }, error) : null,
        raw ? h('details', null,
          h('summary', { className: 'oa-hint' }, t('showRaw')),
          h('div', { className: 'oa-raw' }, raw)) : null);
    }

    function WorkflowCard({ ctx, sessionId, item, state, patchItem, applyAnalysis, t, onSubmitOne, onOpenOne }) {
      const submitted = item.submitStatus;
      const isSubmitted = submitted?.status === 'submitted';
      const isFailed = submitted?.status === 'failed';
      const opinion = state.opinions[item.requestid] ?? item.suggestedOpinion ?? '';
      const action = state.actions[item.requestid] ?? item.suggestedAction ?? '批准';
      const selected = state.selected[item.requestid] ?? false;
      const [draft, setDraft] = React.useState(opinion);
      const draftRef = React.useRef(draft);
      draftRef.current = draft;
      const [savedTick, setSavedTick] = React.useState(false);
      const [saveError, setSaveError] = React.useState('');
      const [opening, setOpening] = React.useState(false);
      const [openError, setOpenError] = React.useState('');
      const [showAsk, setShowAsk] = React.useState(false);
      // Keep the box in step when the stored opinion changes (e.g. after re-analysis).
      React.useEffect(() => { setDraft(opinion); }, [opinion]);
      const riskLabel = item.risk || t('unknown');
      const riskT = riskLabel === '高' ? t('riskHigh') : riskLabel === '中' ? t('riskMid') : riskLabel === '低' ? t('riskLow') : riskLabel;
      const saveOpinion = async () => {
        setSaveError('');
        try {
          const plan = await fetchPlan(undefined);
          // The service's /api/save keeps only entries with `selected`, so every
          // persisted row carries it; the updated opinion replaces this flow's.
          const items = plan.map(p => {
            if (p.requestid !== item.requestid) return {
              requestid: p.requestid, title: p.title, action: p.suggestedAction, opinion: p.suggestedOpinion,
              link: p.link, detailUrl: p.detailUrl, selected: true,
            };
            return { requestid: item.requestid, title: item.title, action, opinion: draftRef.current, link: item.link, detailUrl: item.detailUrl, selected: true };
          });
          await apiPost('/api/save', items);
          patchItem({ opinions: draftRef.current, actions: action });
          setSavedTick(true);
          setTimeout(() => setSavedTick(false), 2000);
        } catch (e) {
          setSaveError(String(e?.message ?? e));
        }
      };
      const openOne = async () => {
        setOpening(true); setOpenError('');
        try {
          const res = await apiPost('/api/open', { requestid: item.requestid, opinion: draftRef.current });
          window.alert(String(res?.msg ?? ''));
        } catch (e) {
          setOpenError(String(e?.message ?? e));
        } finally { setOpening(false); }
      };
      return h('div', { className: 'oa-card' },
        h('div', { className: 'oa-card-head' },
          h('input', {
            type: 'checkbox', 'aria-label': String(item.title ?? ''),
            checked: selected, disabled: isSubmitted,
            onChange: e => patchItem({ selected: e.target.checked }),
          }),
          h('div', { className: 'oa-card-title' }, String(item.title ?? '')),
          isSubmitted ? h('span', { className: 'oa-badge', 'data-kind': 'submitted' }, t('statusSubmitted'))
            : isFailed ? h('span', { className: 'oa-badge', 'data-kind': 'failed' }, t('statusFailed') + (submitted?.msg ? '：' + submitted.msg : ''))
            : h('span', { className: 'oa-badge', 'data-risk': riskLabel }, t('risk') + ' ' + riskT)),
        h('div', { className: 'oa-meta' },
          String(item.category ?? '') +
          (item.analyzedAt || item.summary ? ' · ' : '') +
          (item.summary ? String(item.summary).slice(0, 160) : '')),
        Array.isArray(item.keyPoints) && item.keyPoints.length > 0
          ? h('ul', { className: 'oa-keypoints' }, item.keyPoints.slice(0, 6).map((k, i) => h('li', { key: i }, String(k))))
          : null,
        item.riskNote ? h('div', { className: 'oa-hint' }, t('risk') + '：' + String(item.riskNote)) : null,
        item.reason ? h('div', { className: 'oa-hint' }, String(item.reason)) : null,
        h('div', null,
          h('div', { className: 'oa-label' }, t('action')),
          h('div', { className: 'oa-row' },
            h('select', {
              className: 'oa-select', value: action, disabled: isSubmitted,
              onChange: e => patchItem({ actions: e.target.value }),
            },
              ['批准', '同意并提交', '提交', '通过'].map(a => h('option', { key: a, value: a }, a))))),
        h('div', null,
          h('div', { className: 'oa-label' }, t('opinion')),
          h('textarea', {
            className: 'oa-textarea', value: draft, disabled: isSubmitted,
            onChange: e => setDraft(e.target.value),
          })),
        h('div', { className: 'oa-actions' },
          h('button', { className: 'oa-btn', disabled: isSubmitted || !draft.trim(), onClick: () => void saveOpinion() }, t('saveOpinion')),
          savedTick ? h('span', { className: 'oa-ok' }, t('opinionSaved')) : null,
          saveError ? h('span', { className: 'oa-error' }, saveError) : null,
          h('button', { className: 'oa-btn', disabled: isSubmitted || opening, onClick: () => void openOne() },
            opening ? t('opening') : t('openFlow')),
          h('button', { className: 'oa-btn', disabled: isSubmitted, onClick: () => setShowAsk(v => !v) }, t('ask')),
          h('button', { className: 'oa-btn', 'data-primary': true, disabled: isSubmitted, onClick: () => onSubmitOne(item, action, draftRef.current) },
            t('submitThis'))),
        openError ? h('div', { className: 'oa-error' }, openError) : null,
        showAsk
          ? h(AskBox, {
              ctx, sessionId, item, currentOpinion: draftRef.current, t,
              onApplied: (parsed) => {
                // Single apply path: updates opinion/action locally AND persists
                // risk/riskNote/reason/keyPoints to the server for display.
                if (applyAnalysis) applyAnalysis(parsed);
                setDraft(parsed.suggestedOpinion ?? draftRef.current);
                setShowAsk(false);
              },
            })
          : null);
    }

    function WorkbenchPanel({ ctx, sessionId, t }) {
      const [state, setState] = React.useState(loadState);
      const stateRef = React.useRef(state);
      stateRef.current = state;
      const [plan, setPlan] = React.useState(null);
      const [loadError, setLoadError] = React.useState('');
      const [serviceUp, setServiceUp] = React.useState(null);
      const [refreshing, setRefreshing] = React.useState(false);
      const [refreshLog, setRefreshLog] = React.useState('');
      const [confirming, setConfirming] = React.useState(null); // { count, items }
      const [submitLog, setSubmitLog] = React.useState('');
      const [submitting, setSubmitting] = React.useState(false);
      const abortRef = React.useRef(null);

      const update = React.useCallback(next => {
        setState(prev => {
          const value = typeof next === 'function' ? next(prev) : next;
          saveState(value);
          return value;
        });
      }, []);

      const load = React.useCallback(async () => {
        setLoadError('');
        try {
          const planData = await fetchPlan(undefined);
          setPlan(Array.isArray(planData) ? planData : []);
          setServiceUp(true);
          try {
            const submittedMap = await fetchSubmitted(undefined);
            setPlan(prev => (Array.isArray(prev) ? prev.map(p => ({
              ...p,
              submitStatus: submittedMap?.[p.requestid] ?? p.submitStatus ?? null,
            })) : prev));
          } catch { /* submitted status stays as the plan supplied */ }
        } catch (e) {
          setServiceUp(false);
          setLoadError(String(e?.message ?? e));
        }
      }, []);

      React.useEffect(() => {
        const controller = new AbortController();
        abortRef.current = controller;
        void load();
        return () => controller.abort();
      }, [load]);

      const refreshTodos = async () => {
        if (refreshing) return;
        setRefreshing(true);
        setRefreshLog('');
        try {
          await streamPost('/api/refresh', {}, line => {
            if (line?.status === 'done' || line?.status === 'error') {
              setRefreshLog(prev => prev + (line.msg ?? '') + '\n');
            } else if (line?.msg) {
              setRefreshLog(prev => prev + (line.msg ?? '') + '\n');
            }
          });
          await load();
        } catch (e) {
          setRefreshLog(prev => prev + String(e?.message ?? e) + '\n');
          if (String(e?.message ?? '').includes('Failed to fetch')) setServiceUp(false);
        } finally { setRefreshing(false); }
      };

      const patchItem = (requestid, fields) => update(prev => ({
        selected: { ...prev.selected, ...(fields.selected !== undefined ? { [requestid]: fields.selected } : {}) },
        opinions: { ...prev.opinions, ...(fields.opinions !== undefined ? { [requestid]: fields.opinions } : {}) },
        actions: { ...prev.actions, ...(fields.actions !== undefined ? { [requestid]: fields.actions } : {}) },
      }));

      // Apply AI re-analysis results: update local UI state AND persist to the
      // server's analysis.json so the update survives reloads/other sessions.
      const applyAnalysis = React.useCallback(async (requestid, parsed) => {
        // 1) local UI update (opinion/risk/action in one patch)
        update(prev => ({
          opinions: { ...prev.opinions, ...(parsed.suggestedOpinion ? { [requestid]: parsed.suggestedOpinion } : {}) },
          ...(parsed.suggestedAction ? { actions: { ...prev.actions, [requestid]: parsed.suggestedAction } } : {}),
        }));
        setPlan(prev => {
          if (!Array.isArray(prev)) return prev;
          return prev.map(p => p.requestid === requestid ? {
            ...p,
            ...(parsed.risk ? { risk: parsed.risk } : {}),
            ...(parsed.riskNote ? { riskNote: parsed.riskNote } : {}),
            ...(parsed.reason ? { reason: parsed.reason } : {}),
            ...(parsed.keyPoints ? { keyPoints: parsed.keyPoints } : {}),
            ...(parsed.summary ? { summary: parsed.summary } : {}),
            ...(parsed.suggestedOpinion ? { suggestedOpinion: parsed.suggestedOpinion } : {}),
            ...(parsed.suggestedAction ? { suggestedAction: parsed.suggestedAction } : {}),
            analyzedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
          } : p);
        });
        // 2) persist to server: rewrite analysis.json items for this flow
        try {
          await apiPost('/api/analysis/update', {
            requestid,
            patch: {
              ...(parsed.risk ? { risk: parsed.risk } : {}),
              ...(parsed.riskNote ? { riskNote: parsed.riskNote } : {}),
              ...(parsed.reason ? { reason: parsed.reason } : {}),
              ...(parsed.keyPoints ? { keyPoints: parsed.keyPoints } : {}),
              ...(parsed.summary ? { summary: parsed.summary } : {}),
              ...(parsed.suggestedOpinion ? { suggestedOpinion: parsed.suggestedOpinion } : {}),
              ...(parsed.suggestedAction ? { suggestedAction: parsed.suggestedAction } : {}),
            },
          });
        } catch { /* server persistence is best-effort; local UI already updated */ }
      }, [update]);

      const runSubmit = async (items, commit) => {
        setSubmitting(true);
        setSubmitLog('');
        try {
          await streamPost('/api/submit' + (commit ? '?force=1' : ''), items, line => {
            if (line?.status === 'result') {
              setSubmitLog(prev => prev + '[' + line.requestid + '] ' + (line.ok === true ? 'OK' : 'FAIL ' + (line.msg ?? '')) + '\n');
            } else if (line?.type === 'summary') {
              setSubmitLog(prev => prev + (commit ? '[summary] commit finished\n' : '[summary] dry run finished\n'));
            } else if (typeof line === 'string') {
              setSubmitLog(prev => prev + line + '\n');
            } else if (line?.msg) {
              setSubmitLog(prev => prev + line.msg + '\n');
            } else {
              setSubmitLog(prev => prev + JSON.stringify(line) + '\n');
            }
          });
          await load();
        } catch (e) {
          setSubmitLog(prev => prev + String(e?.message ?? e) + '\n');
          if (String(e?.message ?? '').includes('Failed to fetch')) setServiceUp(false);
        } finally { setSubmitting(false); setConfirming(null); }
      };

      const submitOne = (item, action, opinion) => {
        const planItem = { requestid: item.requestid, title: item.title, action, opinion, link: item.link, detailUrl: item.detailUrl };
        setConfirming({ count: 1, items: [planItem] });
      };
      const submitSelected = () => {
        const selectedIds = plan.filter(p => (stateRef.current.selected[p.requestid] ?? false) && p.submitStatus?.status !== 'submitted');
        if (selectedIds.length === 0) { setSubmitLog(t('noSelection') + '\n'); return; }
        const items = selectedIds.map(p => ({
          requestid: p.requestid, title: p.title,
          action: stateRef.current.actions[p.requestid] ?? p.suggestedAction ?? '批准',
          opinion: stateRef.current.opinions[p.requestid] ?? p.suggestedOpinion ?? '',
          link: p.link, detailUrl: p.detailUrl,
        }));
        setConfirming({ count: items.length, items });
      };

      if (serviceUp === false) {
        return h(ServiceDown, { t, onRetry: () => void load(), detail: loadError || undefined });
      }
      const selectedCount = Array.isArray(plan)
        ? plan.filter(p => (state.selected[p.requestid] ?? false) && p.submitStatus?.status !== 'submitted').length
        : 0;
      return h('div', { className: 'oa-root' },
        h('div', { className: 'oa-toolbar' },
          h('div', { className: 'oa-toolbar-btns' },
            h('button', { className: 'oa-btn', 'data-primary': true, disabled: refreshing, onClick: () => void refreshTodos() },
              refreshing ? t('refreshing') : t('refresh')),
            h('button', { className: 'oa-btn', onClick: () => update(prev => {
              const selected = {};
              for (const p of plan ?? []) selected[p.requestid] = true;
              return { ...prev, selected };
            }) }, t('selectAll')),
            h('button', { className: 'oa-btn', onClick: () => update(prev => ({ ...prev, selected: {} })) }, t('selectNone')),
            h('button', { className: 'oa-btn', 'data-primary': true, disabled: submitting || selectedCount === 0, onClick: submitSelected },
              t('submitSelected').replace('{n}', String(selectedCount)))),
          h('div', { className: 'oa-hint' }, t('fetchHint'))),
        h('div', { className: 'oa-body' },
          refreshLog ? h('div', { className: 'oa-log' }, refreshLog) : null,
          submitLog ? h('div', null,
            h('div', { className: 'oa-label' }, t('submitLog')),
            h('div', { className: 'oa-log' }, submitLog)) : null,
          plan === null && !loadError ? h('div', { className: 'oa-empty' }, '…') : null,
          loadError && serviceUp !== false ? h('div', { className: 'oa-error' }, t('loadError') + loadError) : null,
          Array.isArray(plan) && plan.length === 0 ? h('div', { className: 'oa-empty' }, t('emptyList')) : null,
          Array.isArray(plan) ? plan.map(item => h(WorkflowCard, {
            key: item.requestid, ctx, sessionId, item, t,
            state, patchItem: fields => patchItem(item.requestid, fields),
            applyAnalysis: parsed => void applyAnalysis(item.requestid, parsed),
            onSubmitOne: submitOne, onOpenOne: () => {},
          })) : null),
        confirming
          ? h(ConfirmDialog, {
              t, count: confirming.count,
              onDry: () => void runSubmit(confirming.items, false),
              onCommit: () => void runSubmit(confirming.items, true),
              onCancel: () => setConfirming(null),
            })
          : null);
    }

    // ---------------------------------------------------------------------------
    // Plugin body
    // ---------------------------------------------------------------------------
    return {
      inject: ['slots', 'locale', 'sidebarRightTabs', 'sessions'],
      apply(ctx) {
        const t = ctx.locale.bind(NS);
        ctx.effect(() => ctx.locale.register(NS, dicts), NS + ': dictionaries');
        // One style element for every mounted panel; removed with the plugin.
        if (typeof document !== 'undefined') {
          ctx.effect(() => {
            const el = document.createElement('style');
            el.setAttribute('data-source', PLUGIN_ID);
            el.textContent = css;
            document.head.appendChild(el);
            return () => { el.remove(); };
          }, NS + ': styles');
        }
        ctx.effect(
          () => ctx.sidebarRightTabs.register({
            id: PLUGIN_ID,
            kind: KIND,
            title: () => t('tabTitle'),
            guide: [{
              id: 'workbench',
              order: 60,
              title: () => t('guideTitle'),
              description: () => t('guideDesc'),
              icon: GuideGlyph,
            }],
          }),
          NS + ': tab type',
        );
        ctx.effect(
          () => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register(
            { name: 'sidebar.right.pane.tab', key: PLUGIN_ID, locale: NS },
            function OaApprovalTab(props) {
              // Session-scoped slot entries receive the current Session identity
              // as the standard `sessionId` prop (SessionStandardProps).
              const sessionId = props?.sessionId;
              if (!sessionId) {
                return h('div', { className: 'oa-root' }, h('div', { className: 'oa-empty' }, t('noSession')));
              }
              return h(WorkbenchPanel, { ctx, sessionId, t });
            },
          )),
          NS + ': tab body',
        );
      },
    };
  },
});
