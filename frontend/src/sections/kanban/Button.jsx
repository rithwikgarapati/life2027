export default function Button({ primary = false, ...props }) {
  const appearance = primary
    ? 'border-green-900 bg-green-900 text-white enabled:hover:bg-green-800'
    : 'border-stone-300 bg-white text-green-950 enabled:hover:bg-stone-100';

  return (
    <button {...props}
      className={'cursor-pointer rounded-lg border px-4 py-2 text-sm font-semibold ' +
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 ' +
        'disabled:cursor-not-allowed disabled:opacity-55 ' + appearance} />
  );
}
