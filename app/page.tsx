import { Suspense } from 'react';
import UVArcGauge from '@/components/UVArcGauge';
import { colors } from '@/lib/colors';
import { fetchUVForecast, currentUV, uvTrend, peakHour, formatTime } from '@/lib/openmeteo';
import { getUVStatus } from '@/lib/uv';

const DEFAULT_LAT = 30.2672;
const DEFAULT_LON = -97.7431;
const LOCATION_LABEL = 'Austin, TX';

interface PageProps {
  searchParams: Promise<{ lat?: string; lon?: string }>;
}

async function UVDashboard({ lat, lon }: { lat: number; lon: number }) {
  const data     = await fetchUVForecast(lat, lon);
  const uv       = currentUV(data);
  const trend    = uvTrend(data);
  const peak     = peakHour(data);
  const sunrise  = formatTime(data.daily.sunrise[0]);
  const sunset   = formatTime(data.daily.sunset[0]);
  const uvStatus = getUVStatus(uv);
  void trend; void peak;

  const showAlert = uvStatus.notify;
  const alertText =
    uvStatus.status === 'extreme'   ? '⚠️  UV is EXTREME — avoid outdoors if possible' :
    uvStatus.status === 'very_high' ? '⚠️  UV is VERY HIGH — limit outdoor exposure' :
    '⚠️  UV is HIGH — take precautions';

  const badgeLabel =
    uvStatus.status === 'low'       ? 'LOW — Safe ✓' :
    uvStatus.status === 'moderate'  ? 'MODERATE' :
    uvStatus.status === 'high'      ? 'HIGH — Take precautions' :
    uvStatus.status === 'very_high' ? 'VERY HIGH — Take precautions' :
    'EXTREME — Take precautions';

  const timeLabel = new Date().toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: false,
  });

  return (
    <div style={{ backgroundColor: colors.deepSpaceBlue, display: 'flex', flexDirection: 'column' }}>

      {/* Status Bar */}
      <div style={{ height: 44, backgroundColor: colors.darkTeal, flexShrink: 0, position: 'relative' }}>
        <p style={{ position: 'absolute', left: 16, top: 14, color: colors.coolSteel, fontSize: 13, fontWeight: 600 }}>
          {timeLabel}
        </p>
        <p style={{ position: 'absolute', left: 130, top: 14, color: colors.lilaAsh, fontSize: 13 }}>
          📍 {LOCATION_LABEL}
        </p>
      </div>

      {/* Alert Banner */}
      {showAlert && (
        <div style={{ height: 40, backgroundColor: colors.lobsterPink, flexShrink: 0, position: 'relative' }}>
          <p style={{ position: 'absolute', left: 14, top: 11, fontSize: 12, fontWeight: 600, color: 'white', width: 340 }}>
            {alertText}
          </p>
        </div>
      )}

      {/* Gauge Panel — 230px matches Figma */}
      <div style={{ height: 230, backgroundColor: colors.deepSpaceBlue, flexShrink: 0, position: 'relative', overflow: 'hidden' }}>
        <UVArcGauge uv={uv} />
        {/* Number sits at y=82 per Figma — inside the arc opening */}
        <p style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 82, width: 140, fontSize: 64, fontWeight: 700, lineHeight: 1, color: uvStatus.color, textAlign: 'center' }}>
          {Math.round(uv)}
        </p>
        <p style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 152, width: 100, fontSize: 10, fontWeight: 600, color: colors.lilaAsh, textAlign: 'center' }}>
          UV INDEX
        </p>
        <div style={{ position: 'absolute', left: 12, top: 168, fontSize: 10, color: colors.coolSteel, lineHeight: 1.4 }}>
          <p>Sunrise</p><p>{sunrise}</p>
        </div>
        <div style={{ position: 'absolute', right: 12, top: 168, fontSize: 10, color: colors.coolSteel, lineHeight: 1.4, textAlign: 'right' }}>
          <p>Sunset</p><p>{sunset}</p>
        </div>
      </div>

      {/* Badge */}
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 10, paddingBottom: 10, flexShrink: 0 }}>
        <div style={{ width: 220, height: 30, borderRadius: 15, backgroundColor: uvStatus.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: 'white', textAlign: 'center' }}>
            {badgeLabel}
          </p>
        </div>
      </div>

      {/* Instruction card */}
      <div style={{ margin: '0 16px 12px', borderRadius: 10, backgroundColor: colors.darkTeal, padding: '10px 14px 14px' }}>
        <p style={{ fontSize: 9, fontWeight: 600, color: colors.lilaAsh, marginBottom: 6, letterSpacing: '0.08em' }}>
          WHAT YOU SHOULD DO
        </p>
        <p style={{ fontSize: 12, color: colors.sandDune, lineHeight: 1.5 }}>
          {uvStatus.action}
        </p>
      </div>

      {/* Things affecting the UV score */}
      <div style={{ margin: '0 16px 24px' }}>
        <p style={{ fontSize: 14, fontWeight: 600, color: colors.sandDune, marginBottom: 10 }}>
          Things affecting the UV score
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 11 }}>
          {[
            { icon: '☁️', label: 'Cloud Cover' },
            { icon: '🕐', label: 'Time of Day' },
            { icon: '🪞', label: 'Surface Reflection' },
            { icon: '⛰️', label: 'Altitude' },
          ].map(({ icon, label }) => (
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

export default async function HomePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const lat = parseFloat(params.lat ?? String(DEFAULT_LAT));
  const lon = parseFloat(params.lon ?? String(DEFAULT_LON));

  return (
    <main style={{ backgroundColor: colors.deepSpaceBlue, minHeight: '100vh', display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 390, overflow: 'hidden' }}>
        <Suspense fallback={<LoadingSkeleton />}>
          <UVDashboard lat={lat} lon={lon} />
        </Suspense>
      </div>
    </main>
  );
}

function LoadingSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: 44, backgroundColor: colors.darkTeal }} />
      <div style={{ height: 230, backgroundColor: colors.deepSpaceBlue }} />
      <div style={{ height: 50, margin: '10px 85px', borderRadius: 15, backgroundColor: colors.darkTeal }} />
    </div>
  );
}
