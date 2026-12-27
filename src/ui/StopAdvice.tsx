import { RED_FLAGS } from '../domain/race';
import { Icon } from './icons';
import { Num } from './kit';

export function StopAdvice({ list = false }: { list?: boolean }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-3xl bg-danger-soft p-5 text-danger">
      <p className="flex items-center gap-2 text-lg font-bold"><Icon name="alert" />وقّف الآن</p>
      {list && <ul className="list-disc ps-5 leading-8">{RED_FLAGS.map((r) => <li key={r}>{r}</li>)}</ul>}
      <p>اجلس في مكان بارد ولا تبقَ وحدك. إذا كان العرض شديدًا أو لم يتحسن خلال دقائق، اتصل بالإسعاف ولا تقُد السيارة بنفسك.</p>
      <a href="tel:997" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-danger px-5 text-lg font-bold text-card"><Icon name="phone" />الإسعاف <Num>997</Num></a>
      <p className="text-sm">الرقم للسعودية. خارجها اتصل برقم الطوارئ المحلي.</p>
    </div>
  );
}
