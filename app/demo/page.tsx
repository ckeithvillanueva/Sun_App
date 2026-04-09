'use client';

import { useState } from 'react';
import UVArcGauge from '@/components/UVArcGauge';
import UVBadge from '@/components/UVBadge';
import { colors } from '@/lib/colors';
import { DEMO_SCENARIOS, DEFAULT_DEMO_SCENARIO, type DemoScenario } from '@/lib/demo-data';
import { getUVStatus } from '@/lib/uv';
import type { UVResponse } from '@/types';

type ViewMode = 'user' | 'dev' | 'agent';

export default function DemoPage() {
  const [scenario, setScenario]   = useState<DemoScenario>(DEFAULT_DEMO_SCENARIO);
  const [viewMode, setViewMode]   = useState<ViewMode>('user');
  const [copied, setCopied]       = useState(false);

  const { data, label, emoji } = DEMO_SCENARIOS[scenario];
  const uvStatus = getUVStatus(data.uv_index);

  const showAlert = uvStatus.notify;
  const alertText =
    data.status === 'extreme'   ? '⚠️  UV is EXTREME — avoid outdoors if possible' :
    data.status === 'very_high' ? '⚠️  UV is VERY HIGH — limit outdoor exposure' :
    data.status === 'high'      ? '⚠️  UV is HIGH — take precautions' : '';

  const badgeLabel =
    data.status === 'low'       ? 'LOW — Safe ✓' :
    data.status === 'moderate'  ? 'MODERATE' :
    data.status === 'high'      ? 'HIGH — Take precautions' :
    data.status === 'very_high' ? 'VERY HIGH — Take precautions' :
    'EXTREME — Take precautions';

  function handleShare() {
    const url = `${window.location.origin}/demo?scenario=${scenario}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div style={{ backgroundColor: colors.deepSpaceBlue, minHeight: '100vh' }}>
      <div style={{ width: '100%', maxWidth: 390, margin: '0 auto' }}>

        {/* View toggle + Share */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            backgroundColor: colors.darkTeal,
          }}
        >
          <div style={{ display: 'flex', gap: 4 }}>
            {(['user', 'dev', 'agent'] as ViewMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: viewMode === mode ? colors.saffron : colors.deepSpaceBlue,
                  color: viewMode === mode ? colors.deepSpaceBlue : colors.coolSteel,
                  textTransform: 'capitalize',
                }}
              >
                {mode === 'user' ? '👤 User' : mode === 'dev' ? '🛠 Dev' : '🤖 Agent'}
              </button>
            ))}
          </div>
          <button
            onClick={handleShare}
            style={{
              fontSize: 11,
              fontWeight: 600,
              padding: '4px 12px',
              borderRadius: 999,
              border: 'none',
              cursor: 'pointer',
              backgroundColor: copied ? colors.jungleGreen : colors.ironGrey,
              color: 'white',
            }}
          >
            {copied ? '✓ Copied!' : '🔗 Share'}
          </button>
        </div>

        {/* Scenario selector */}
        <div
          style={{
            display: 'flex',
            gap: 6,
            padding: '8px 16px',
            overflowX: 'auto',
            backgroundColor: colors.deepSpaceBlue,
          }}
        >
          {(Object.entries(DEMO_SCENARIOS) as [DemoScenario, typeof DEMO_SCENARIOS[DemoScenario]][]).map(
            ([key, s]) => (
              <button
                key={key}
                onClick={() => setScenario(key)}
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: `1px solid ${scenario === key ? colors.saffron : colors.darkTeal}`,
                  cursor: 'pointer',
                  backgroundColor: scenario === key ? colors.saffron + '22' : 'transparent',
                  color: scenario === key ? colors.saffron : colors.coolSteel,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {s.emoji} {s.label}
              </button>
            )
          )}
        </div>

        {/* ── USER VIEW ── */}
        {viewMode === 'user' && <UserView data={data} showAlert={showAlert} alertText={alertText} badgeLabel={badgeLabel} uvStatus={uvStatus} />}

        {/* ── DEV VIEW ── */}
        {viewMode === 'dev' && <DevView data={data} scenario={scenario} />}

        {/* ── AGENT VIEW ── */}
        {viewMode === 'agent' && <AgentView data={data} />}

        {/* Demo badge */}
        <div style={{ padding: '12px 16px', textAlign: 'center' }}>
          <span style={{ fontSize: 10, color: colors.dimGrey, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Demo Mode · Fixture Data · No API Calls
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── User View ───────────────────────────────────────────────────────────────

function UserView({
  data,
  showAlert,
  alertText,
  badgeLabel,
  uvStatus,
}: {
  data: UVResponse;
  showAlert: boolean;
  alertText: string;
  badgeLabel: string;
  uvStatus: ReturnType<typeof getUVStatus>;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>

      {/* Status bar */}
      <div style={{ height: 44, backgroundColor: colors.darkTeal, flexShrink: 0, position: 'relative' }}>
        <p style={{ position: 'absolute', left: 16, top: 14, color: colors.coolSteel, fontSize: 13, fontWeight: 600 }}>
          12:00 PM
        </p>
        <p style={{ position: 'absolute', left: 130, top: 14, color: colors.lilaAsh, fontSize: 13 }}>
          📍 Austin, TX
        </p>
      </div>

      {/* Alert banner */}
      {showAlert && (
        <div style={{ height: 40, backgroundColor: colors.lobsterPink, flexShrink: 0, position: 'relative' }}>
          <p style={{ position: 'absolute', left: 14, top: 11, fontSize: 12, fontWeight: 600, color: 'white', width: 340 }}>
            {alertText}
          </p>
        </div>
      )}

      {/* Gauge — 230px matches Figma */}
      <div style={{ height: 230, backgroundColor: colors.deepSpaceBlue, flexShrink: 0, position: 'relative', overflow: 'hidden' }}>
        <UVArcGauge uv={data.uv_index} />
        <p style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 82, width: 140, fontSize: 64, fontWeight: 700, lineHeight: 1, color: uvStatus.color, textAlign: 'center' }}>
          {Math.round(data.uv_index)}
        </p>
        <p style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 152, width: 100, fontSize: 10, fontWeight: 600, color: colors.lilaAsh, textAlign: 'center' }}>
          UV INDEX
        </p>
        <div style={{ position: 'absolute', left: 12, top: 168, fontSize: 10, color: colors.coolSteel, lineHeight: 1.4 }}>
          <p>Sunrise</p><p>{data.sunrise}</p>
        </div>
        <div style={{ position: 'absolute', right: 12, top: 168, fontSize: 10, color: colors.coolSteel, lineHeight: 1.4, textAlign: 'right' }}>
          <p>Sunset</p><p>{data.sunset}</p>
        </div>
      </div>

      {/* Badge */}
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 10, paddingBottom: 10, flexShrink: 0 }}>
        <div style={{ width: 220, height: 30, borderRadius: 15, backgroundColor: uvStatus.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: 'white', textAlign: 'center' }}>{badgeLabel}</p>
        </div>
      </div>

      {/* Instruction card */}
      <div style={{ margin: '0 16px 12px', borderRadius: 10, backgroundColor: colors.darkTeal, padding: '10px 14px 14px' }}>
        <p style={{ fontSize: 9, fontWeight: 600, color: colors.lilaAsh, marginBottom: 6, letterSpacing: '0.08em' }}>WHAT YOU SHOULD DO</p>
        <p style={{ fontSize: 12, color: colors.sandDune, lineHeight: 1.5 }}>{data.actions[0]}</p>
      </div>

      {/* Factors */}
      <div style={{ margin: '0 16px 24px' }}>
        <p style={{ fontSize: 14, fontWeight: 600, color: colors.sandDune, marginBottom: 10 }}>Things affecting the UV score</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 11 }}>
          {[{ icon: '☁️', label: 'Cloud Cover' }, { icon: '🕐', label: 'Time of Day' }, { icon: '🪞', label: 'Surface Reflection' }, { icon: '⛰️', label: 'Altitude' }].map(({ icon, label }) => (
            <div key={label} style={{ height: 60, borderRadius: 10, backgroundColor: colors.darkTeal, position: 'relative', overflow: 'hidden' }}>
              <p style={{ position: 'absolute', left: 10, top: 12, fontSize: 18 }}>{icon}</p>
              <p style={{ position: 'absolute', left: 42, top: 20, fontSize: 12, fontWeight: 600, color: colors.sandDune }}>{label}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

// ─── Dev View ────────────────────────────────────────────────────────────────

function DevView({ data, scenario }: { data: UVResponse; scenario: DemoScenario }) {
  const curlCmd = `curl "http://localhost:3000/api/uv?demo=${scenario}"`;

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ borderRadius: 10, backgroundColor: colors.darkTeal, padding: 14 }}>
        <p style={{ fontSize: 9, fontWeight: 600, color: colors.lilaAsh, marginBottom: 8, letterSpacing: '0.08em' }}>CURL</p>
        <p style={{ fontSize: 11, color: colors.sandDune, fontFamily: 'monospace', wordBreak: 'break-all' }}>{curlCmd}</p>
      </div>
      <div style={{ borderRadius: 10, backgroundColor: colors.darkTeal, padding: 14 }}>
        <p style={{ fontSize: 9, fontWeight: 600, color: colors.lilaAsh, marginBottom: 8, letterSpacing: '0.08em' }}>GET /api/uv RESPONSE</p>
        <pre style={{ fontSize: 10, color: colors.sandDune, fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0 }}>
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    </div>
  );
}

// ─── Agent View ───────────────────────────────────────────────────────────────

function AgentView({ data }: { data: UVResponse }) {
  const agentFields = {
    status:   data.status,
    trend:    data.trend,
    briefing: data.briefing,
    actions:  data.actions,
  };

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ borderRadius: 10, backgroundColor: colors.darkTeal, padding: 14 }}>
        <p style={{ fontSize: 9, fontWeight: 600, color: colors.lilaAsh, marginBottom: 8, letterSpacing: '0.08em' }}>AGENT-READABLE FIELDS</p>
        <pre style={{ fontSize: 11, color: colors.sandDune, fontFamily: 'monospace', whiteSpace: 'pre-wrap', margin: 0 }}>
          {JSON.stringify(agentFields, null, 2)}
        </pre>
      </div>

      <div style={{ borderRadius: 10, backgroundColor: colors.darkTeal, padding: 14 }}>
        <p style={{ fontSize: 9, fontWeight: 600, color: colors.lilaAsh, marginBottom: 6, letterSpacing: '0.08em' }}>STATUS</p>
        <UVBadge status={data.status} />
      </div>

      <div style={{ borderRadius: 10, backgroundColor: colors.darkTeal, padding: 14 }}>
        <p style={{ fontSize: 9, fontWeight: 600, color: colors.lilaAsh, marginBottom: 6, letterSpacing: '0.08em' }}>BRIEFING</p>
        <p style={{ fontSize: 13, color: colors.sandDune, lineHeight: 1.6 }}>{data.briefing}</p>
      </div>

      <div style={{ borderRadius: 10, backgroundColor: colors.darkTeal, padding: 14 }}>
        <p style={{ fontSize: 9, fontWeight: 600, color: colors.lilaAsh, marginBottom: 6, letterSpacing: '0.08em' }}>ACTIONS</p>
        {data.actions.map((action, i) => (
          <p key={i} style={{ fontSize: 13, color: colors.sandDune, lineHeight: 1.6 }}>• {action}</p>
        ))}
      </div>
    </div>
  );
}
