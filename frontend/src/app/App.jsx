import KanbanPage from '../sections/kanban/KanbanPage.jsx';

export default function App() {
  return (
    <div className="min-h-screen bg-stone-100 text-green-950">
      <header className="bg-green-950 text-stone-50">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-2 px-4 font-semibold md:px-6">
          <span className="mr-1 size-[18px] -rotate-12 rounded-br-xl rounded-tl-xl bg-lime-200"
            aria-hidden="true" />
          Life <span className="text-lime-200">2027</span>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pt-7 pb-10 md:px-6 md:pt-11 md:pb-16">
        <KanbanPage />
      </main>
    </div>
  );
}
