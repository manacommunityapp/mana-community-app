import React, { useState, useEffect } from 'react';
import {
  Gauge, Droplets, Shield, CheckCircle, XCircle, AlertTriangle,
  Info, Zap, MapPin, Truck
} from 'lucide-react';
import { utilityMeterTestService, type UtilityDashboard } from '../../../services/utilitymeter/utilityMeterTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO: UtilityDashboard = {
  totalTests: 7, passed: 5, failed: 2, pending: 0, passRate: 71.4,
  meterTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'MTR-001', testCaseName: 'Out-of-order 15-min readings reordered', scenario: 'OUT_OF_ORDER_READINGS', meterType: 'ELECTRICITY', flatNumber: 'A-301', currentBalance: 1250, autoCutoffThreshold: 0, autoCutoffTriggered: false, readingIntervalMinutes: 15, outOfOrderReadings: 3, readingsReordered: true, tariffSource: 'GRID', tariffRatePerUnit: 8.5, dgTariffRatePerUnit: 14, tariffSwitchCorrect: true, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'MTR-002', testCaseName: 'Negative balance — auto-cutoff not triggered', scenario: 'NEGATIVE_BALANCE_AUTO_CUTOFF', meterType: 'ELECTRICITY', flatNumber: 'B-105', currentBalance: -45, autoCutoffThreshold: 0, autoCutoffTriggered: false, readingIntervalMinutes: 15, outOfOrderReadings: 0, readingsReordered: false, tariffSource: 'GRID', tariffRatePerUnit: 8.5, dgTariffRatePerUnit: 14, tariffSwitchCorrect: true, testResult: 'FAIL', failureReason: 'Balance ₹-45 but meter not cut off — relay command not sent to smart meter' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'MTR-003', testCaseName: 'DG → Grid tariff switch at power restore', scenario: 'DG_TO_GRID_TARIFF_SWITCH', meterType: 'ELECTRICITY', flatNumber: 'C-201', currentBalance: 800, autoCutoffThreshold: 0, autoCutoffTriggered: false, readingIntervalMinutes: 15, outOfOrderReadings: 0, readingsReordered: false, tariffSource: 'DG_GENERATOR', tariffRatePerUnit: 14, dgTariffRatePerUnit: 14, tariffSwitchCorrect: true, testResult: 'PASS', failureReason: '' },
    { id: 4, communityId: 'COMM-001', testCaseCode: 'MTR-004', testCaseName: 'Water meter stale data — offline 2 hours', scenario: 'METER_OFFLINE_STALE_DATA', meterType: 'WATER', flatNumber: 'A-102', currentBalance: 500, autoCutoffThreshold: 0, autoCutoffTriggered: false, readingIntervalMinutes: 15, outOfOrderReadings: 0, readingsReordered: false, tariffSource: 'GRID', tariffRatePerUnit: 0.05, dgTariffRatePerUnit: 0, tariffSwitchCorrect: true, testResult: 'PASS', failureReason: '' },
  ],
  patrolTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'PTL-001', testCaseName: 'Guard QR scan — valid GPS location', scenario: 'QR_SCAN_VALID_LOCATION', verificationType: 'QR_CODE', guardName: 'Ramesh', checkpointName: 'Gate 2 Booth', scannedLatitude: 12.9716, scannedLongitude: 77.5946, expectedLatitude: 12.9716, expectedLongitude: 77.5946, gpsDeviationMeters: 2.3, gpsSpoofDetected: false, tankerVendor: '', entryWeightKg: 0, exitWeightKg: 0, deliveredLiters: 0, invoicedLiters: 0, volumeVariancePercent: 0, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'PTL-002', testCaseName: 'NFC scan — GPS spoof from 5km away', scenario: 'NFC_SCAN_GPS_SPOOF_REJECTED', verificationType: 'NFC', guardName: 'Sunil', checkpointName: 'Basement Parking P2', scannedLatitude: 13.015, scannedLongitude: 77.61, expectedLatitude: 12.9716, expectedLongitude: 77.5946, gpsDeviationMeters: 5200, gpsSpoofDetected: true, tankerVendor: '', entryWeightKg: 0, exitWeightKg: 0, deliveredLiters: 0, invoicedLiters: 0, volumeVariancePercent: 0, testResult: 'PASS', failureReason: '' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'PTL-003', testCaseName: 'Tanker 12,000L invoiced but 10,800L delivered', scenario: 'TANKER_VOLUME_MISMATCH', verificationType: 'WEIGHT_BRIDGE', guardName: '', checkpointName: 'Main Gate Weighbridge', scannedLatitude: 0, scannedLongitude: 0, expectedLatitude: 0, expectedLongitude: 0, gpsDeviationMeters: 0, gpsSpoofDetected: false, tankerVendor: 'AquaPure Tankers', entryWeightKg: 24000, exitWeightKg: 13200, deliveredLiters: 10800, invoicedLiters: 12000, volumeVariancePercent: 10, testResult: 'FAIL', failureReason: '1,200L (10%) volume shortfall — vendor invoiced 12,000L but weight-bridge shows 10,800L' },
  ],
};

