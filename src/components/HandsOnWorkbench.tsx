import { RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import {
  FrameCheckResult,
  compareFixedPointPair,
  verifyWireFrame,
} from '../lib/experiments';

const NUMBER_PRESETS = [
  { id: '0.1+0.2', a: 0.1, b: 0.2, label: '0.1 + 0.2' },
  { id: '0.2+0.3', a: 0.2, b: 0.3, label: '0.2 + 0.3' },
  { id: '0.3+0.3', a: 0.3, b: 0.3, label: '0.3 + 0.3' },
  { id: '1.0+0.5', a: 1.0, b: 0.5, label: '1.0 + 0.5' },
];

export function HandsOnWorkbench() {
  // Station A: Fixed-point vs Floating-point
  const [presetId, setPresetId] = useState('0.1+0.2');
  const [ban3Enabled, setBan3Enabled] = useState(false);

  const preset = NUMBER_PRESETS.find((p) => p.id === presetId) ?? NUMBER_PRESETS[0];
  const comparison = compareFixedPointPair(preset.a, preset.b, ban3Enabled);

  // Station B: Fail-closed wire frame check
  const [message, setMessage] = useState('all are welcome');
  const [watermark, setWatermark] = useState(1);
  const [lastCheck, setLastCheck] = useState<FrameCheckResult>(() =>
    verifyWireFrame({ payload: 'all are welcome', epoch: 1, highWatermark: 0 })
  );

  function runSend(mode: 'valid' | 'tamper' | 'replay') {
    const epoch = mode === 'replay' ? watermark : watermark + 1;
    const result = verifyWireFrame({
      payload: message,
      epoch,
      highWatermark: watermark,
      tamperPayload: mode === 'tamper',
    });
    setLastCheck(result);
    if (result.verdict === 'ACCEPT') {
      setWatermark(result.nextWatermark);
    }
  }

  function resetWire() {
    setMessage('all are welcome');
    setWatermark(1);
    setLastCheck(verifyWireFrame({ payload: 'all are welcome', epoch: 1, highWatermark: 0 }));
  }

  return (
    <section id="workbench" className="scroll-mt-16 py-16 md:py-20 bg-[#ECE8E0]/55 hairline-b">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.12em] text-[#8F5414] mb-3">
            04. Touch the Science
          </p>
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-medium text-[#181A1F]">
            Two tiny experiments before you step inside.
          </h2>
          <p className="mt-3 text-[15px] leading-[1.65] text-[#52565F]">
            You do not need a textbook to feel the difference. Press a button below to watch
            floating-point drift beside exact Q16.16 integers, or try sneaking a tampered message
            past a monotone watermark.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Station A: Q16.16 vs IEEE-754 Float */}
          <div className="bg-white rounded-xl p-7 hairline-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 text-xs text-[#52565F]">
                <span className="font-semibold text-[#1B4D89]">Preview from CQNL Lab</span>
                <span className="font-mono">Q16.16 · scale = 65536</span>
              </div>

              <h3 className="font-display text-2xl font-medium text-[#181A1F] mt-2">
                Why 0.1 + 0.2 surprises computers
              </h3>

              <div className="mt-5 flex flex-wrap gap-1.5 p-1 bg-[#F6F4EF] rounded-lg">
                {NUMBER_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPresetId(p.id)}
                    className={`flex-1 min-w-[78px] px-3 py-2 min-h-[38px] text-xs font-mono tabular-nums font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      presetId === p.id
                        ? 'bg-white text-[#181A1F] shadow-sm'
                        : 'text-[#52565F] hover:text-[#181A1F]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between gap-4 py-2">
                <label
                  htmlFor="ban3-toggle"
                  className="text-xs font-medium text-[#52565F] cursor-pointer"
                >
                  Enforce BAN3 safety rail (±0.4375 = ±0x7000)
                </label>
                <input
                  id="ban3-toggle"
                  type="checkbox"
                  checked={ban3Enabled}
                  onChange={(e) => setBan3Enabled(e.target.checked)}
                  className="w-4 h-4 accent-[#1B4D89] cursor-pointer"
                />
              </div>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 hairline-t">
                <div>
                  <p className="text-xs text-[#666B75]">Standard float (IEEE-754)</p>
                  <p className="mt-1 font-mono tabular-nums text-lg font-semibold text-[#181A1F] break-all">
                    {comparison.floatSumText}
                  </p>
                  <p className="mt-1 text-xs text-[#52565F]">
                    {comparison.floatExact ? 'Matches exact decimal here' : 'Hidden rounding tail'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#666B75]">Fixed-point integer (Q16.16)</p>
                  <p className="mt-1 font-mono tabular-nums text-lg font-semibold text-[#1B4D89]">
                    {comparison.q16DecimalText}
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-xs text-[#52565F]">
                    {comparison.q16Hex} ({comparison.q16Sum} ticks)
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 hairline-t">
              <div className="flex items-center gap-2 text-xs font-semibold">
                {comparison.verdict === 'ACCEPT' ? (
                  <ShieldCheck className="w-4 h-4 text-[#1B6B56] shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-[#9A3412] shrink-0" />
                )}
                <span
                  className={
                    comparison.verdict === 'ACCEPT' ? 'text-[#1B6B56]' : 'text-[#9A3412]'
                  }
                >
                  Gate Verdict: {comparison.verdict}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-[1.6] text-[#52565F]">
                {comparison.explanation}
              </p>
            </div>
          </div>

          {/* Station B: Fail-Closed Wire Frame Check */}
          <div className="bg-white rounded-xl p-7 hairline-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 text-xs text-[#52565F]">
                <span className="font-semibold text-[#1B6B56]">Preview from Incrypt Lab</span>
                <span className="font-mono tabular-nums">Watermark: ep={watermark}</span>
              </div>

              <h3 className="font-display text-2xl font-medium text-[#181A1F] mt-2">
                Watch a tampered note fail closed
              </h3>

              <div className="mt-5">
                <label
                  htmlFor="wire-message-input"
                  className="block text-xs font-medium text-[#52565F] mb-1.5"
                >
                  Note to send across the wire
                </label>
                <input
                  id="wire-message-input"
                  type="text"
                  maxLength={64}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[42px] text-sm text-[#181A1F] bg-[#F6F4EF] rounded-md hairline-all focus:outline-2 focus:outline-[#1B6B56]"
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => runSend('valid')}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#1B6B56] rounded-md hover:bg-[#145342] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Send Honest Frame
                </button>
                <button
                  type="button"
                  onClick={() => runSend('tamper')}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold text-[#9A3412] bg-[#FAF0EB] rounded-md hover:bg-[#F3DDD3] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Tamper One Char
                </button>
                <button
                  type="button"
                  onClick={() => runSend('replay')}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold text-[#181A1F] bg-[#ECE8E0] rounded-md hover:bg-[#DFD9CD] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Replay Old Epoch
                </button>
                <button
                  type="button"
                  onClick={resetWire}
                  aria-label="Reset wire experiment"
                  className="p-2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[#52565F] hover:text-[#181A1F] hover:bg-[#F6F4EF] rounded-md transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-5 pt-4 hairline-t grid grid-cols-2 gap-4 font-mono tabular-nums text-xs">
                <div>
                  <p className="font-sans text-[#666B75]">Expected tag</p>
                  <p className="mt-1 font-semibold text-[#181A1F]">{lastCheck.expectedTagHex}</p>
                </div>
                <div>
                  <p className="font-sans text-[#666B75]">Received tag (ep={lastCheck.epoch})</p>
                  <p
                    className={`mt-1 font-semibold ${
                      lastCheck.presentedTagHex === lastCheck.expectedTagHex
                        ? 'text-[#1B6B56]'
                        : 'text-[#9A3412]'
                    }`}
                  >
                    {lastCheck.presentedTagHex}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 hairline-t">
              <div className="flex items-center gap-2 text-xs font-semibold">
                {lastCheck.verdict === 'ACCEPT' ? (
                  <ShieldCheck className="w-4 h-4 text-[#1B6B56] shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-[#9A3412] shrink-0" />
                )}
                <span
                  className={
                    lastCheck.verdict === 'ACCEPT' ? 'text-[#1B6B56]' : 'text-[#9A3412]'
                  }
                >
                  Admission Seal: {lastCheck.verdict}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-[1.6] text-[#52565F]">
                {lastCheck.reason} (Educational FNV-1a preview; open Incrypt Lab for SHA-256 and HMAC.)
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
