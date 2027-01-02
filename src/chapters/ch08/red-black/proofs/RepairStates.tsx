import type { FsmCase } from './Experiment'
import type { Dispatch, SetStateAction } from 'react'
export function RepairStates({
  setSelectedFsm,
  selectedFsm,
}: {
  setSelectedFsm: Dispatch<SetStateAction<FsmCase>>
  selectedFsm: FsmCase
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-2">
        <div className="text-sm font-semibold text-[var(--color-ink)]">
          插入双红状态机（总旋转 ≤ 2，重染色 O(log n)）
        </div>
        <svg viewBox="0 0 480 245" className="w-full h-auto block select-none">
          <rect
            x="14"
            y="84"
            width="84"
            height="46"
            rx="10"
            fill="var(--color-surface)"
            stroke="var(--viz-a-solid)"
            strokeWidth="2"
          />
          <text
            x="56"
            y="112"
            textAnchor="middle"
            fontSize="14.5"
            fontWeight="700"
            fill="var(--color-ink)"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            双红检测
          </text>
          <path
            d="M 98 96 L 160 52"
            fill="none"
            stroke="var(--color-ink-2)"
            strokeWidth="2"
            markerEnd="url(#viz-arrow)"
          />
          <path
            d="M 98 118 L 160 162"
            fill="none"
            stroke="var(--color-ink-2)"
            strokeWidth="2"
            markerEnd="url(#viz-arrow)"
          />
          <g onClick={() => setSelectedFsm('RR-1')} className="cursor-pointer">
            <rect
              x="164"
              y="22"
              width="148"
              height="56"
              rx="12"
              fill={selectedFsm === 'RR-1' ? 'var(--viz-a-solid)' : 'var(--color-surface-2)'}
              stroke="var(--viz-a-solid)"
              strokeWidth="2.6"
            />
            <text
              x="238"
              y="45"
              textAnchor="middle"
              fontSize="15"
              fontWeight="700"
              fill={selectedFsm === 'RR-1' ? 'var(--color-surface)' : 'var(--viz-a-text)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              RR-1 (黑叔)
            </text>
            <text
              x="238"
              y="66"
              textAnchor="middle"
              fontSize="14"
              fill={selectedFsm === 'RR-1' ? 'var(--color-surface-2)' : 'var(--viz-a-solid)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              1~2 旋 · 2 染色
            </text>
          </g>
          <g onClick={() => setSelectedFsm('RR-2')} className="cursor-pointer">
            <rect
              x="164"
              y="134"
              width="148"
              height="56"
              rx="12"
              fill={selectedFsm === 'RR-2' ? 'var(--viz-a-solid)' : 'var(--color-surface)'}
              stroke="var(--viz-a-solid)"
              strokeWidth="2.6"
              strokeDasharray="7 4"
            />
            <text
              x="238"
              y="157"
              textAnchor="middle"
              fontSize="15"
              fontWeight="700"
              fill={selectedFsm === 'RR-2' ? 'var(--color-surface)' : 'var(--viz-a-solid)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              RR-2 (红叔)
            </text>
            <text
              x="238"
              y="178"
              textAnchor="middle"
              fontSize="14"
              fill={selectedFsm === 'RR-2' ? 'var(--color-surface-2)' : 'var(--viz-a-solid)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              0 旋 · 3 染色
            </text>
          </g>
          <path
            d="M 238 190 C 238 226, 56 226, 56 134"
            fill="none"
            stroke="var(--viz-a-solid)"
            strokeWidth="2.2"
            strokeDasharray="6 4"
            markerEnd="url(#viz-arrow)"
          />
          <text
            x="148"
            y="236"
            textAnchor="middle"
            fontSize="14"
            fill="var(--viz-a-solid)"
            fontWeight="700"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            上溯两层（0 旋转循环）
          </text>
          <rect x="372" y="84" width="92" height="46" rx="23" fill="var(--color-ink)" />
          <text
            x="418"
            y="112"
            textAnchor="middle"
            fontSize="14.5"
            fontWeight="700"
            fill="var(--color-surface)"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            完成终止
          </text>
          <path
            d="M 312 50 L 376 92"
            fill="none"
            stroke="var(--viz-a-solid)"
            strokeWidth="2.4"
            markerEnd="url(#viz-arrow)"
          />
          <path
            d="M 312 162 L 376 122"
            fill="none"
            stroke="var(--viz-a-solid)"
            strokeWidth="1.8"
            strokeDasharray="5 3"
            markerEnd="url(#viz-arrow)"
          />
          <text
            x="384"
            y="168"
            textAnchor="middle"
            fontSize="14"
            fill="var(--color-ink-2)"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            至根染黑
          </text>
        </svg>
      </div>
      <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-2">
        <div className="text-sm font-semibold text-[var(--color-ink)]">
          删除双黑状态机（总旋转 ≤ 3，重染色 O(log n)）
        </div>
        <svg viewBox="0 0 540 275" className="w-full h-auto block select-none">
          <g onClick={() => setSelectedFsm('BB-3')} className="cursor-pointer">
            <rect
              x="14"
              y="20"
              width="148"
              height="56"
              rx="12"
              fill={selectedFsm === 'BB-3' ? 'var(--viz-error-solid)' : 'var(--color-surface-2)'}
              stroke="var(--viz-error-solid)"
              strokeWidth="2.6"
            />
            <text
              x="88"
              y="43"
              textAnchor="middle"
              fontSize="15"
              fontWeight="700"
              fill={selectedFsm === 'BB-3' ? 'var(--color-surface)' : 'var(--viz-error-text)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              BB-3 (红兄)
            </text>
            <text
              x="88"
              y="64"
              textAnchor="middle"
              fontSize="14"
              fill={selectedFsm === 'BB-3' ? 'var(--color-surface-2)' : 'var(--viz-error-text)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              1 旋 → BB-1/2R
            </text>
          </g>
          <g onClick={() => setSelectedFsm('BB-2B')} className="cursor-pointer">
            <rect
              x="14"
              y="162"
              width="148"
              height="56"
              rx="12"
              fill={selectedFsm === 'BB-2B' ? 'var(--viz-a-solid)' : 'var(--color-surface)'}
              stroke="var(--viz-a-solid)"
              strokeWidth="2.6"
              strokeDasharray="7 4"
            />
            <text
              x="88"
              y="185"
              textAnchor="middle"
              fontSize="15"
              fontWeight="700"
              fill={selectedFsm === 'BB-2B' ? 'var(--color-surface)' : 'var(--viz-a-solid)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              BB-2B (黑父)
            </text>
            <text
              x="88"
              y="206"
              textAnchor="middle"
              fontSize="14"
              fill={selectedFsm === 'BB-2B' ? 'var(--color-surface-2)' : 'var(--viz-a-solid)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              0 旋 · 1 染色
            </text>
          </g>
          <path
            d="M 60 218 C 44 252, 132 252, 116 218"
            fill="none"
            stroke="var(--viz-a-solid)"
            strokeWidth="2.2"
            strokeDasharray="5 3"
            markerEnd="url(#viz-arrow)"
          />
          <text
            x="88"
            y="266"
            textAnchor="middle"
            fontSize="14"
            fill="var(--viz-a-solid)"
            fontWeight="700"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            上溯一层（0 旋转）
          </text>
          <g onClick={() => setSelectedFsm('BB-1')} className="cursor-pointer">
            <rect
              x="222"
              y="20"
              width="148"
              height="56"
              rx="12"
              fill={selectedFsm === 'BB-1' ? 'var(--viz-a-solid)' : 'var(--color-surface-2)'}
              stroke="var(--viz-a-solid)"
              strokeWidth="2.6"
            />
            <text
              x="296"
              y="43"
              textAnchor="middle"
              fontSize="15"
              fontWeight="700"
              fill={selectedFsm === 'BB-1' ? 'var(--color-surface)' : 'var(--viz-a-text)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              BB-1 (有红侄)
            </text>
            <text
              x="296"
              y="64"
              textAnchor="middle"
              fontSize="14"
              fill={selectedFsm === 'BB-1' ? 'var(--color-surface-2)' : 'var(--viz-a-solid)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              1~2 旋 · 3 染色
            </text>
          </g>
          <g onClick={() => setSelectedFsm('BB-2R')} className="cursor-pointer">
            <rect
              x="222"
              y="108"
              width="148"
              height="56"
              rx="12"
              fill={selectedFsm === 'BB-2R' ? 'var(--viz-a-solid)' : 'var(--color-surface-2)'}
              stroke="var(--viz-a-solid)"
              strokeWidth="2.6"
            />
            <text
              x="296"
              y="131"
              textAnchor="middle"
              fontSize="15"
              fontWeight="700"
              fill={selectedFsm === 'BB-2R' ? 'var(--color-surface)' : 'var(--viz-a-text)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              BB-2R (红父)
            </text>
            <text
              x="296"
              y="152"
              textAnchor="middle"
              fontSize="14"
              fill={selectedFsm === 'BB-2R' ? 'var(--color-surface-2)' : 'var(--viz-a-solid)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              0 旋 · 2 染色
            </text>
          </g>
          <path
            d="M 162 46 L 217 46"
            fill="none"
            stroke="var(--viz-error-solid)"
            strokeWidth="2.4"
            markerEnd="url(#viz-arrow)"
          />
          <path
            d="M 162 62 L 219 122"
            fill="none"
            stroke="var(--viz-error-solid)"
            strokeWidth="2.4"
            markerEnd="url(#viz-arrow)"
          />
          <text
            x="190"
            y="36"
            textAnchor="middle"
            fontSize="13.5"
            fontWeight="700"
            fill="var(--viz-error-text)"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            必转入
          </text>
          <path
            d="M 88 162 L 88 81"
            fill="none"
            stroke="var(--color-ink-4)"
            strokeWidth="1.8"
            strokeDasharray="4 3"
            markerEnd="url(#viz-arrow)"
          />
          <path
            d="M 162 178 L 219 148"
            fill="none"
            stroke="var(--color-ink-4)"
            strokeWidth="1.8"
            strokeDasharray="4 3"
            markerEnd="url(#viz-arrow)"
          />
          <rect x="430" y="88" width="96" height="48" rx="24" fill="var(--color-ink)" />
          <text
            x="478"
            y="117"
            textAnchor="middle"
            fontSize="14.5"
            fontWeight="700"
            fill="var(--color-surface)"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            完成终止
          </text>
          <path
            d="M 370 48 L 434 94"
            fill="none"
            stroke="var(--viz-a-solid)"
            strokeWidth="2.4"
            markerEnd="url(#viz-arrow)"
          />
          <path
            d="M 370 136 L 426 118"
            fill="none"
            stroke="var(--viz-a-solid)"
            strokeWidth="2.4"
            markerEnd="url(#viz-arrow)"
          />
          <path
            d="M 162 200 L 468 200 L 476 141"
            fill="none"
            stroke="var(--viz-a-solid)"
            strokeWidth="1.8"
            strokeDasharray="5 3"
            markerEnd="url(#viz-arrow)"
          />
          <text
            x="330"
            y="222"
            textAnchor="middle"
            fontSize="14"
            fill="var(--color-ink-2)"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            抵达树根终止
          </text>
        </svg>
      </div>
    </div>
  )
}
