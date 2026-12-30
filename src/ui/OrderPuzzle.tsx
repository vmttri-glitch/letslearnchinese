import { useState } from 'react';
import { plain } from '../lib/questions';
import { playSound } from '../lib/audio';

/** Tap word tiles into a sentence. The parent gives it a new key for each puzzle. */
export default function OrderPuzzle({ tokens, mixed, hint, onDone }: { tokens: string[]; mixed: string[]; hint: string; onDone: (right: boolean) => void }) {
  const [order, setOrder] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const built = order.map((i) => mixed[i]).join('');
  const right = plain(built) === plain(tokens.join(''));
  const tile = 'zh min-h-12 rounded-xl px-4 text-xl font-semibold transition-colors';

  return (
    <div>
      <p className="muted text-center text-sm font-semibold">Xếp thành câu có nghĩa</p>
      <p className="mt-3 text-center text-xl font-bold">{hint}</p>
      <div className={`mt-5 flex min-h-20 flex-wrap content-center justify-center gap-2 rounded-2xl border-2 border-dashed p-3 ${checked ? (right ? 'border-good bg-[#d9f2e4]' : 'border-verm bg-[#fde3de]') : 'border-line'}`}>
        {order.length === 0 && <span className="muted">Chạm vào từng từ bên dưới</span>}
        {order.map((i) => (
          <button key={i} type="button" lang="zh" disabled={checked} onClick={() => setOrder((o) => o.filter((x) => x !== i))} className={`${tile} bg-stage text-white`}>
            {mixed[i]}
          </button>
        ))}
      </div>
      <div className="mt-4 flex min-h-14 flex-wrap justify-center gap-2">
        {mixed.map((t, i) => (
          <button
            key={i}
            type="button"
            lang="zh"
            disabled={checked || order.includes(i)}
            onClick={() => {
              playSound('click');
              setOrder((o) => [...o, i]);
            }}
            className={`${tile} border-[1.5px] border-line bg-white hover:border-teal disabled:opacity-25`}
          >
            {t}
          </button>
        ))}
      </div>
      {!checked && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            className="btn btn-teal"
            disabled={order.length !== mixed.length}
            onClick={() => {
              setChecked(true);
              onDone(right);
            }}
          >
            Kiểm tra câu
          </button>
        </div>
      )}
    </div>
  );
}