const resultColor = (r: string) => ({ PASS: 'bg-green-100 text-green-800', FAIL: 'bg-red-100 text-red-800', PENDING: 'bg-yellow-100 text-yellow-800' }[r] || 'bg-gray-100 text-gray-600');

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  const bg: Record<string, string> = { blue: 'bg-blue-50', green: 'bg-green-50', red: 'bg-red-50', purple: 'bg-purple-50' };
  const fg: Record<string, string> = { blue: 'text-blue-600', green: 'text-green-600', red: 'text-red-600', purple: 'text-purple-600' };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${bg[color]}`}><Icon className={`w-5 h-5 ${fg[color]}`} /></div>
        <div><div className="text-2xl font-bold text-gray-900">{value}</div><div className="text-xs text-gray-500">{label}</div></div>
      </div>
    </div>
  );
}

export default function UtilityMeterTestDashboard() {
  const [tab, setTab] = useState<'meters' | 'patrol' | 'architecture'>('meters');
  const [data, setData] = useState<UtilityDashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [loading, setLoading] = useState(true);

  useEffect(() => { (async () => { try { setData(await utilityMeterTestService.getDashboard()); } catch {} finally { setLoading(false); } })(); }, []);

  const tabs = [
    { key: 'meters' as const, label: 'Smart Meter Telemetry', icon: Zap },
    { key: 'patrol' as const, label: 'Tanker & Patrol Verification', icon: Truck },
    { key: 'architecture' as const, label: 'Architecture', icon: Info },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Gauge className="w-7 h-7 text-emerald-600" />Utility Meters, Tankers & Vendor AMC</h1>
          <p className="text-sm text-gray-500 mt-1">Prepaid meter telemetry, DG tariff switch, guard patrol GPS, tanker weight verification</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Gauge} label="Total Tests" value={data.totalTests} color="blue" />
        <StatCard icon={CheckCircle} label="Passed" value={data.passed} color="green" />
        <StatCard icon={XCircle} label="Failed" value={data.failed} color="red" />
        <StatCard icon={Droplets} label="Pass Rate" value={`${data.passRate}%`} color="purple" />
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'meters' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.meterTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Type</span><div className="font-bold">{t.meterType}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Flat</span><div className="font-bold">{t.flatNumber}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Balance</span><div className={`font-bold ${t.currentBalance < 0 ? 'text-red-600' : ''}`}>₹{t.currentBalance}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Tariff</span><div className="font-bold">{t.tariffSource} ₹{t.tariffRatePerUnit}/unit</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Out-of-order</span><div className="font-bold">{t.outOfOrderReadings > 0 ? `${t.outOfOrderReadings} reordered` : '—'}</div></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'patrol' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.patrolTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Method</span><div className="font-bold">{t.verificationType}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Checkpoint</span><div className="font-bold text-[10px]">{t.checkpointName}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">GPS Deviation</span><div className={`font-bold ${t.gpsDeviationMeters > 100 ? 'text-red-600' : ''}`}>{t.gpsDeviationMeters > 0 ? `${t.gpsDeviationMeters}m` : '—'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Spoof</span><div className={`font-bold ${t.gpsSpoofDetected ? 'text-orange-600' : ''}`}>{t.gpsSpoofDetected ? 'DETECTED' : 'Clean'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Volume</span><div className={`font-bold ${t.volumeVariancePercent > 5 ? 'text-red-600' : ''}`}>{t.deliveredLiters > 0 ? `${t.deliveredLiters.toLocaleString()}/${t.invoicedLiters.toLocaleString()}L` : '—'}</div></div>
              </div>
              {t.tankerVendor && <div className="mt-2 text-xs text-gray-500">Vendor: {t.tankerVendor} | Entry: {t.entryWeightKg.toLocaleString()}kg → Exit: {t.exitWeightKg.toLocaleString()}kg</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'architecture' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Utility & Vendor Verification Architecture</h3>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs leading-relaxed">
            <pre className="whitespace-pre-wrap text-gray-700">{`
Prepaid Smart Meter Pipeline:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Meter sends reading every 15 min via MQTT/LoRaWAN
  → Server ingests → timestamp reorder (handle out-of-order)
  → Calculate consumption → apply tariff (Grid ₹8.5 / DG ₹14/unit)
  → Debit prepaid balance → if balance < 0 → relay cutoff command
  → Power restore event → switch tariff DG → Grid instantly

Guard Patrol Verification:
━━━━━━━━━━━━━━━━━━━━━━━━━
Guard scans QR/NFC at checkpoint → GPS coordinates captured
  → Compare against checkpoint's known lat/lng
  → Deviation > 50m → flag as suspicious
  → Deviation > 500m → GPS spoof alert → scan rejected
  → Missed checkpoint → escalate to supervisor

Water Tanker Audit:
━━━━━━━━━━━━━━━━━━━
Tanker entry → weighbridge records gross weight
  → Tanker exit → weighbridge records tare weight
  → Delivered = (entry - exit) / water density
  → Compare against vendor invoice → flag if >5% variance
            `}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
