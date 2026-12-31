export default function Button({ primary = false, compact = false, ...props }) {
  const appearance = primary
    ? 'border-green-900 bg-green-900 text-white enabled:hover:bg-green-800'
    : 'border-stone-300 bg-white text-green-950 enabled:hover:bg-stone-100';

  const sizing = compact ? 'min-h-9 px-3 py-1.5 text-[0.8125rem] leading-5' : 'px-4 py-2 text-sm';

  return (
    <button {...props}
      className={'cursor-pointer rounded-lg border font-semibold ' + sizing + ' ' +
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 ' +
        'disabled:cursor-not-allowed disabled:opacity-55 ' + appearance} />
  );
}
