import React, { useState } from 'react';
import { Calculator as CalcIcon, Check } from 'lucide-react';

export const PhoneCalculatorApp: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [prevVal, setPrevVal] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [resetNext, setResetNext] = useState(false);

  const pressDigit = (d: string) => {
    if (resetNext || display === '0') {
      setDisplay(d === '.' ? '0.' : d);
      setResetNext(false);
    } else if (d === '.' && display.includes('.')) {
      return;
    } else {
      setDisplay((display + d).slice(0, 12));
    }
  };

  const compute = (a: number, b: number, operator: string): number => {
    switch (operator) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '×':
        return a * b;
      case '÷':
        return b === 0 ? 0 : a / b;
      default:
        return b;
    }
  };

  const pressOp = (nextOp: string) => {
    const cur = parseFloat(display) || 0;
    if (prevVal !== null && op && !resetNext) {
      const res = compute(prevVal, cur, op);
      setPrevVal(res);
      setDisplay(String(Number(res.toFixed(6))));
    } else {
      setPrevVal(cur);
    }
    setOp(nextOp);
    setResetNext(true);
  };

  const pressEquals = () => {
    if (prevVal === null || !op) return;
    const cur = parseFloat(display) || 0;
    const res = compute(prevVal, cur, op);
    setDisplay(String(Number(res.toFixed(6))));
    setPrevVal(null);
    setOp(null);
    setResetNext(true);
  };

  const clearAll = () => {
    setDisplay('0');
    setPrevVal(null);
    setOp(null);
    setResetNext(false);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 justify-between">
      <div className="flex items-center gap-1.5 text-xs font-black text-slate-300">
        <CalcIcon className="w-4 h-4 text-amber-300" />
        <span>കാൽക്കുലേറ്റർ</span>
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 text-right">
        <div className="text-[11px] text-slate-400 h-4 tabular-nums">
          {prevVal !== null && op ? `${prevVal} ${op}` : ''}
        </div>
        <div className="text-3xl font-black text-emerald-300 tabular-nums truncate">{display}</div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <button
          type="button"
          onClick={clearAll}
          className="col-span-2 min-h-[46px] rounded-xl bg-rose-500/25 border border-rose-400/50 text-rose-200 font-black cursor-pointer"
        >
          AC
        </button>
        <button
          type="button"
          onClick={() => setDisplay((d) => (d.length > 1 ? d.slice(0, -1) : '0'))}
          className="min-h-[46px] rounded-xl bg-slate-800 font-black cursor-pointer"
        >
          ⌫
        </button>
        <button
          type="button"
          onClick={() => pressOp('÷')}
          className="min-h-[46px] rounded-xl bg-amber-400 text-slate-950 font-black text-lg cursor-pointer"
        >
          ÷
        </button>

        {['7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => pressDigit(d)}
            className="min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg cursor-pointer"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => pressOp('×')}
          className="min-h-[46px] rounded-xl bg-amber-400 text-slate-950 font-black text-lg cursor-pointer"
        >
          ×
        </button>

        {['4', '5', '6'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => pressDigit(d)}
            className="min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg cursor-pointer"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => pressOp('-')}
          className="min-h-[46px] rounded-xl bg-amber-400 text-slate-950 font-black text-lg cursor-pointer"
        >
          −
        </button>

        {['1', '2', '3'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => pressDigit(d)}
            className="min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg cursor-pointer"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => pressOp('+')}
          className="min-h-[46px] rounded-xl bg-amber-400 text-slate-950 font-black text-lg cursor-pointer"
        >
          +
        </button>

        <button
          type="button"
          onClick={() => pressDigit('0')}
          className="col-span-2 min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg cursor-pointer"
        >
          0
        </button>
        <button
          type="button"
          onClick={() => pressDigit('.')}
          className="min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg cursor-pointer"
        >
          .
        </button>
        <button
          type="button"
          onClick={pressEquals}
          className="min-h-[46px] rounded-xl bg-emerald-400 text-slate-950 font-black text-lg flex items-center justify-center cursor-pointer"
        >
          <Check className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
